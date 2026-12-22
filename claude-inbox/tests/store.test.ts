import { describe, expect, it } from 'vitest';
import { activityAt, classify } from '../src/core/classify';
import { extract } from '../src/core/extract';
import { newCount } from '../src/core/list';
import { markSeen, mergeExtracted, openThreads, recordMessages, recordRoot, recordShape, recordVisit, upgrade } from '../src/core/store';
import { emptyInbox } from '../src/core/types';
import { chatOf, cleanTitle, parseUrl, threadUrl } from '../src/core/url';

describe('mergeExtracted', () => {
  it('keeps known fields and ignores stale payloads', () => {
    let d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', title: 'A', bucket: 'BLOCKED', updatedAt: 10, seenAt: 1 }], projects: [], tasks: [] });
    d = mergeExtracted(d, { threads: [{ id: 'session_1', bucket: 'COMPLETED', updatedAt: 5, seenAt: 2 }], projects: [], tasks: [] });
    expect(d.threads.session_1).toMatchObject({ title: 'A', bucket: 'BLOCKED' });
    d = mergeExtracted(d, { threads: [{ id: 'session_1', bucket: 'COMPLETED', updatedAt: 20, seenAt: 3 }], projects: [], tasks: [] });
    expect(d.threads.session_1).toMatchObject({ title: 'A', bucket: 'COMPLETED', updatedAt: 20 });
  });
});

describe('mergeExtracted, freshness', () => {
  it('drops a pending question once a fresh payload reports none', () => {
    let d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', needsAction: 'Which option?', updatedAt: 10, seenAt: 1 }], projects: [], tasks: [] });
    expect(classify(d.threads.session_1)).toBe('waiting');
    d = mergeExtracted(d, { threads: [{ id: 'session_1', updatedAt: 20, seenAt: 2, clear: ['needsAction'] }], projects: [], tasks: [] });
    expect(d.threads.session_1.needsAction).toBeUndefined();
    expect(classify(d.threads.session_1)).not.toBe('waiting');
  });

  it('does not flag threads as new the first time it sees them', () => {
    const d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', updatedAt: 10, seenAt: 1 }], projects: [], tasks: [] });
    expect(classify(d.threads.session_1)).toBe('done');
    const later = mergeExtracted(d, { threads: [{ id: 'session_1', updatedAt: 30, seenAt: 2 }], projects: [], tasks: [] });
    expect(classify(later.threads.session_1)).toBe('unseen');
  });

  it('counts running and waiting threads it discovers, until they are opened', () => {
    const found = ['WORKING', 'BLOCKED'].map((bucket, i) => ({ id: `session_${i}`, bucket, updatedAt: 10, seenAt: 1 }));
    let d = mergeExtracted(emptyInbox(), { threads: found, projects: [], tasks: [] });
    expect([newCount(d, 'active'), newCount(d, 'waiting')]).toEqual([2, 1]);
    d = markSeen(markSeen(d, 'session_0', 20), 'session_1', 20);
    d = mergeExtracted(d, { threads: [{ ...found[0], updatedAt: 60_000 }], projects: [], tasks: [] });
    expect([newCount(d, 'active'), newCount(d, 'waiting')]).toEqual([0, 0]);
  });

  it('does not count a question already read on claude.ai when it discovers it', () => {
    const d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', bucket: 'BLOCKED', unread: false, updatedAt: 10, seenAt: 1 }], projects: [], tasks: [] });
    expect(newCount(d, 'waiting')).toBe(0);
    const asked = mergeExtracted(d, { threads: [{ id: 'session_1', bucket: 'BLOCKED', updatedAt: 60_000, seenAt: 2 }], projects: [], tasks: [] });
    expect(newCount(asked, 'waiting')).toBe(1);
  });

  it('treats activity on the open thread as seen, even with a server clock ahead', () => {
    let d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', updatedAt: 10, seenAt: 1 }], projects: [], tasks: [] });
    d = mergeExtracted(d, { threads: [{ id: 'session_1', updatedAt: 500, seenAt: 2 }], projects: [], tasks: [] });
    d = markSeen(d, 'session_1', 100);
    expect(classify(d.threads.session_1)).toBe('done');
  });
});

