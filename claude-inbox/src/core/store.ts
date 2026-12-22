// Pure merge rules for what the extension remembers; chrome.storage access lives in content.ts.
import { activityAt, classify, compareThreads, hasUnseenActivity } from './classify';
import { maskId, type Extracted } from './extract';
import { emptyInbox, type InboxData, type Thread } from './types';
import { canonicalId, chatOf, parseUrl, rootOf } from './url';

const MAX_SHAPES = 60;
/** Field names kept for one address. */
const MAX_KEYS = 200;
const MAX_THREADS = 500;
// Live messages come in bursts: smaller steps than this are not worth a write.
const STEP = 10_000;

const defined = <T extends object>(o: T): Partial<T> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

/** Stored data brought to the current format: missing parts added, `cse_X` and `session_X` copies merged. */
export function upgrade(stored: Partial<InboxData> | undefined): InboxData {
  const data = { ...emptyInbox(), ...stored };
  const threads: Record<string, Thread> = {};
  for (const t of Object.values(data.threads).sort(compareThreads)) {
    const id = canonicalId(t.id);
    const lastVisitedAt = Math.max(threads[id]?.lastVisitedAt ?? 0, t.lastVisitedAt ?? 0) || undefined;
    threads[id] = { ...threads[id], ...t, id, lastVisitedAt };
  }
  return { ...data, threads };
}

/** Some payloads cut their dates to the second: such a date is not older than another in that second. */
const isOlder = (a: number, b: number): boolean => a < (a % 1000 ? b : Math.floor(b / 1000) * 1000);

/**
 * Whether a thread just discovered is still to be opened: running, or waiting for the user unless claude.ai
 * says they have read it. Without a date, it could be of any age.
 */
function isUnopened(t: Thread): boolean {
  if (!t.updatedAt) return false;
  const state = classify(t);
  return state === 'working' || (state === 'waiting' && t.unread !== false);
}

/** The same but for the time of the sighting. */
const isSame = (a: { seenAt: number } | undefined, b: { seenAt: number }): boolean =>
  !!a && JSON.stringify({ ...a, seenAt: 0 }) === JSON.stringify({ ...b, seenAt: 0 });

/** Puts an item in place, unless it says nothing new: live updates repeat themselves, and each write redraws every tab. */
function put<T extends { id: string; seenAt: number }>(items: Record<string, T>, item: T): Record<string, T> {
  return isSame(items[item.id], item) ? items : { ...items, [item.id]: item };
}

export function mergeExtracted(data: InboxData, found: Extracted): InboxData {
  if (!found.threads.length && !found.projects.length && !found.tasks.length) return data;
  let { threads, projects, tasks } = data;
  for (const t of found.threads) {
    const prev = threads[t.id];
    // Older payloads (e.g. a cached list) must not overwrite fresher status.
    if (prev?.updatedAt && t.updatedAt && isOlder(t.updatedAt, prev.updatedAt)) continue;
    const { clear, ...fields } = t;
    const next = { ...prev, ...defined(fields), seenAt: t.seenAt } as Thread;
    if (prev?.updatedAt && t.updatedAt) next.updatedAt = Math.max(prev.updatedAt, t.updatedAt);
    for (const k of clear ?? []) delete next[k];
    // First sight of a thread (e.g. right after install): its current activity is the baseline, not news,
    // unless `isUnopened`. A date cut to the second can come back with its milliseconds: cover that whole second.
    if (!prev && !isUnopened(next)) next.lastVisitedAt = next.updatedAt ? next.updatedAt + (next.updatedAt % 1000 ? 0 : 999) : t.seenAt;
    threads = put(threads, next);
  }
  for (const p of found.projects) projects = put(projects, { ...projects[p.id], ...defined(p), id: p.id, seenAt: p.seenAt });
  for (const t of found.tasks) tasks = put(tasks, { ...tasks[t.id], ...defined(t), id: t.id, enabled: t.enabled, seenAt: t.seenAt });
  if (threads === data.threads && projects === data.projects && tasks === data.tasks) return data;
  return { ...data, threads: prune(threads), projects, tasks };
}

