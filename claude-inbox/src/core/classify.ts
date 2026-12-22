import { isProjectChat } from './project';
import type { Thread, ThreadState } from './types';

const WAITING = /blocked|requires?_?action|waiting|needs?_?input|awaiting/i;
const WORKING = /working|running|in_?progress|pending/i;
const ARCHIVED = /archived|deleted/i;

export function classify(t: Thread): ThreadState {
  const fields = `${t.status ?? ''} ${t.bucket ?? ''}`;
  if (t.resolved || ARCHIVED.test(fields)) return 'archived';
  if (t.bucket ? /blocked/i.test(t.bucket) : WAITING.test(fields)) return 'waiting';
  if (WORKING.test(t.bucket ?? t.status ?? '')) return 'working';
  if (t.needsAction && !t.bucket) return 'waiting';
  return hasUnseenActivity(t) ? 'unseen' : 'done';
}

export function hasUnseenActivity(t: Thread): boolean {
  // A project is unread as long as claude.ai says so in its own list, even for a message in one of its threads.
  if (isProjectChat(t) && t.unread !== undefined) return t.unread;
  // On a session, claude.ai can keep `unread` set after a visit here, so the dates decide.
  // Without a date, `unread` alone cannot tell old from new.
  if (t.lastVisitedAt) return activityAt(t) > t.lastVisitedAt;
  return t.unread === true || activityAt(t) > 0;
}

/**
 * Finished, or started waiting for the user, since their last visit. A running thread is news only until
 * it is first opened: after that, its progress is not.
 */
export function isNew(t: Thread): boolean {
  const state = classify(t);
  if (state === 'working') return t.lastVisitedAt === undefined && activityAt(t) > 0;
  return state === 'unseen' || (state === 'waiting' && hasUnseenActivity(t));
}

/** Started by a scheduled task: on schedule (`scheduled_trigger`) or by hand (`force_run_trigger`). */
export function isScheduled(t: Thread): boolean {
  // Without an origin, fall back on the prefix claude.ai puts on the title of these runs.
  return t.origin ? /trigger/i.test(t.origin) : /^⚡/.test(t.title ?? '');
}

/** Last known activity, 0 if unknown: having just come across a thread again says nothing about it. */
export const activityAt = (t: Thread): number => Math.max(t.updatedAt ?? 0, t.messageAt ?? 0);

/** Oldest activity first. */
export const compareThreads = (a: Thread, b: Thread): number => activityAt(a) - activityAt(b);