describe('mergeExtracted, repeated payloads', () => {
  const payload = (over: object = {}) => ({
    data: [{ id: 'session_1', title: 'T', status_bucket: 'WORKING', updated_at: '2026-01-01T10:00:00Z', ...over }, { id: 'chan_1', name: 'P', channel_session_id: 'cse_9' }, { id: 'trig_1', enabled: true }],
  });
  const d = mergeExtracted(emptyInbox(), extract(payload(), 1));

  it('changes nothing when they say nothing new', () => {
    expect(mergeExtracted(d, extract(payload(), 2))).toBe(d);
  });

  it('still takes in any difference', () => {
    const next = mergeExtracted(d, extract(payload({ status_bucket: 'BLOCKED' }), 2));
    expect(classify(next.threads.session_1)).toBe('waiting');
    expect(next.projects).toBe(d.projects);
  });

  it('forgets the oldest threads beyond 500', () => {
    const data = Array.from({ length: 510 }, (_, i) => ({ id: `session_${i}`, title: 'T', updated_at: 1_700_000_000 + i }));
    const { threads } = mergeExtracted(emptyInbox(), extract({ data }, 1));
    expect(Object.keys(threads)).toHaveLength(500);
    expect(threads.session_9).toBeUndefined();
    expect(threads.session_10).toBeDefined();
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
    expect(d.projects.chan_01P).toMatchObject({ name: 'Cbl-log' });
  });
});

