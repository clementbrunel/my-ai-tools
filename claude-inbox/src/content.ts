// Isolated content script: turns what the page sees into inbox data and mounts the sidebar.
import { extract, shapeOf } from './core/extract';
import { mergeExtracted, recordShape, recordVisit } from './core/store';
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
  saveTimer = window.setTimeout(flush, 400);
}

async function flush() {
  const stored = ((await chrome.storage.local.get(KEY))[KEY] as InboxData | undefined) ?? emptyInbox();
  data = pending.splice(0).reduce((d, fn) => fn(d), stored);
  await chrome.storage.local.set({ [KEY]: data });
}

window.addEventListener('message', (event) => {
  if (event.source !== window || event.data?.source !== 'claude-inbox') return;
  const { url, payload } = event.data as { url: string; payload: unknown };
  const found = extract(payload);
  change((d) => {
    const withShape = recordShape(d, url, shapeOf(payload));
    return found.threads.length || found.projects.length ? mergeExtracted(withShape, found) : withShape;
  });
});

let lastHref = '';
function trackLocation() {
  if (location.href === lastHref) return;
  lastHref = location.href;
  const where = parseUrl(location.href);
  if (!where.projectId && !where.threadId) return;
  // Give the SPA a moment to set the page title for the new route.
  window.setTimeout(() => {
    const visit = { href: location.href, ...where, title: cleanTitle(document.title) };
    change((d) => recordVisit(d, visit));
  }, 1500);
}

async function start() {
  data = ((await chrome.storage.local.get(KEY))[KEY] as InboxData | undefined) ?? emptyInbox();
  loaded = true;
  if (pending.length) await flush();

  const ui = mountSidebar({
    reset: () => chrome.storage.local.set({ [KEY]: emptyInbox() }),
    diagnostic: () => JSON.stringify({ version: chrome.runtime.getManifest().version, shapes: data.shapes }, null, 2),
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
