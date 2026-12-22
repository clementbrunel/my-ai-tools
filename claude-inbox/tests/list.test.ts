import { describe, expect, it } from 'vitest';
import { listEntries, newCount, NO_PROJECT, waitingCount, type View } from '../src/core/list';
import type { InboxData } from '../src/core/types';
import { inbox } from './helpers';

/** Ids listed by a view, the runs of an entry joined with `+`. */
const ids = (d: InboxData, view: View) => listEntries(d, view).map((e) => e.runs.map((t) => t.id).join('+'));

describe('listEntries', () => {
  it('lists threads across projects by date, latest first', () => {
    const d = inbox(
      [
        { id: 'a', projectId: 'chan_1', bucket: 'BLOCKED', updatedAt: 30 },
        { id: 'b', projectId: 'chan_2', bucket: 'BLOCKED', updatedAt: 10 },
        { id: 'c', projectId: 'chan_1', bucket: 'BLOCKED', updatedAt: 5 },
        { id: 'd', projectId: 'chan_2', bucket: 'WORKING', updatedAt: 20 },
      ],
      [{ id: 'chan_2', name: 'Side project' }],
    );
    expect(ids(d, { filter: 'waiting' })).toEqual(['a', 'b', 'c']);
    expect(ids(d, { filter: 'active' })).toEqual(['a', 'd', 'b', 'c']);
    expect(ids(d, { filter: 'waiting', query: ' SIDE ' })).toEqual(['b']);
    expect(waitingCount(d)).toBe(3);
  });

  it('shows the chat of a project once, not the session behind it', () => {
    const d = inbox([{ id: 'chan_1', projectId: 'chan_1', updatedAt: 1 }, { id: 'session_9', updatedAt: 1 }], [{ id: 'chan_1', sessions: ['session_9'] }]);
    expect(ids(d, { filter: 'active' })).toEqual(['chan_1']);
  });

  it('filters by project', () => {
    const d = inbox([{ id: 'a', projectId: 'chan_1', updatedAt: 1 }, { id: 'b', projectId: 'chan_2', updatedAt: 1 }, { id: 'c', updatedAt: 1 }]);
    expect(ids(d, { filter: 'active', projectId: 'chan_1' })).toEqual(['a']);
    expect(ids(d, { filter: 'active', projectId: NO_PROJECT })).toEqual(['c']);
    expect(ids(d, { filter: 'active', projectId: '' })).toHaveLength(3);
  });

  it('moves finished threads to their own tab once seen, scheduled tasks included', () => {
    const run = { origin: 'scheduled_trigger' };
    const seen = { bucket: 'COMPLETED', lastVisitedAt: 9 };
    const d = inbox([
      { ...seen, id: 'seen', updatedAt: 1 },
      { ...seen, id: 'news', updatedAt: 10 },
      { ...seen, ...run, id: 'run', updatedAt: 2 },
      { ...run, id: 'ask', bucket: 'BLOCKED', updatedAt: 3 },
      { ...run, id: 'old', status: 'ARCHIVED', updatedAt: 4 },
    ]);
    expect(ids(d, { filter: 'active' })).toEqual(['ask', 'news']);
    expect(ids(d, { filter: 'done' })).toEqual(['run', 'seen']);
    expect(ids(d, { filter: 'waiting' })).toEqual(['ask']);
    expect(ids(d, { filter: 'archived' })).toEqual(['old']);
  });

  it('merges the runs of a scheduled task, except in the waiting tab', () => {
    const run = { origin: 'scheduled_trigger', title: '⚡ Weekly', bucket: 'BLOCKED' };
    const d = inbox([
      { ...run, id: 'w3', triggerId: 'trig_1', updatedAt: 3 },
      { ...run, id: 'daily', triggerId: 'trig_2', title: '⚡ Daily', updatedAt: 2 },
      { ...run, id: 'w1', updatedAt: 1 },
    ]);
    expect(ids(d, { filter: 'active' })).toEqual(['w3+w1', 'daily']);
    expect(ids(d, { filter: 'waiting' })).toEqual(['w3', 'daily', 'w1']);
  });

  it('tells switched-off tasks by id, else by name, and counts an unknown task as active', () => {
    const run = { origin: 'scheduled_trigger', updatedAt: 5, lastVisitedAt: 1 };
    const d = inbox(
      [{ ...run, id: 'off', triggerId: 'trig_1' }, { ...run, id: 'on', triggerId: 'trig_2', title: '⚡ Old' }, { ...run, id: 'named', title: '⚡ Old' }, { ...run, id: 'unknown', triggerId: 'trig_9' }],
      [],
      [{ id: 'trig_1', name: 'Off', enabled: false }, { id: 'trig_2', name: 'Kept', enabled: true }],
    );
    const disabled = listEntries(d, { filter: 'done' }).filter((e) => e.disabled);
    expect(disabled.map((e) => e.runs[0].id)).toEqual(['off']);
    expect(ids(d, { filter: 'active' })).toHaveLength(2);
    expect(newCount(d, 'active')).toBe(2);
    const byName = inbox([{ ...run, id: 'a', title: '⚡ Old' }], [], [{ id: 'trig_1', name: 'Old', enabled: false }]);
    expect(listEntries(byName, { filter: 'done' })[0].disabled).toBe(true);
  });

  it('puts a scheduled task in « Terminés » only once none of its runs is pending and the latest was opened', () => {
    const run = { origin: 'scheduled_trigger', triggerId: 'trig_1', bucket: 'COMPLETED' };
    const last = { ...run, id: 'last', updatedAt: 9, lastVisitedAt: 10 };
    const tabOf = (...runs: Parameters<typeof inbox>[0]) => (['active', 'done'] as const).filter((filter) => ids(inbox(runs), { filter }).length);
    expect(tabOf(last, { ...run, id: 'first', updatedAt: 5, lastVisitedAt: 6 })).toEqual(['done']);
    expect(tabOf(last, { ...run, id: 'neverOpened', updatedAt: 5 })).toEqual(['done']);
    expect(tabOf(last, { ...run, id: 'working', bucket: 'WORKING', updatedAt: 5 })).toEqual(['active']);
    expect(tabOf(last, { ...run, id: 'waiting', bucket: 'BLOCKED', updatedAt: 5 })).toEqual(['active']);
    expect(tabOf({ ...last, lastVisitedAt: 1 })).toEqual(['active']);
  });

  it('keeps a task in its tab when the search hides the run that is pending', () => {
    const run = { origin: 'scheduled_trigger', triggerId: 'trig_1', lastVisitedAt: 9 };
    const d = inbox([{ ...run, id: 'a', title: '⚡ New name', updatedAt: 2 }, { ...run, id: 'b', title: '⚡ Old name', bucket: 'WORKING', updatedAt: 1 }]);
    expect(ids(d, { filter: 'active', query: 'new' })).toEqual(['a']);
    expect(ids(d, { filter: 'done', query: 'new' })).toEqual([]);
  });

  it('pins scheduled tasks at the top of every tab, whatever their date', () => {
    const both = (name: string, fields: object) => [
      { ...fields, id: name, updatedAt: 8 },
      { ...fields, id: `${name}Run`, origin: 'scheduled_trigger', title: `⚡ ${name}`, updatedAt: 2 },
    ];
    const d = inbox([
      ...both('ask', { bucket: 'BLOCKED' }),
      ...both('done', { bucket: 'COMPLETED', lastVisitedAt: 9 }),
      ...both('old', { status: 'ARCHIVED' }),
    ]);
    expect(ids(d, { filter: 'waiting' })).toEqual(['askRun', 'ask']);
    expect(ids(d, { filter: 'active' })).toEqual(['askRun', 'ask']);
    expect(ids(d, { filter: 'done' })).toEqual(['doneRun', 'done']);
    expect(ids(d, { filter: 'archived' })).toEqual(['oldRun', 'old']);
  });

  it('never merges threads that only share a title', () => {
    expect(ids(inbox([{ id: 'a', title: 'Same', updatedAt: 1 }, { id: 'b', title: 'Same', updatedAt: 1 }]), { filter: 'active' })).toHaveLength(2);
  });
});

describe('newCount', () => {
  it('forgets older runs once the latest one was opened', () => {
    const run = { origin: 'scheduled_trigger', triggerId: 'trig_1' };
    const d = inbox([{ ...run, id: 'last', updatedAt: 9, lastVisitedAt: 10 }, { ...run, id: 'first', updatedAt: 5, lastVisitedAt: 1 }]);
    expect(newCount(d, 'active')).toBe(0);
  });

  it('counts new entries per tab, a scheduled task once', () => {
    const fresh = { updatedAt: 5, lastVisitedAt: 1 };
    const run = { ...fresh, origin: 'scheduled_trigger', triggerId: 'trig_1' };
    const d = inbox([
      { ...run, id: 'run1' },
      { ...run, id: 'run2' },
      { ...fresh, id: 'ask', bucket: 'BLOCKED' },
      { ...fresh, id: 'done' },
      { id: 'seen', updatedAt: 5, lastVisitedAt: 9 },
    ]);
    expect([newCount(d, 'waiting'), newCount(d, 'active'), newCount(d, 'done')]).toEqual([1, 3, 0]);
  });
});