describe('one session under two ids', () => {
  const seen = { session_1: { id: 'session_1', lastVisitedAt: 50, url: 'https://claude.ai/code/session_1', seenAt: 50 } };

  it('applies a visit to the thread listed under the other spelling', () => {
    const { threads } = extract({ data: [{ id: 'cse_1', title: 'T', updated_at: 1_700_000_000 }] });
    let d = mergeExtracted(emptyInbox(), { threads, projects: [], tasks: [] });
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

describe('a project with something unread', () => {
  const listed = (over: object) => extract({ data: [{ id: 'chan_1', name: 'P', last_message_at: '2026-01-01T10:00:00Z', ...over }] }, 1);
  const visited = markSeen(mergeExtracted(emptyInbox(), listed({ has_unread: false })), 'chan_1', Date.parse('2026-01-01T12:00:00Z'));

  it('comes back when claude.ai flags it, and leaves when visited', () => {
    expect(classify(visited.threads.chan_1)).toBe('done');
    const d = mergeExtracted(visited, listed({ has_unread: true, last_activity_at: '2026-01-01T11:00:00Z' }));
    expect(classify(d.threads.chan_1)).toBe('unseen');
    expect(activityAt(d.threads.chan_1)).toBe(Date.parse('2026-01-01T11:00:00Z'));
    expect(classify(markSeen(d, 'chan_1', Date.parse('2026-01-01T12:00:01Z')).threads.chan_1)).toBe('done');
  });
});

describe('threads seen without a date', () => {
  const sighting = (now: number) => extract({ id: 'session_1', title: 'T', unread: true }, now);

  it('stay where they are, without a dot, however often they are seen', () => {
    const first = mergeExtracted(emptyInbox(), sighting(1_000));
    const again = mergeExtracted(first, sighting(9_000));
    for (const d of [first, again]) {
      expect(activityAt(d.threads.session_1)).toBe(0);
      expect(classify(d.threads.session_1)).toBe('done');
    }
  });

  it('become news once a later activity is known', () => {
    const d = recordMessages(mergeExtracted(emptyInbox(), sighting(1_000)), 'session_1', 60_000);
    expect(classify(d.threads.session_1)).toBe('unseen');
  });
});

describe('resolved threads of a project', () => {
  const listed = (o: object) => extract({ threads: [{ thread_id: 'cmsg_1', session_id: 'cse_1', title: 'T', last_activity_at: '2026-01-01T10:00:05Z', ...o }] }, 1, 'chan_1');
  const session = { id: 'session_1', title: 'T', status: 'idle', updated_at: '2026-01-01T10:00:05.214Z' };
  const before = mergeExtracted(emptyInbox(), extract({ data: [session] }, 1));

  it('archives a thread once it is resolved, though its date is cut to the second', () => {
    const d = mergeExtracted(before, listed({ resolved: true, resolved_at: '2026-01-01T10:00:00Z' }));
    expect(classify(before.threads.session_1)).not.toBe('archived');
    expect(classify(d.threads.session_1)).toBe('archived');
    // The session itself does not say whether it is resolved.
    expect(classify(mergeExtracted(d, extract({ data: [session] }, 2)).threads.session_1)).toBe('archived');
    expect(d.threads.session_1.updatedAt).toBe(Date.parse(session.updated_at));
  });

  it('does not take the same date with its milliseconds for news', () => {
    const d = mergeExtracted(mergeExtracted(emptyInbox(), listed({})), extract({ data: [session] }, 2));
    expect(classify(d.threads.session_1)).toBe('done');
  });

  it('brings it back when it is reopened', () => {
    const d = mergeExtracted(before, listed({ resolved: true }));
    expect(classify(mergeExtracted(d, listed({})).threads.session_1)).not.toBe('archived');
  });
});

describe('threads beside the chat of their project', () => {
  const href = 'https://claude.ai/code/project/chan_1?thread=cmsg_1';
  const d = {
    ...emptyInbox(),
    threads: { session_1: { id: 'session_1', projectId: 'chan_1', seenAt: 1 }, session_2: { id: 'session_2', projectId: 'chan_1', seenAt: 1 }, session_9: { id: 'session_9', projectId: 'chan_1', seenAt: 1 } },
    projects: { chan_1: { id: 'chan_1', sessions: ['session_9'], seenAt: 1 } },
  };

  it('links to the project once the first message is known', () => {
    const { threads } = extract({ threads: [{ thread_id: 'cmsg_1', session_id: 'cse_1', title: 'T' }] }, 1, 'chan_1');
    expect(threadUrl(threads[0])).toBe(href);
    expect(threadUrl({ id: 'session_1', projectId: 'chan_1' })).toBe('https://claude.ai/code/session_1');
  });

  it('learns it from the page, only when the thread is certain', () => {
    expect(recordRoot(d, href, ['session_9', 'session_1']).threads.session_1.rootId).toBe('cmsg_1');
    expect(recordRoot(d, href, ['session_1', 'session_2'])).toBe(d);
    expect(recordRoot(d, href, ['session_9'])).toBe(d);
    expect(recordRoot(d, 'https://claude.ai/code/project/chan_1', ['session_1'])).toBe(d);
  });
});

describe('recordMessages', () => {
  const d = mergeExtracted(emptyInbox(), { threads: [{ id: 'session_1', updatedAt: 1_000, seenAt: 1 }], projects: [], tasks: [] });

  it('moves a known thread forward, and only forward', () => {
    expect(activityAt(recordMessages(d, 'session_1', 60_000).threads.session_1)).toBe(60_000);
    expect(recordMessages(d, 'session_1', 500)).toBe(d);
    expect(recordMessages(d, 'session_unknown', 60_000)).toBe(d);
  });

  it('does not hide a later status behind the message date', () => {
    const bumped = recordMessages(d, 'session_1', 60_000);
    const next = mergeExtracted(bumped, { threads: [{ id: 'session_1', bucket: 'BLOCKED', updatedAt: 50_000, seenAt: 2 }], projects: [], tasks: [] });
    expect(next.threads.session_1.bucket).toBe('BLOCKED');
  });
});

describe('recordShape', () => {
  it('masks ids in URLs and keeps one entry per endpoint', () => {
    let d = recordShape(emptyInbox(), 'https://claude.ai/api/x/session_01A?y=1', ['a']);
    d = recordShape(d, 'https://claude.ai/api/x/session_01B', ['b']);
    expect(d.shapes).toHaveLength(1);
    expect(d.shapes[0]).toMatchObject({ url: 'https://claude.ai/api/x/session_*', keys: ['a', 'b'] });
  });

  it('changes nothing once every kind of message of an address was seen', () => {
    const url = 'https://claude.ai/v1/watch';
    const d = recordShape(recordShape(emptyInbox(), url, ['a']), url, ['b']);
    expect(recordShape(recordShape(d, url, ['a']), url, ['b'])).toBe(d);
  });

  it('masks organization UUIDs and numeric ids in the path', () => {
    const d = recordShape(emptyInbox(), 'https://claude.ai/api/organizations/3f1c2b7e-1a2b-4c3d-8e9f-0123456789ab/items/123456', []);
    expect(d.shapes[0].url).toBe('https://claude.ai/api/organizations/<uuid>/items/<id>');
  });
});

describe('url helpers', () => {
  it('tells the chat of a project from its threads', () => {
    expect(chatOf('https://claude.ai/code/project/chan_1')).toBe('chan_1');
    expect(chatOf('https://claude.ai/code/project/chan_1?thread=cmsg_1')).toBe('chan_1');
    expect(chatOf('https://claude.ai/code/session_1')).toBeUndefined();
    expect(threadUrl({ id: 'chan_1', projectId: 'chan_1' })).toBe('https://claude.ai/code/project/chan_1');
  });

  it('ignores other hosts and strips the app suffix from titles', () => {
    expect(parseUrl('https://example.com/code/session_01A')).toEqual({});
    expect(cleanTitle('Mon fil - Claude')).toBe('Mon fil');
    expect(cleanTitle('Claude Code')).toBeUndefined();
  });
});

describe('openThreads', () => {
  const href = 'https://claude.ai/code/project/chan_01P?thread=cmsg_01B';
  const data = { ...emptyInbox(), threads: { session_B: { id: 'session_B', projectId: 'chan_01P', rootId: 'cmsg_01B', seenAt: 1 } } };

  it('knows the thread beside a chat even when its messages are not loaded again', () => {
    expect(openThreads(data, href, { href: '', ids: new Set(), before: new Set() })).toEqual(['chan_01P', 'session_B']);
  });

  it('leaves out the thread just left, whose messages can still come in', () => {
    const at = { href, ids: new Set(['session_A', 'session_C']), before: new Set(['session_A']) };
    expect(openThreads(emptyInbox(), href, at)).toEqual(['chan_01P', 'session_C']);
    expect(openThreads(emptyInbox(), 'https://claude.ai/code/session_A', at)).toEqual(['session_A']);
  });
});
