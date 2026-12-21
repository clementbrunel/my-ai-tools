import { describe, expect, it } from 'vitest';
import { classify } from '../src/core/classify';
import { extract } from '../src/core/extract';
import { markSeen, mergeExtracted, recordShape, recordVisit, upgrade } from '../src/core/store';
import { emptyInbox } from '../src/core/types';
import { cleanTitle, parseUrl, threadUrl } from '../src/core/url';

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

describe('one session under two ids', () => {
  const seen = { session_1: { id: 'session_1', lastVisitedAt: 50, url: 'https://claude.ai/code/session_1', seenAt: 50 } };

  it('applies a visit to the thread listed under the other spelling', () => {
    const { threads } = extract({ data: [{ id: 'cse_1', title: 'T', updated_at: 1_700_000_000 }] });
    let d = mergeExtracted(emptyInbox(), { threads, projects: [] });
    d = recordVisit(d, { href: 'https://claude.ai/code/session_1', ...parseUrl('https://claude.ai/code/session_1') });
    expect(Object.keys(d.threads)).toEqual(['session_1']);
    expect(classify(d.threads.session_1)).toBe('done');
  });

  it('merges the copies already stored, keeping the last visit', () => {
    const d = upgrade({ threads: { ...seen, cse_1: { id: 'cse_1', title: 'T', updatedAt: 40, lastVisitedAt: 10, seenAt: 40 } } });
    expect(Object.keys(d.threads)).toEqual(['session_1']);
    expect(d.threads.session_1).toMatchObject({ id: 'session_1', title: 'T', updatedAt: 40, lastVisitedAt: 50, url: seen.session_1.url });
    expect(d.tasks).toEqual({});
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

describe('url helpers', () => {
  it('ignores other hosts and strips the app suffix from titles', () => {
    expect(parseUrl('https://example.com/code/session_01A')).toEqual({});
    expect(cleanTitle('Mon fil - Claude')).toBe('Mon fil');
    expect(cleanTitle('Claude Code')).toBeUndefined();
  });
});