export function recordVisit(
  data: InboxData,
  visit: { href: string; projectId?: string; threadId?: string; title?: string },
  now = Date.now(),
): InboxData {
  const next = { ...data, threads: { ...data.threads }, projects: { ...data.projects } };
  if (visit.threadId) {
    const prev: Thread = next.threads[visit.threadId] ?? { id: visit.threadId, seenAt: now };
    next.threads[visit.threadId] = {
      ...prev,
      title: prev.title ?? visit.title,
      projectId: prev.projectId ?? visit.projectId,
      url: visit.href,
    };
    return markSeen(next, visit.threadId, now);
  }
  if (visit.projectId) {
    const prev = next.projects[visit.projectId] ?? { id: visit.projectId, seenAt: now };
    next.projects[visit.projectId] = { ...prev, name: prev.name ?? visit.title };
    return chatOf(visit.href) ? markSeen(next, visit.projectId, now) : next;
  }
  return next;
}

/**
 * The page of a project, with a thread open beside its chat, loaded the messages of these sessions: when
 * only one of them can be that thread, the thread is known by both names.
 */
export function recordRoot(data: InboxData, href: string, loaded: string[]): InboxData {
  const rootId = rootOf(href);
  const { projectId } = parseUrl(href);
  if (!rootId || !projectId) return data;
  const chat = data.projects[projectId]?.sessions ?? [];
  const [t, ...others] = loaded.filter((id) => !chat.includes(id)).flatMap((id) => data.threads[id] ?? []);
  if (!t || others.length || t.projectId !== projectId || t.rootId === rootId) return data;
  return { ...data, threads: { ...data.threads, [t.id]: { ...t, rootId } } };
}

/** The sessions whose messages were loaded at an address, and at the one before it. */
export interface Transcripts {
  href: string;
  ids: Set<string>;
  before: Set<string>;
}

/**
 * The sessions loaded at this address for the first time: a thread left just before can still be sending its
 * messages, without being the one open here.
 */
export const loadedAt = (href: string, { href: at, ids, before }: Transcripts): string[] =>
  at === href ? [...ids].filter((id) => !before.has(id)) : [];

/** The threads the user has in front of them at this address: those it names, and those whose messages it loaded. */
export function openThreads(data: InboxData, href: string, transcripts: Transcripts): string[] {
  const rootId = rootOf(href);
  // The web app can show a thread it already has without loading its messages again.
  const beside = rootId && Object.values(data.threads).find((t) => t.rootId === rootId)?.id;
  const named = [parseUrl(href).threadId ?? chatOf(href), beside].filter((id) => !!id) as string[];
  return [...new Set([...named, ...loadedAt(href, transcripts)])];
}

/** Messages of a known thread went by: it was active then, whatever its last listing said. */
export function recordMessages(data: InboxData, threadId: string, at: number): InboxData {
  const t = data.threads[threadId];
  if (!t || at < activityAt(t) + STEP) return data;
  return { ...data, threads: { ...data.threads, [threadId]: { ...t, messageAt: at } } };
}

/** The user is looking at this thread: what it just reported is not news to them. */
export function markSeen(data: InboxData, threadId: string, now = Date.now()): InboxData {
  const t = data.threads[threadId];
  if (!t) return data;
  // Server time and local clock can differ: never leave lastVisitedAt behind the reported activity.
  const seen = Math.max(now, activityAt(t));
  if (t.lastVisitedAt && seen - t.lastVisitedAt < STEP && !hasUnseenActivity(t)) return data;
  return { ...data, threads: { ...data.threads, [threadId]: { ...t, lastVisitedAt: seen, unread: false } } };
}

export function recordShape(data: InboxData, url: string, keys: string[], now = Date.now()): InboxData {
  const path = url.replace(/[?#].*$/, '').split('/').map((seg, i) => (i < 3 ? seg : maskId(seg))).join('/');
  // One address can send several kinds of messages: their field names add up.
  const known = data.shapes.find((s) => s.url === path)?.keys;
  const all = [...new Set([...(known ?? []), ...keys])].slice(0, MAX_KEYS);
  if (known?.length === all.length) return data;
  const shapes = [{ url: path, keys: all, at: now }, ...data.shapes.filter((s) => s.url !== path)].slice(0, MAX_SHAPES);
  return { ...data, shapes };
}

function prune(threads: Record<string, Thread>): Record<string, Thread> {
  const list = Object.values(threads);
  if (list.length <= MAX_THREADS) return threads;
  list.sort((a, b) => compareThreads(b, a));
  return Object.fromEntries(list.slice(0, MAX_THREADS).map((t) => [t.id, t]));
}
