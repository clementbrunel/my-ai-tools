// Isolated content script: turns what the page sees into inbox data and mounts the sidebar.
import { extract, shapeOf } from './core/extract';
import { projectLooks } from './core/project';
import { markSeen, mergeExtracted, recordShape, recordVisit } from './core/store';
import { emptyInbox, type InboxData } from './core/types';
import { cleanTitle, parseUrl } from './core/url';
import { mountSidebar } from './ui/sidebar';

const KEY = 'inbox';

let data: InboxData = emptyInbox();
let loaded = false;
const pending: ((d: InboxData) => InboxData)[] = [];
let saveTimer: number | undefined;

/** Queues a change; changes are applied on top of the freshest stored copy (other tabs write too). */
function change(fn: (d: InboxData) => InboxData) {
  pending.push(fn);
  if (!loaded) return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(scheduleFlush, 400);
}

// Read-modify-write of the stored copy must not interleave: one flush at a time in this tab, and
// across claude.ai tabs through a Web Lock (content scripts share the page's origin).
let flushing: Promise<void> = Promise.resolve();
function scheduleFlush(): Promise<void> {
  const run = async (): Promise<void> => {
    if (navigator.locks) await navigator.locks.request('claude-inbox:store', flush);
    else await flush();
  };
  flushing = flushing.then(run).catch((e) => console.warn('[claude-inbox] save failed', e));
  return flushing;
}

async function flush() {
  if (!pending.length) return;
  const stored = ((await chrome.storage.local.get(KEY))[KEY] as InboxData | undefined) ?? emptyInbox();
  data = pending.splice(0).reduce((d, fn) => fn(d), stored);
  await chrome.storage.local.set({ [KEY]: data });
}

window.addEventListener('message', (event) => {
  if (event.source !== window || event.data?.source !== 'claude-inbox') return;
  const { url, payload } = event.data as { url: string; payload: unknown };
  const found = extract(payload, Date.now(), parseUrl(url).projectId);
  change((d) => {
    const withShape = recordShape(d, url, shapeOf(payload));
    if (!found.threads.length && !found.projects.length) return withShape;
    const merged = mergeExtracted(withShape, found);
    // Activity on the thread open in front of the user is already seen.
    const open = parseUrl(location.href).threadId;
    const shown = open && document.visibilityState === 'visible' && found.threads.some((t) => t.id === open);
    return shown ? markSeen(merged, open) : merged;
  });
});

let lastHref = '';
function trackLocation() {
  if (location.href === lastHref) return;
  const href = location.href;
  lastHref = href;
  const where = parseUrl(href);
  if (!where.projectId && !where.threadId) return;
  // Give the SPA a moment to set the page title for the new route; if the user has already moved
  // on, the title belongs to another page and the next route records its own visit.
  window.setTimeout(() => {
    if (location.href !== href) return;
    const visit = { href, ...where, title: cleanTitle(document.title) };
    change((d) => recordVisit(d, visit));
  }, 1500);
}

async function start() {
  data = ((await chrome.storage.local.get(KEY))[KEY] as InboxData | undefined) ?? emptyInbox();
  loaded = true;
  if (pending.length) await scheduleFlush();

  const ui = mountSidebar({
    reset: () => chrome.storage.local.set({ [KEY]: emptyInbox() }),
    diagnostic: () => {
      const { version } = chrome.runtime.getManifest();
      return JSON.stringify({ version, projectLooks: projectLooks(data), shapes: data.shapes }, null, 2);
    },
  });
  ui.render(data);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[KEY]) return;
    data = (changes[KEY].newValue as InboxData | undefined) ?? emptyInbox();
    ui.render(data);
  });
  trackLocation();
  window.setInterval(trackLocation, 1000);
  // Relative times ("il y a 5 min") drift otherwise.
  window.setInterval(() => ui.render(data), 60_000);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
