import { describe, expect, it } from 'vitest';
import { classify } from '../src/core/classify';
import { markSeen, mergeExtracted, projectLooks, recordShape, recordVisit } from '../src/core/store';
import { emptyInbox } from '../src/core/types';
import { cleanTitle, parseUrl, threadUrl } from '../src/core/url';
import { groupRuns, listThreads, newCount, NO_PROJECT, projectOptions, projectTile, relativeTime, TILE_COLORS, type Filter } from '../src/ui/format';

describe('mergeExtracted', () => {
  it('keeps known fields and ignores stale payloads', () => {
    let d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', title: 'A', bucket: 'BLOCKED', updatedAt: 10, seenAt: 1 }], projects: [] });
    d = mergeExtracted(d, { threads: [{ id: 'session_1', bucket: 'COMPLETED', updatedAt: 5, seenAt: 2 }], projects: [] });
    expect(d.threads.session_1).toMatchObject({ title: 'A', bucket: 'BLOCKED' });
    d = mergeExtracted(d, { threads: [{ id: 'session_1', bucket: 'COMPLETED', updatedAt: 20, seenAt: 3 }], projects: [] });
    expect(d.threads.session_1).toMatchObject({ title: 'A', bucket: 'COMPLETED', updatedAt: 20 });
  });
});

describe('mergeExtracted, freshness', () => {
  it('drops a pending question once a fresh payload reports none', () => {
    let d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', needsAction: 'Which option?', updatedAt: 10, seenAt: 1 }], projects: [] });
    expect(classify(d.threads.session_1)).toBe('waiting');
    d = mergeExtracted(d, { threads: [{ id: 'session_1', updatedAt: 20, seenAt: 2, clear: ['needsAction'] }], projects: [] });
    expect(d.threads.session_1.needsAction).toBeUndefined();
    expect(classify(d.threads.session_1)).not.toBe('waiting');
  });

  it('does not flag threads as new the first time it sees them', () => {
    const d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', updatedAt: 10, seenAt: 1 }], projects: [] });
    expect(classify(d.threads.session_1)).toBe('done');
    const later = mergeExtracted(d, { threads: [{ id: 'session_1', updatedAt: 30, seenAt: 2 }], projects: [] });
    expect(classify(later.threads.session_1)).toBe('unseen');
  });

  it('treats activity on the open thread as seen, even with a server clock ahead', () => {
    let d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', updatedAt: 10, seenAt: 1 }], projects: [] });
    d = mergeExtracted(d, { threads: [{ id: 'session_1', updatedAt: 500, seenAt: 2 }], projects: [] });
    d = markSeen(d, 'session_1', 100);
    expect(classify(d.threads.session_1)).toBe('done');
  });
});

describe('recordVisit', () => {
  it('remembers the URL, the project and the visit time of a thread', () => {
    const href = 'https://claude.ai/code/project/chan_01P/session_01T';
    const d = recordVisit(emptyInbox(), { href, ...parseUrl(href), title: 'Mon fil' }, 42);
    expect(d.threads.session_01T).toMatchObject({ projectId: 'chan_01P', url: href, lastVisitedAt: 42, title: 'Mon fil', unread: false });
    expect(threadUrl(d.threads.session_01T)).toBe(href);
  });

  it('names a project from its page', () => {
    const href = 'https://claude.ai/code/project/chan_01P';
    const d = recordVisit(emptyInbox(), { href, ...parseUrl(href), title: 'Cbl-log' });
    expect(d.projects.chan_01P).toMatchObject({ name: 'Cbl-log', url: href });
  });
});

