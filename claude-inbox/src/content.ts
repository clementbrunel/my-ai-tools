// Isolated content script: turns what the page sees into inbox data and mounts the sidebar.
import { extract, shapeOf, transcriptAt } from './core/extract';
import { projectLooks } from './core/project';
import { createRefresh, PROJECT_LIST } from './core/refresh';
import { parseSettings, type Settings } from './core/settings';
import { loadedAt, markSeen, mergeExtracted, openThreads, recordMessages, recordRoot, recordShape, recordVisit, upgrade, type Transcripts } from './core/store';
import { emptyInbox, type InboxData } from './core/types';
import { cleanTitle, parseUrl } from './core/url';
import { mountSidebar } from './ui/sidebar';

const KEY = 'inbox';
const SETTINGS_KEY = 'settings';

// Reloading or updating the extension leaves this script running in open tabs, cut off from every
// chrome.* API, until the tab is reloaded: it then has to stop by itself.
const life = new AbortController();
const { signal } = life;
const isOrphan = (): boolean => !chrome.runtime?.id;

let data: InboxData = emptyInbox();
let loaded = false;
const pending: ((d: InboxData) => InboxData)[] = [];
let saveTimer: number | undefined;
const refresh = createRefresh();
let ui: ReturnType<typeof mountSidebar> | undefined;

/** Queues a change; changes are applied on top of the freshest stored copy (other tabs write too). */
function change(fn: (d: InboxData) => InboxData) {
  if (signal.aborted) return;
  pending.push(fn);
  if (!loaded) return;
  // Not pushed back by later changes: live updates never pause long enough.
  saveTimer ??= window.setTimeout(() => {
    saveTimer = undefined;
    void scheduleFlush();
  }, 400);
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

async function load(): Promise<InboxData> {
  return upgrade((await chrome.storage.local.get(KEY))[KEY] as InboxData | undefined);
}

async function flush() {
  if (!pending.length) return;
  const stored = await load();
  data = pending.splice(0).reduce((d, fn) => fn(d), stored);
  if (data === stored) return;
  await chrome.storage.local.set({ [KEY]: data });
}

// Inside a project the address names a thread by another kind of id, so a thread also counts as open
// when the page loads its messages at that address.
let transcripts: Transcripts = { href: '', ids: new Set(), before: new Set() };

const markAllSeen = (d: InboxData, ids: string[]): InboxData => ids.reduce((acc, id) => markSeen(acc, id), d);

window.addEventListener('message', (event) => {
  if (event.source !== window || event.data?.source !== 'claude-inbox') return;
  const { url, payload } = event.data as { url: string; payload: unknown };
  if (new URL(url, location.href).pathname === PROJECT_LIST) {
    refresh.received();
    countDown();
  }
  const { projectId, threadId } = parseUrl(url);
  const found = extract(payload, Date.now(), projectId);
  const messagesAt = threadId ? transcriptAt(payload) : undefined;
  if (threadId && messagesAt !== undefined) {
    if (transcripts.href !== location.href) transcripts = { href: location.href, ids: new Set(), before: transcripts.ids };
    transcripts.ids.add(threadId);
  }
  change((d) => {
    const withShape = recordShape(d, url, shapeOf(payload));
    const listed = mergeExtracted(withShape, found);
    const merged = threadId && messagesAt ? recordMessages(listed, threadId, messagesAt) : listed;
    // Activity on the thread open in front of the user is already seen.
    return document.visibilityState === 'visible' ? markAllSeen(merged, openThreads(merged, location.href, transcripts)) : merged;
  });
}, { signal });

function seenAt(href: string) {
  const at = transcripts;
  change((d) => markAllSeen(d, openThreads(d, href, at)));
}

// Back on the tab: whatever the open thread did meanwhile is now in front of the user.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') seenAt(location.href);
}, { signal });

let lastHref = '';
let lastTitle: string | undefined;
function trackLocation() {
  if (location.href === lastHref) {
    lastTitle = document.title;
    return;
  }
  const previousTitle = lastTitle;
  const href = location.href;
  // The user saw the thread they are leaving up to now.
  if (lastHref) seenAt(lastHref);
  lastHref = href;
  const where = parseUrl(href);
  if (!where.projectId && !where.threadId) return;
  // Give the SPA a moment to set the page title for the new route: until then it is still the previous
  // page's. If the user has already moved on, the title belongs to another page and the next route
  // records its own visit.
  window.setTimeout(() => {
    if (location.href !== href) return;
    const visit = { href, ...where, title: document.title === previousTitle ? undefined : cleanTitle(document.title) };
    const loadedHere = loadedAt(href, transcripts);
    change((d) => recordRoot(recordVisit(d, visit), href, loadedHere));
  }, 1500);
}

/** Asks the page for the project list again. */
const askProjects = () => window.postMessage({ source: 'claude-inbox:refresh' }, location.origin);

/** As often as the settings say, while the user has the panel in front of them. */
function refreshProjects() {
  const watching = document.visibilityState === 'visible' && !!ui?.isOpen();
  if (refresh.isDue(watching)) askProjects();
}

/** Shows the time left before the next refresh, once there is a panel and a list to refresh. */
function countDown() {
  const remaining = refresh.remaining();
  if (remaining !== undefined) ui?.countDown(remaining);
}

function applySettings(settings: Settings) {
  refresh.every(settings.refreshMs);
  ui?.configure(settings);
  countDown();
}

async function start() {
  data = await load();
  loaded = true;
  if (pending.length) await scheduleFlush();

  const sidebar = mountSidebar({
    open: (href) => {
      window.postMessage({ source: 'claude-inbox:open', href }, location.origin);
      refresh.resume();
    },
    refresh: askProjects,
    saveSettings: (next) => chrome.storage.local.set({ [SETTINGS_KEY]: next }),
    reset: () => chrome.storage.local.set({ [KEY]: emptyInbox() }),
    diagnostic: () => {
      const { version } = chrome.runtime.getManifest();
      return JSON.stringify({ version, projectLooks: projectLooks(data), shapes: data.shapes }, null, 2);
    },
  });
  ui = sidebar;
  // The list can come in before the panel exists.
  countDown();
  sidebar.render(data);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes[SETTINGS_KEY]) applySettings(parseSettings(changes[SETTINGS_KEY].newValue));
    if (!changes[KEY]) return;
    data = upgrade(changes[KEY].newValue as InboxData | undefined);
    sidebar.render(data);
  });
  trackLocation();
  const tick = window.setInterval(() => {
    if (isOrphan()) return life.abort();
    trackLocation();
    refreshProjects();
  }, 1000);
  // Relative times ("il y a 5 min") drift otherwise.
  const redraw = window.setInterval(() => sidebar.render(data), 60_000);
  signal.addEventListener('abort', () => {
    for (const timer of [tick, redraw, saveTimer]) window.clearTimeout(timer);
    sidebar.retire();
  });
  // Read once changes are listened to, so that none made in another tab meanwhile is missed.
  applySettings(parseSettings((await chrome.storage.local.get(SETTINGS_KEY))[SETTINGS_KEY]));
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
