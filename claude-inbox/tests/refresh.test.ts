import { describe, expect, it } from 'vitest';
import { createRefresh } from '../src/core/refresh';
import { DEFAULT_SETTINGS } from '../src/core/settings';

const REFRESH_MS = DEFAULT_SETTINGS.refreshMs;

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

  it('follows a new interval from the last refresh on, and never asks when it is 0', () => {
    const refresh = createRefresh();
    expect(refresh.remaining(0)).toBeUndefined();
    refresh.received(0);
    refresh.every(300_000);
    expect(refresh.remaining(100_000)).toBe(200_000);
    expect(refresh.isDue(true, 299_999)).toBe(false);
    refresh.every(0);
    expect(refresh.remaining(100_000)).toBe(Infinity);
    expect(refresh.isDue(true, 1e12)).toBe(false);
    refresh.every(30_000);
    expect(refresh.isDue(true, 100_000)).toBe(true);
  });
});