describe('recordShape', () => {
  it('masks ids in URLs and keeps one entry per endpoint', () => {
    let d = recordShape(emptyInbox(), 'https://claude.ai/api/x/session_01A?y=1', ['a']);
    d = recordShape(d, 'https://claude.ai/api/x/session_01B', ['b']);
    expect(d.shapes).toHaveLength(1);
    expect(d.shapes[0]).toMatchObject({ url: 'https://claude.ai/api/x/session_*', keys: ['b'] });
  });

  it('masks organization UUIDs and numeric ids in the path', () => {
    const d = recordShape(emptyInbox(), 'https://claude.ai/api/organizations/3f1c2b7e-1a2b-4c3d-8e9f-0123456789ab/items/123456', []);
    expect(d.shapes[0].url).toBe('https://claude.ai/api/organizations/<uuid>/items/<id>');
  });
});

describe('projectLooks', () => {
  it('exports icons and colours only, never names or free text', () => {
    const d = mergeExtracted(emptyInbox(), {
      threads: [],
      projects: [
        { id: 'chan_1', name: 'Private', icon: 'rocket', color: '#aabbcc', seenAt: 0 },
        { id: 'chan_2', name: 'Other', icon: 'https://example.com/x.png', color: '', seenAt: 0 },
      ],
    });
    expect(projectLooks(d)).toEqual([{ icon: 'rocket', color: '#aabbcc' }, { icon: '<other>' }]);
  });
});

describe('url helpers', () => {
  it('ignores other hosts and strips the app suffix from titles', () => {
    expect(parseUrl('https://example.com/code/session_01A')).toEqual({});
    expect(cleanTitle('Mon fil - Claude')).toBe('Mon fil');
    expect(cleanTitle('Claude Code')).toBeUndefined();
  });
});

