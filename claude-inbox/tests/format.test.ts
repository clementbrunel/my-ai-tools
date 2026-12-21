import { describe, expect, it } from 'vitest';
import { projectLooks } from '../src/core/project';
import { projectOptions, projectTile, relativeTime, TILE_COLORS } from '../src/ui/format';
import { inbox } from './helpers';

describe('projects', () => {
  it('exports icons and colours only, never names or free text', () => {
    const d = inbox([], [
      { id: 'chan_1', name: 'Private', icon: 'rocket', color: '#aabbcc' },
      { id: 'chan_2', name: 'Same look', icon: 'rocket', color: '#aabbcc' },
      { id: 'chan_3', name: 'Other', icon: 'https://example.com/x.png', color: '' },
    ]);
    expect(projectLooks(d)).toEqual([{ icon: 'rocket', color: '#aabbcc' }, { icon: '<other>' }]);
  });

  it('offers only projects that have threads, by name', () => {
    const d = inbox(
      [{ id: 'a', projectId: 'chan_z' }, { id: 'b', projectId: 'chan_e' }, { id: 'c' }],
      [{ id: 'chan_z', name: 'Zoo' }, { id: 'chan_e', name: 'École' }, { id: 'chan_empty', name: 'Vide' }],
    );
    expect(projectOptions(d).map((o) => o.label)).toEqual(['Tous les projets', 'École', 'Zoo', 'Hors projet']);
  });

  it('gives each project a stable tile', () => {
    const tile = (over: { name?: string; icon?: string }) => projectTile({ id: 'chan_1', seenAt: 0, ...over });
    expect(tile({ name: 'side project' }).symbol).toBe('S');
    expect(tile({ name: 'A', icon: '👩‍💻' }).symbol).toBe('👩‍💻');
    expect(tile({ name: 'A', icon: 'rocket' }).symbol).toBe('A');
    expect(tile({}).symbol).toBe('?');
    expect(tile({}).color).toBeLessThan(TILE_COLORS);
    expect(tile({ name: 'Renamed' }).color).toBe(tile({ name: 'A' }).color);
  });
});

describe('relativeTime', () => {
  it('writes relative times in French', () => {
    expect(relativeTime(0, 30_000)).toBe('');
    expect(relativeTime(1, 5 * 60_000)).toBe('il y a 5 min');
    expect(relativeTime(1, 26 * 3_600_000)).toBe('hier');
  });
});
