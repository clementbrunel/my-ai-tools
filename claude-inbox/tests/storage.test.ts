import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyInbox, type InboxData } from '../src/core/types';
import { createStore } from '../src/storage';

type Listener = (changes: Record<string, { newValue: unknown }>, area: string) => void;

let stored: Record<string, unknown>;
let listeners: Listener[];
const set = vi.fn(async (items: Record<string, unknown>) => {
  for (const [key, newValue] of Object.entries(items)) {
    stored[key] = newValue;
    for (const listener of listeners) listener({ [key]: { newValue } }, 'local');
  }
});

/** One lock for every tab, as the browser's Web Locks. */
function fakeLocks() {
  let last: Promise<unknown> = Promise.resolve();
  return { request: (_: string, run: () => Promise<void>) => (last = last.then(run, run)) };
}

const named = (id: string) => (d: InboxData): InboxData => ({ ...d, threads: { ...d.threads, [id]: { id, seenAt: 1 } } });
const ids = () => Object.keys((stored.inbox as InboxData | undefined)?.threads ?? {});
const tab = (life = new AbortController(), isOrphan = false) => createStore(life.signal, () => isOrphan);

beforeEach(() => {
  vi.useFakeTimers();
  stored = {};
  listeners = [];
  set.mockClear();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('navigator', { locks: fakeLocks() });
  vi.stubGlobal('chrome', {
    storage: { local: { get: async (key: string) => ({ [key]: stored[key] }), set }, onChanged: { addListener: (l: Listener) => listeners.push(l) } },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('createStore', () => {
  it('applies what came in before it was open, then saves changes in one batch', async () => {
    const store = tab();
    store.change(named('session_1'));
    await store.open();
    expect(ids()).toEqual(['session_1']);
    store.change(named('session_2'));
    store.change(named('session_3'));
    await vi.runAllTimersAsync();
    expect(ids()).toEqual(['session_1', 'session_2', 'session_3']);
    expect(set).toHaveBeenCalledTimes(2);
  });

  it('keeps the changes two tabs make at the same time, and tells both', async () => {
    const [a, b] = [tab(), tab()];
    const heard = vi.fn();
    for (const store of [a, b]) {
      await store.open();
      store.onChange(heard);
    }
    a.change(named('session_1'));
    b.change(named('session_2'));
    await vi.runAllTimersAsync();
    expect(ids()).toEqual(['session_1', 'session_2']);
    expect(a.data()).toEqual(b.data());
    expect(heard).toHaveBeenCalledTimes(4);
  });

  it('forgets everything on a reset, even with changes waiting', async () => {
    const store = tab();
    await store.open();
    store.change(named('session_1'));
    store.change(emptyInbox);
    await vi.runAllTimersAsync();
    expect(ids()).toEqual([]);
  });

  it('writes nothing when nothing changes, nor once stopped', async () => {
    const life = new AbortController();
    const store = tab(life);
    await store.open();
    store.change((d) => d);
    await vi.runAllTimersAsync();
    store.change(named('session_1'));
    life.abort();
    store.change(named('session_2'));
    await vi.runAllTimersAsync();
    expect(set).not.toHaveBeenCalled();
  });

  it('goes on after a failed save, and reports it unless the extension was reloaded', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const isOrphan of [false, true]) {
      const store = tab(undefined, isOrphan);
      await store.open();
      set.mockRejectedValueOnce(new Error('gone'));
      store.change(named('session_1'));
      await vi.runAllTimersAsync();
      expect(warn).toHaveBeenCalledTimes(1);
      store.change(named('session_2'));
      await vi.runAllTimersAsync();
      expect(ids()).toContain('session_2');
    }
    warn.mockRestore();
  });
});
