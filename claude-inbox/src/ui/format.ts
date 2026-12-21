// Pure helpers for the sidebar (kept apart from the DOM so they can be unit-tested).
import { classify, compareThreads } from '../core/classify';
import type { InboxData, Project, Thread, ThreadState } from '../core/types';

export type Filter = 'waiting' | 'active' | 'archived';

export function relativeTime(at: number | undefined, now = Date.now()): string {
  if (!at) return '';
  const min = Math.round((now - at) / 60_000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'hier' : `il y a ${d} j`;
}

export const STATE_LABEL: Record<ThreadState, string> = {
  waiting: 'Attend ta réponse',
  unseen: 'Nouveau',
  working: 'En cours',
  done: 'Terminé',
  archived: 'Archivé',
};

export interface Group {
  project?: Project;
  threads: Thread[];
}

export function matches(filter: Filter, state: ThreadState): boolean {
  if (filter === 'waiting') return state === 'waiting';
  if (filter === 'archived') return state === 'archived';
  return state !== 'archived';
}

/** Threads to show, grouped by project; the group holding the most urgent thread comes first. */
export function groupThreads(data: InboxData, filter: Filter, query = ''): Group[] {
  const q = query.trim().toLowerCase();
  const threads = Object.values(data.threads)
    .filter((t) => matches(filter, classify(t)))
    .filter((t) => {
      if (!q) return true;
      const project = t.projectId ? data.projects[t.projectId]?.name : '';
      return `${t.title ?? ''} ${project ?? ''} ${t.needsAction ?? ''}`.toLowerCase().includes(q);
    })
    .sort(compareThreads);
  const groups = new Map<string, Group>();
  for (const t of threads) {
    const key = t.projectId ?? '';
    if (!groups.has(key)) groups.set(key, { project: t.projectId ? (data.projects[t.projectId] ?? { id: t.projectId, seenAt: 0 }) : undefined, threads: [] });
    groups.get(key)!.threads.push(t);
  }
  // Map keeps insertion order, i.e. the order of each group's most urgent thread.
  return [...groups.values()];
}

export function waitingCount(data: InboxData): number {
  return Object.values(data.threads).filter((t) => classify(t) === 'waiting').length;
}