describe('format', () => {
  it('lists threads across projects by date: oldest wait first, else latest first', () => {
    const d = mergeExtracted(emptyInbox(), {
      threads: [
        { id: 'session_a', projectId: 'chan_1', bucket: 'BLOCKED', updatedAt: 30, seenAt: 0 },
        { id: 'session_b', projectId: 'chan_2', bucket: 'BLOCKED', updatedAt: 10, seenAt: 0 },
        { id: 'session_c', projectId: 'chan_1', bucket: 'BLOCKED', updatedAt: 5, seenAt: 0 },
        { id: 'session_d', projectId: 'chan_2', bucket: 'COMPLETED', updatedAt: 20, seenAt: 0 },
      ],
      projects: [{ id: 'chan_2', name: 'Side project', seenAt: 0 }],
    });
    expect(listThreads(d, 'waiting').map((t) => t.id)).toEqual(['session_c', 'session_b', 'session_a']);
    expect(listThreads(d, 'active').map((t) => t.id)).toEqual(['session_a', 'session_d', 'session_b', 'session_c']);
    expect(listThreads(d, 'waiting', 'side').map((t) => t.id)).toEqual(['session_b']);
  });

  it('filters by project, and offers only projects that have threads', () => {
    const d = mergeExtracted(emptyInbox(), {
      threads: [
        { id: 'session_a', projectId: 'chan_z', updatedAt: 1, seenAt: 0 },
        { id: 'session_b', projectId: 'chan_e', updatedAt: 2, seenAt: 0 },
        { id: 'session_c', updatedAt: 3, seenAt: 0 },
      ],
      projects: [
        { id: 'chan_z', name: 'Zoo', seenAt: 0 },
        { id: 'chan_e', name: 'École', seenAt: 0 },
        { id: 'chan_empty', name: 'Vide', seenAt: 0 },
      ],
    });
    expect(projectOptions(d).map((o) => o.label)).toEqual(['Tous les projets', 'École', 'Zoo', 'Hors projet']);
    expect(listThreads(d, 'active', '', 'chan_z').map((t) => t.id)).toEqual(['session_a']);
    expect(listThreads(d, 'active', '', NO_PROJECT).map((t) => t.id)).toEqual(['session_c']);
    expect(listThreads(d, 'active', '', '')).toHaveLength(3);
  });

  it('merges the runs of a scheduled task into one entry, except in the waiting tab', () => {
    const run = { origin: 'scheduled_trigger', title: '⚡ Weekly', seenAt: 0 };
    const threads = [
      { ...run, id: 'session_3', triggerId: 'trig_1', updatedAt: 3 },
      { ...run, id: 'session_x', triggerId: 'trig_2', title: '⚡ Daily', updatedAt: 2 },
      { ...run, id: 'session_1', updatedAt: 1 },
      { id: 'session_a', title: 'Same', updatedAt: 1, seenAt: 0 },
      { id: 'session_b', title: 'Same', updatedAt: 1, seenAt: 0 },
    ];
    const ids = (f: Filter) => groupRuns(threads, f).map((e) => e.runs.map((t) => t.id));
    expect(ids('scheduled')).toEqual([['session_3', 'session_1'], ['session_x'], ['session_a'], ['session_b']]);
    expect(ids('waiting')).toHaveLength(5);
  });

  it('counts new entries per tab, a scheduled task once', () => {
    const run = { origin: 'scheduled_trigger', triggerId: 'trig_1', updatedAt: 5, lastVisitedAt: 1, seenAt: 0 };
    const list = [
      { ...run, id: 'session_1' },
      { ...run, id: 'session_2' },
      { id: 'session_a', bucket: 'BLOCKED', updatedAt: 5, lastVisitedAt: 1, seenAt: 0 },
      { id: 'session_b', updatedAt: 5, lastVisitedAt: 1, seenAt: 0 },
      { id: 'session_c', updatedAt: 5, lastVisitedAt: 9, seenAt: 0 },
    ];
    const d = { ...emptyInbox(), threads: Object.fromEntries(list.map((t) => [t.id, t])) };
    expect([newCount(d, 'waiting'), newCount(d, 'active'), newCount(d, 'scheduled')]).toEqual([1, 2, 1]);
  });

  it('gives each project a stable tile', () => {
    const tile = projectTile({ id: 'chan_1', name: 'side project', seenAt: 0 });
    expect(tile.symbol).toBe('S');
    expect(projectTile({ id: 'chan_1', name: 'A', icon: '👩‍💻', seenAt: 0 }).symbol).toBe('👩‍💻');
    expect(projectTile({ id: 'chan_1', name: 'A', icon: 'rocket', seenAt: 0 }).symbol).toBe('A');
    expect(tile.color).toBeLessThan(TILE_COLORS);
    expect(projectTile({ id: 'chan_1', name: 'Renamed', seenAt: 5 }).color).toBe(tile.color);
    expect(projectTile({ id: 'chan_1', seenAt: 0 }).symbol).toBe('?');
  });

  it('lists scheduled runs in their own tab, and in the waiting tab when blocked', () => {
    const d = mergeExtracted(emptyInbox(), {
      threads: [
        { id: 'session_mine', origin: 'web_claude_ai', updatedAt: 1, seenAt: 0 },
        { id: 'session_run', origin: 'scheduled_trigger', updatedAt: 2, seenAt: 0 },
        { id: 'session_ask', origin: 'scheduled_trigger', bucket: 'BLOCKED', updatedAt: 3, seenAt: 0 },
        { id: 'session_old', origin: 'scheduled_trigger', status: 'ARCHIVED', updatedAt: 4, seenAt: 0 },
      ],
      projects: [],
    });
    const ids = (f: Filter) => listThreads(d, f).map((t) => t.id);
    expect(ids('active')).toEqual(['session_mine']);
    expect(ids('scheduled')).toEqual(['session_ask', 'session_run']);
    expect(ids('waiting')).toEqual(['session_ask']);
    expect(ids('archived')).toEqual(['session_old']);
  });

  it('writes relative times in French', () => {
    expect(relativeTime(0, 30_000)).toBe('');
    expect(relativeTime(1, 5 * 60_000)).toBe('il y a 5 min');
    expect(relativeTime(1, 26 * 3_600_000)).toBe('hier');
  });
});
