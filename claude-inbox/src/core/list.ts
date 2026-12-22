// What each tab of the panel lists: filtering, order, and grouping of scheduled runs.
import { classify, compareThreads, isNew, isScheduled } from './classify';
import { projectOf } from './project';
import type { InboxData, Thread, ThreadState } from './types';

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
  /** The thread this entry shows and opens. */
  latest: Thread;
  /** Threads behind this entry, latest first: every run of a scheduled task, else a single thread. */
  runs: Thread[];
  /** Whether these are runs of a scheduled task, and whether that task is switched off. */
  scheduled: boolean;
  disabled: boolean;
}

/** Nothing left to do or to see: no run is running or waiting, and the latest one was opened. */
const isFinished = (entry: Entry): boolean =>
  !hasNew(entry) && entry.runs.every((t) => !['waiting', 'working'].includes(classify(t)));

/**
 * Entries to show, across projects: scheduled tasks first, then the other threads, latest activity first
 * in both. The runs of a task are merged at the place of the latest one, except in « En attente », where
 * each run asks its own question. That tab is a selection of « Actifs », which an entry leaves for
 * « Terminés » once finished.
 */
export function listEntries(data: InboxData, { filter, query = '', projectId }: View): Entry[] {
  const q = query.trim().toLowerCase();
  const matches = (t: Thread) =>
    (!projectId || (t.projectId ?? NO_PROJECT) === projectId) &&
    [t.title, projectOf(data, t)?.name, t.needsAction].join(' ').toLowerCase().includes(q);
  // The search and project filters come last: the runs they hide still decide which tab a task is in.
  const entries = entriesOf(data, filter)
    .flatMap((e) => {
      const runs = e.runs.filter(matches);
      return runs[0] ? [{ ...e, latest: runs[0], runs }] : [];
    });
  return [...entries.filter((e) => e.scheduled), ...entries.filter((e) => !e.scheduled)];
}

/** Every entry of a tab, latest activity first. */
function entriesOf(data: InboxData, filter: Filter): Entry[] {
  const behindChat = new Set(Object.values(data.projects).flatMap((p) => p.sessions ?? []));
  const threads = Object.values(data.threads)
    .filter((t) => !behindChat.has(t.id))
    .sort((a, b) => compareThreads(b, a));
  const inState = (state: ThreadState) => threads.filter((t) => classify(t) === state);
  if (filter === 'waiting') return inState('waiting').map((t) => ({ key: t.id, latest: t, runs: [t], scheduled: isScheduled(t), disabled: false }));
  if (filter === 'archived') return groupRuns(data, inState('archived'));
  const current = groupRuns(data, threads.filter((t) => classify(t) !== 'archived'));
  return current.filter((e) => isFinished(e) === (filter === 'done'));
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
    else entries.set(key, { key, latest: t, runs: [t], scheduled: isScheduled(t), disabled: task !== undefined && isDisabled(data, task) });
  }
  return [...entries.values()];
}

/** Opening a task shows its latest run: older ones are no longer news. */
export const hasNew = (entry: Entry): boolean => !entry.disabled && isNew(entry.latest);

/** Entries of a tab holding something new, whatever the search and project filters. */
export function newCount(data: InboxData, filter: Filter): number {
  return listEntries(data, { filter }).filter(hasNew).length;
}

export function waitingCount(data: InboxData): number {
  return listEntries(data, { filter: 'waiting' }).length;
}
