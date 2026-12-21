import type { Thread, ThreadState } from './types';

const WAITING = /blocked|requires?_?action|waiting|needs?_?input|awaiting/i;
const WORKING = /working|running|in_?progress|pending/i;
const ARCHIVED = /archived|deleted/i;

export function classify(t: Thread): ThreadState {
  const fields = `${t.status ?? ''} ${t.bucket ?? ''}`;
  if (ARCHIVED.test(fields)) return 'archived';
  if (t.bucket ? /blocked/i.test(t.bucket) : WAITING.test(fields)) return 'waiting';
  if (WORKING.test(t.bucket ?? t.status ?? '')) return 'working';
  if (t.needsAction && !t.bucket) return 'waiting';
  if (t.unread) return 'unseen';
  if (t.updatedAt && (!t.lastVisitedAt || t.updatedAt > t.lastVisitedAt)) return 'unseen';
  return 'done';
}

/** Started by a scheduled task: on schedule (`scheduled_trigger`) or by hand (`force_run_trigger`). */
export function isScheduled(t: Thread): boolean {
  // Without an origin, fall back on the prefix claude.ai puts on the title of these runs.
  return t.origin ? /trigger/i.test(t.origin) : /^⚡/.test(t.title ?? '');
}

/** Oldest activity first. */
export function compareThreads(a: Thread, b: Thread): number {
  return (a.updatedAt ?? a.seenAt) - (b.updatedAt ?? b.seenAt);
}
