// Pure merge rules for what the extension remembers; chrome.storage access lives in content.ts.
import { compareThreads } from './classify';
import { maskId, type Extracted } from './extract';
import type { InboxData, Thread } from './types';

const MAX_SHAPES = 30;
const MAX_THREADS = 500;

const defined = <T extends object>(o: T): Partial<T> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

export function mergeExtracted(data: InboxData, found: Extracted): InboxData {
  const threads = { ...data.threads };
  for (const t of found.threads) {
    const prev = threads[t.id];
    // Older payloads (e.g. a cached list) must not overwrite fresher status.
    if (prev?.updatedAt && t.updatedAt && t.updatedAt < prev.updatedAt) continue;
    const { clear, ...fields } = t;
    const next = { ...prev, ...defined(fields), seenAt: t.seenAt } as Thread;
    for (const k of clear ?? []) delete next[k];
    // First sight of a thread (e.g. right after install): its current activity is the baseline, not news.
    if (!prev && next.updatedAt && next.lastVisitedAt === undefined) next.lastVisitedAt = next.updatedAt;
    threads[t.id] = next;
  }
  const projects = { ...data.projects };
  for (const p of found.projects) projects[p.id] = { ...projects[p.id], ...defined(p), seenAt: p.seenAt } as typeof p;
  return { ...data, threads: prune(threads), projects };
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
      lastVisitedAt: now,
      unread: false,
    };
  } else if (visit.projectId) {
    const prev = next.projects[visit.projectId] ?? { id: visit.projectId, seenAt: now };
    next.projects[visit.projectId] = { ...prev, name: prev.name ?? visit.title, url: visit.href };
  }
  return next;
}

/** The user is looking at this thread: what it just reported is not news to them. */
export function markSeen(data: InboxData, threadId: string, now = Date.now()): InboxData {
  const t = data.threads[threadId];
  if (!t) return data;
  // Server time and local clock can differ: never leave lastVisitedAt behind the reported activity.
  const seen = Math.max(now, t.updatedAt ?? 0);
  return { ...data, threads: { ...data.threads, [threadId]: { ...t, lastVisitedAt: seen, unread: false } } };
}

export function recordShape(data: InboxData, url: string, keys: string[], now = Date.now()): InboxData {
  const path = url.replace(/[?#].*$/, '').split('/').map((seg, i) => (i < 3 ? seg : maskId(seg))).join('/');
  const shapes = [{ url: path, keys, at: now }, ...data.shapes.filter((s) => s.url !== path)].slice(0, MAX_SHAPES);
  return { ...data, shapes };
}

function prune(threads: Record<string, Thread>): Record<string, Thread> {
  const list = Object.values(threads);
  if (list.length <= MAX_THREADS) return threads;
  list.sort((a, b) => compareThreads(b, a));
  return Object.fromEntries(list.slice(0, MAX_THREADS).map((t) => [t.id, t]));
}
