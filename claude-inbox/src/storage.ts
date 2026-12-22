// The one place that reads and writes the inbox: changes are pure functions (`core/store.ts`), applied one batch
// at a time on the copy in chrome.storage, which every claude.ai tab shares.
import { upgrade } from './core/store';
import { emptyInbox, type InboxData } from './core/types';

const KEY = 'inbox';
const SAVE_MS = 400;

/** `signal` stops it; `isOrphan`: whether the extension was reloaded, which cuts this script off from storage. */
export function createStore(signal: AbortSignal, isOrphan: () => boolean) {
  let data: InboxData = emptyInbox();
  let opened = false;
  const pending: ((d: InboxData) => InboxData)[] = [];
  let saveTimer: number | undefined;
  signal.addEventListener('abort', () => window.clearTimeout(saveTimer));

  async function load(): Promise<InboxData> {
    return upgrade((await chrome.storage.local.get(KEY))[KEY] as InboxData | undefined);
  }

  async function flush() {
    if (!pending.length) return;
    const stored = await load();
    data = pending.splice(0).reduce((d, fn) => fn(d), stored);
    if (data !== stored) await chrome.storage.local.set({ [KEY]: data });
  }

  // Read-modify-write of the stored copy must not interleave: one flush at a time in this tab, and
  // across claude.ai tabs through a Web Lock (content scripts share the page's origin).
  let flushing: Promise<void> = Promise.resolve();
  function scheduleFlush(): Promise<void> {
    const run = async (): Promise<void> => {
      if (navigator.locks) await navigator.locks.request('claude-inbox:store', flush);
      else await flush();
    };
    flushing = flushing.then(run).catch((e) => {
      // Not a failure when the extension was reloaded meanwhile: the script stops at its next tick.
      if (!isOrphan()) console.warn('[claude-inbox] save failed', e);
    });
    return flushing;
  }

  return {
    data: () => data,
    /** Reads what is stored, then applies the changes queued meanwhile. */
    async open() {
      data = await load();
      opened = true;
      if (pending.length) await scheduleFlush();
    },
    /** Queues a change; changes are applied on top of the freshest stored copy (other tabs write too). */
    change(fn: (d: InboxData) => InboxData) {
      if (signal.aborted) return;
      pending.push(fn);
      if (!opened) return;
      // Not pushed back by later changes: live updates never pause long enough.
      saveTimer ??= window.setTimeout(() => {
        saveTimer = undefined;
        void scheduleFlush();
      }, SAVE_MS);
    },
    /** Tells when the stored copy changed, from this tab or another. */
    onChange(listener: () => void) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !changes[KEY]) return;
        data = upgrade(changes[KEY].newValue as InboxData | undefined);
        listener();
      });
    },
  };
}
