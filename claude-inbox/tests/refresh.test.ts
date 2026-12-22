import { describe, expect, it } from 'vitest';
import { createRefresh, REFRESH_MS } from '../src/core/refresh';

describe('createRefresh', () => {
  it('asks once a minute after the list came in, only while the panel is watched', () => {
    const refresh = createRefresh();
    expect(refresh.isDue(true, 0)).toBe(false);
    refresh.received(0);
    expect(refresh.isDue(true, REFRESH_MS - 1)).toBe(false);
    expect(refresh.isDue(false, REFRESH_MS * 5)).toBe(false);
    expect(refresh.isDue(true, REFRESH_MS * 5)).toBe(true);
    expect(refresh.isDue(true, REFRESH_MS * 5 + 1)).toBe(false);
  });

  it('gives up after three requests without an answer, until the list comes in again', () => {
    const refresh = createRefresh();
    refresh.received(0);
    expect([1, 2, 3, 4, 5].map((n) => refresh.isDue(true, REFRESH_MS * n))).toEqual([true, true, true, false, false]);
    refresh.received(REFRESH_MS * 6);
    expect(refresh.isDue(true, REFRESH_MS * 7)).toBe(true);
  });

  it('asks again after giving up once the user follows a link', () => {
    const refresh = createRefresh();
    refresh.received(0);
    for (const n of [1, 2, 3]) refresh.isDue(true, REFRESH_MS * n);
    refresh.resume();
    expect(refresh.isDue(true, REFRESH_MS * 3 + 1)).toBe(false);
    expect(refresh.isDue(true, REFRESH_MS * 4)).toBe(true);
  });
});
