import { describe, expect, it } from 'vitest';
import { extract, shapeOf, transcriptAt } from '../src/core/extract';

describe('extract', () => {
  it('finds sessions in a list payload, with status, summary and project', () => {
    const json = {
      data: [
        {
          id: 'session_01ABC',
          title: 'Add a dark mode',
          session_status: 'SESSION_STATUS_IDLE',
          status_bucket: 'SESSION_STATUS_BUCKET_BLOCKED',
          updated_at: '2026-12-16T08:47:41Z',
          unread: true,
          origin: 'scheduled_trigger',
          project_id: 'chan_01XYZ',
          post_turn_summary: { needs_action: 'Which option?' },
        },
      ],
    };
    const { threads } = extract(json, 1);
    expect(threads).toEqual([
      {
        id: 'session_01ABC',
        title: 'Add a dark mode',
        projectId: 'chan_01XYZ',
        status: 'SESSION_STATUS_IDLE',
        bucket: 'SESSION_STATUS_BUCKET_BLOCKED',
        needsAction: 'Which option?',
        origin: 'scheduled_trigger',
        unread: true,
        updatedAt: Date.parse('2026-12-16T08:47:41Z'),
        seenAt: 1,
      },
    ]);
  });

  it('attaches threads nested under a project to that project', () => {
    const json = { project: { id: 'chan_01P', name: 'Cbl-log', threads: [{ id: 'cse_01T', title: 'Fix' }] } };
    const { threads, projects } = extract(json);
    expect(projects.map((p) => [p.id, p.name])).toEqual([['chan_01P', 'Cbl-log']]);
    expect(threads[0]).toMatchObject({ id: 'session_01T', projectId: 'chan_01P' });
  });

  it('reads project_id/project_name pairs and epoch-second timestamps', () => {
    const { projects, threads } = extract([
      { project_id: 'chan_01A', project_name: 'Side project' },
      { uuid: 'session_01B', name: 'x', updated_at: 1_700_000_000 },
    ]);
    expect(projects[0]).toMatchObject({ id: 'chan_01A', name: 'Side project' });
    expect(threads[0].updatedAt).toBe(1_700_000_000_000);
  });

  it('ignores unrelated objects and stays bounded on deep input', () => {
    let deep: unknown = { id: 'session_01Deep' };
    for (let i = 0; i < 50; i++) deep = { child: deep };
    expect(extract({ id: 'user_1', name: 'me' }).threads).toEqual([]);
    expect(extract(deep).threads).toEqual([]);
  });
});

describe('extract, robustness', () => {
  it('does not take a thread\'s events for the thread itself', () => {
    const json = {
      id: 'session_01X',
      title: 'Real title',
      status_bucket: 'SESSION_STATUS_BUCKET_BLOCKED',
      events: [{ session_id: 'session_01X', status: 'running', summary: 'tool call' }],
    };
    const { threads } = extract(json);
    expect(threads).toHaveLength(1);
    expect(threads[0]).toMatchObject({ title: 'Real title', bucket: 'SESSION_STATUS_BUCKET_BLOCKED' });
  });

  it('still accepts session_id on thread-like objects', () => {
    expect(extract({ session_id: 'session_01Y', title: 'T' }).threads[0]).toMatchObject({ id: 'session_01Y' });
  });

  it('marks fields that are present but empty as cleared', () => {
    const [t] = extract({ id: 'session_01Z', status_bucket: 'IDLE', post_turn_summary: { needs_action: '' } }).threads;
    expect(t.needsAction).toBeUndefined();
    expect(t.clear).toEqual(['needsAction']);
  });

  it('finds every thread of a long list with rich objects', () => {
    const rich = () => Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`k${i}`, { a: { b: i } }]));
    const data = Array.from({ length: 400 }, (_, i) => ({ id: `session_${i}`, title: `T${i}`, meta: rich() }));
    expect(extract({ data }).threads).toHaveLength(400);
  });
});

