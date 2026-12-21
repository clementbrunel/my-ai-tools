// Pure merge rules for what the extension remembers; chrome.storage access lives in content.ts.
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
    threads[t.id] = { ...prev, ...defined(t), seenAt: t.seenAt } as Thread;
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

export function recordShape(data: InboxData, url: string, keys: string[], now = Date.now()): InboxData {
  const path = url.replace(/[?#].*$/, '').split('/').map((seg, i) => (i < 3 ? seg : maskId(seg))).join('/');
  const shapes = [{ url: path, keys, at: now }, ...data.shapes.filter((s) => s.url !== path)].slice(0, MAX_SHAPES);
  return { ...data, shapes };
}

function prune(threads: Record<string, Thread>): Record<string, Thread> {
  const list = Object.values(threads);
  if (list.length <= MAX_THREADS) return threads;
  list.sort((a, b) => (b.updatedAt ?? b.seenAt) - (a.updatedAt ?? a.seenAt));
  return Object.fromEntries(list.slice(0, MAX_THREADS).map((t) => [t.id, t]));
}
