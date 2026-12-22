// What each tab of the panel lists: filtering, order, and grouping of scheduled runs.
import { classify, compareThreads, isNew, isScheduled } from './classify';
import { projectOf } from './project';
import type { InboxData, Thread } from './types';

/** The tabs, in display order. */
export const FILTERS = ['waiting', 'active', 'done', 'archived'] as const;
export type Filter = (typeof FILTERS)[number];

/** Project filter value for threads outside any project. */
export const NO_PROJECT = 'none';

export interface View {
  filter: Filter;
  query?: string;
  /** A project id or NO_PROJECT; empty for every project. */
  projectId?: string;
}

export interface Entry {
  key: string;
  /** Threads behind this entry, latest first: every run of a scheduled task, else a single thread. */
  runs: Thread[];
  /** Whether these are runs of a scheduled task, and whether that task is switched off. */
  scheduled?: boolean;
  disabled?: boolean;
}

/**
 * A finished thread leaves « Actifs » for « Terminés » once the user has seen it, or resolved it. A
 * scheduled task goes on after each run, so its runs stay in « Actifs » until resolved. « En attente » is a selection of « Actifs ».
 */
function inTab(filter: Filter, t: Thread): boolean {
  const state = classify(t);
  if (filter === 'waiting' || filter === 'archived') return state === filter;
  if (state === 'archived') return false;
  return (state === 'done' && (t.resolved || !isScheduled(t))) === (filter === 'done');
}

/**
 * Entries to show, across projects, latest activity first. The runs of a scheduled task are merged at
 * the place of the latest one, except in « En attente », where each run asks its own question.
 */
export function listEntries(data: InboxData, { filter, query = '', projectId }: View): Entry[] {
  const q = query.trim().toLowerCase();
  const behindChat = new Set(Object.values(data.projects).flatMap((p) => p.sessions ?? []));
  const threads = Object.values(data.threads)
    .filter((t) => !behindChat.has(t.id))
    .filter((t) => inTab(filter, t))
    .filter((t) => !projectId || (t.projectId ?? NO_PROJECT) === projectId)
    .filter((t) => [t.title, projectOf(data, t)?.name, t.needsAction].join(' ').toLowerCase().includes(q))
    .sort((a, b) => compareThreads(b, a));
  return filter === 'waiting' ? threads.map((t) => ({ key: t.id, runs: [t] })) : groupRuns(data, threads);
}

/** Known as switched off. A task the web app has not listed yet counts as active. */
function isDisabled(data: InboxData, task: string): boolean {
  const byId = data.tasks[task];
  if (byId) return !byId.enabled;
  const namesakes = Object.values(data.tasks).filter((t) => t.name && t.name === task.replace(/^⚡\s*/, ''));
  return namesakes.length > 0 && namesakes.every((t) => !t.enabled);
}

function groupRuns(data: InboxData, threads: Thread[]): Entry[] {
  // Some payloads carry no task id: such a run joins the task its namesakes belong to.
  const taskByTitle = new Map(threads.filter((t) => t.triggerId && t.title).map((t) => [t.title, t.triggerId]));
  const entries = new Map<string, Entry>();
  for (const t of threads) {
    const task = isScheduled(t) ? (t.triggerId ?? taskByTitle.get(t.title) ?? t.title) : undefined;
    const key = task ? `task:${task}` : t.id;
    const entry = entries.get(key);
    if (entry) entry.runs.push(t);
    else entries.set(key, { key, runs: [t], scheduled: task !== undefined, disabled: task !== undefined && isDisabled(data, task) });
  }
  return [...entries.values()];
}

/** Opening a task shows its latest run: older ones are no longer news. */
export const hasNew = (entry: Entry): boolean => !entry.disabled && isNew(entry.runs[0]);

/** Entries of a tab holding something new, whatever the search and project filters. */
export function newCount(data: InboxData, filter: Filter): number {
  return listEntries(data, { filter }).filter(hasNew).length;
}

export function waitingCount(data: InboxData): number {
  return listEntries(data, { filter: 'waiting' }).length;
}
