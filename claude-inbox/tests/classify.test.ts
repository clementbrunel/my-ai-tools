import { describe, expect, it } from 'vitest';
import { classify, compareThreads, isScheduled } from '../src/core/classify';
import type { Thread } from '../src/core/types';

const t = (over: Partial<Thread>): Thread => ({ id: 'session_1', seenAt: 0, ...over });

describe('classify', () => {
  it('uses the status bucket when there is one', () => {
    expect(classify(t({ bucket: 'SESSION_STATUS_BUCKET_BLOCKED' }))).toBe('waiting');
    expect(classify(t({ bucket: 'SESSION_STATUS_BUCKET_WORKING' }))).toBe('working');
    expect(classify(t({ status: 'SESSION_STATUS_ARCHIVED', bucket: 'SESSION_STATUS_BUCKET_BLOCKED' }))).toBe('archived');
  });

  it('does not treat a finished thread with a follow-up question as waiting', () => {
    expect(classify(t({ bucket: 'SESSION_STATUS_BUCKET_COMPLETED', needsAction: 'Watch the PR?', updatedAt: 1, lastVisitedAt: 2 }))).toBe('done');
  });

  it('falls back on status words and needs_action without a bucket', () => {
    expect(classify(t({ status: 'requires_action' }))).toBe('waiting');
    expect(classify(t({ needsAction: 'Which model?' }))).toBe('waiting');
    expect(classify(t({ status: 'running' }))).toBe('working');
  });

  it('marks activity since the last visit as unseen', () => {
    expect(classify(t({ updatedAt: 10, lastVisitedAt: 5 }))).toBe('unseen');
    expect(classify(t({ updatedAt: 10, lastVisitedAt: 20 }))).toBe('done');
    expect(classify(t({ unread: true }))).toBe('unseen');
  });
});

describe('isScheduled', () => {
  it('recognises scheduled and manually fired runs by origin', () => {
    expect(isScheduled(t({ origin: 'scheduled_trigger' }))).toBe(true);
    expect(isScheduled(t({ origin: 'force_run_trigger' }))).toBe(true);
    expect(isScheduled(t({ origin: 'web_claude_ai', title: '⚡ Fast mode' }))).toBe(false);
  });

  it('falls back on the title prefix when the origin is unknown', () => {
    expect(isScheduled(t({ title: '⚡ Weekly review' }))).toBe(true);
    expect(isScheduled(t({ title: 'Weekly review' }))).toBe(false);
    expect(isScheduled(t({}))).toBe(false);
  });
});

describe('compareThreads', () => {
  it('puts waiting first, the longest wait on top, then the rest newest first', () => {
    const list = [
      t({ id: 'done-old', updatedAt: 1, lastVisitedAt: 9 }),
      t({ id: 'wait-new', bucket: 'BLOCKED', updatedAt: 50 }),
      t({ id: 'done-new', updatedAt: 5, lastVisitedAt: 9 }),
      t({ id: 'wait-old', bucket: 'BLOCKED', updatedAt: 10 }),
    ].sort(compareThreads);
    expect(list.map((x) => x.id)).toEqual(['wait-old', 'wait-new', 'done-new', 'done-old']);
  });
});