describe('extract, session payloads of the web app', () => {
  it('reads the origin from config and the project from relations', () => {
    const json = { data: [{ id: 'cse_01R', title: 'Run', trigger_id: 'trig_1', config: { origin: 'scheduled_trigger' }, relations: [{ type: 'x', target: { id: 'chan_01P' } }] }] };
    expect(extract(json).threads[0]).toMatchObject({ origin: 'scheduled_trigger', triggerId: 'trig_1', projectId: 'chan_01P' });
  });

  it('falls back on the project named by the request URL', () => {
    expect(extract({ data: [{ id: 'cse_01T', title: 'T' }] }, 1, 'chan_01P').threads[0].projectId).toBe('chan_01P');
  });

  it('reads project icon and colour, and tells "none" from "not sent"', () => {
    const { projects } = extract({ data: [{ id: 'chan_1', name: 'A', icon: '🚀', color: '#aabbcc' }, { id: 'chan_2', icon: null }] }, 1);
    expect(projects[0]).toMatchObject({ icon: '🚀', color: '#aabbcc' });
    expect(projects[1].icon).toBe('');
    expect(projects[1].color).toBeUndefined();
  });
});

describe('extract, scheduled tasks', () => {
  it('reads whether a task is switched on, and not its last run as a thread', () => {
    const json = { data: [{ id: 'trig_1', name: 'Weekly', enabled: false, last_run: { status: 'DONE', session_id: 'cse_1' } }, { id: 'trig_2' }] };
    expect(extract(json, 1)).toEqual({ threads: [], projects: [], tasks: [{ id: 'trig_1', name: 'Weekly', enabled: false, seenAt: 1 }] });
  });
});

describe('transcriptAt', () => {
  const event = (at: string) => ({ event_id: 'e', event_type: 'user', created_at: at, payload: {} });

  it('dates a page of messages, or one live message', () => {
    const page = { data: [event('2026-01-01T00:00:00Z'), event('2026-01-02T00:00:00Z')] };
    expect(transcriptAt(page)).toBe(Date.parse('2026-01-02T00:00:00Z'));
    expect(transcriptAt(event('2026-01-03T00:00:00Z'))).toBe(Date.parse('2026-01-03T00:00:00Z'));
  });

  it('ignores anything else', () => {
    for (const other of [{ data: [{ id: 'session_1', title: 'T' }] }, { data: [] }, null]) expect(transcriptAt(other)).toBeUndefined();
  });
});

describe('extract, project chat', () => {
  const channel = { id: 'chan_1', name: 'P', channel_session_id: 'cse_9', last_message_at: '2026-01-02T00:00:00Z', has_unread: true, archived_at: null };

  it('lists the chat of a project as a thread', () => {
    const { threads, projects } = extract({ data: [channel] }, 1);
    expect(projects[0].sessions).toEqual(['session_9']);
    expect(threads).toEqual([
      { id: 'chan_1', projectId: 'chan_1', status: undefined, unread: true, updatedAt: Date.parse(channel.last_message_at), seenAt: 1, clear: ['status'] },
    ]);
  });

  it('skips a project without messages and archives an archived one', () => {
    expect(extract({ ...channel, last_message_at: null }).threads).toEqual([]);
    expect(extract({ ...channel, archived_at: '2026-01-03T00:00:00Z' }).threads[0].status).toBe('archived');
  });
});

describe('shapeOf', () => {
  it('masks ids of kinds it does not know, and keeps field names', () => {
    expect(shapeOf({ env_01AbCdEfGhIjKl: 1, last_event_at: 1, overviewSessionId: 1 })).toEqual(['<id>', 'last_event_at', 'overviewSessionId']);
  });

  it('masks opaque keys', () => {
    expect(shapeOf({ 'secret:1Ab+/x': 1, 'fr-FR': 1 })).toEqual(['<id>', 'fr-FR']);
  });

  it('keeps key paths and never values', () => {
    const keys = shapeOf({ data: [{ id: 'session_secret', title: 'private' }], has_more: true });
    expect(keys).toEqual(['data', 'data[].id', 'data[].title', 'has_more']);
    expect(JSON.stringify(keys)).not.toContain('private');
  });

  it('masks keys that are ids or emails', () => {
    const keys = shapeOf({ session_01ABC: { a: 1 }, 'someone@example.com': 1, '3f1c2b7e-1a2b-4c3d-8e9f-0123456789ab': 1 });
    expect(keys).toEqual(['session_*', 'session_*.a', '<email>', '<uuid>']);
  });
});
