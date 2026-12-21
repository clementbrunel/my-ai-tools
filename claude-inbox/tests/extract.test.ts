import { describe, expect, it } from 'vitest';
import { extract, shapeOf } from '../src/core/extract';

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
    expect(threads[0]).toMatchObject({ id: 'cse_01T', projectId: 'chan_01P' });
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

describe('shapeOf', () => {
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
