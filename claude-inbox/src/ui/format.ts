// Pure helpers for the sidebar (kept apart from the DOM so they can be unit-tested).
import { classify, compareThreads, isNew, isScheduled } from '../core/classify';
import { EMOJI } from '../core/store';
import type { InboxData, Project, Thread, ThreadState } from '../core/types';

export type Filter = 'waiting' | 'active' | 'scheduled' | 'archived';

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

/** Scheduled runs get their own tab instead of « Actifs », but one waiting on the user still shows in « En attente ». */
export function matches(filter: Filter, t: Thread): boolean {
  const state = classify(t);
  if (filter === 'waiting' || filter === 'archived') return state === filter;
  return state !== 'archived' && isScheduled(t) === (filter === 'scheduled');
}

/** Project filter value for threads outside any project; '' means every project. */
export const NO_PROJECT = 'none';

/** Choices of the project filter: projects with at least one known thread, by name, then « Hors projet ». */
export function projectOptions(data: InboxData): { value: string; label: string }[] {
  const ids = new Set(Object.values(data.threads).map((t) => t.projectId));
  const options = [...ids]
    .filter((id) => id !== undefined)
    .map((id) => ({ value: id, label: data.projects[id]?.name ?? id }))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'));
  if (ids.has(undefined)) options.push({ value: NO_PROJECT, label: 'Hors projet' });
  return [{ value: '', label: 'Tous les projets' }, ...options];
}

/** Threads to show, across projects: the longest wait first in « En attente », the latest activity first elsewhere. */
export function listThreads(data: InboxData, filter: Filter, query = '', projectId = ''): Thread[] {
  const q = query.trim().toLowerCase();
  const threads = Object.values(data.threads)
    .filter((t) => matches(filter, t))
    .filter((t) => !projectId || (t.projectId ?? NO_PROJECT) === projectId)
    .filter((t) => {
      if (!q) return true;
      const project = t.projectId ? data.projects[t.projectId]?.name : '';
      return `${t.title ?? ''} ${project ?? ''} ${t.needsAction ?? ''}`.toLowerCase().includes(q);
    })
    .sort(compareThreads);
  return filter === 'waiting' ? threads : threads.reverse();
}

export interface Entry {
  key: string;
  /** Threads behind this entry, latest first: every run of a scheduled task, else a single thread. */
  runs: Thread[];
}

/**
 * Merges the runs of a scheduled task into one entry, placed at its latest run. « En attente » keeps
 * every run: each one asks its own question.
 */
export function groupRuns(threads: Thread[], filter: Filter): Entry[] {
  if (filter === 'waiting') return threads.map((t) => ({ key: t.id, runs: [t] }));
  // Some payloads carry no task id: such a run joins the task its namesakes belong to.
  const taskByTitle = new Map(threads.filter((t) => t.triggerId && t.title).map((t) => [t.title, t.triggerId]));
  const entries = new Map<string, Entry>();
  for (const t of threads) {
    const task = t.triggerId ?? taskByTitle.get(t.title) ?? t.title;
    const key = isScheduled(t) && task ? `task:${task}` : t.id;
    const entry = entries.get(key);
    if (entry) entry.runs.push(t);
    else entries.set(key, { key, runs: [t] });
  }
  return [...entries.values()];
}

/** Entries of a tab holding something new, whatever the search and project filters. */
export function newCount(data: InboxData, filter: Filter): number {
  return groupRuns(listThreads(data, filter), filter).filter((e) => e.runs.some(isNew)).length;
}

/** Number of `.c0`…`.cN` tile colours in styles.ts. */
export const TILE_COLORS = 8;

/** Icon tile of a project: its emoji, else its initial, on a colour that stays the same for a given project. */
export function projectTile(project: Project): { symbol: string; color: number } {
  let hash = 0;
  for (const c of project.id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  if (project.icon && EMOJI.test(project.icon)) return { symbol: project.icon, color: hash % TILE_COLORS };
  const [first = '?'] = project.name?.trim() ?? '';
  return { symbol: first.toUpperCase(), color: hash % TILE_COLORS };
}

export function waitingCount(data: InboxData): number {
  return Object.values(data.threads).filter((t) => classify(t) === 'waiting').length;
}
