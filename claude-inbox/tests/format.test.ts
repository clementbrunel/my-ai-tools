import { describe, expect, it } from 'vitest';
import { projectLooks } from '../src/core/project';
import type { Project } from '../src/core/types';
import { projectOptions, projectTile, relativeTime, TILE_COLORS, threadTitle } from '../src/ui/format';
import { COLORS, DEFAULT_ICON, ICONS } from '../src/ui/icons';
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

  it('shows the icon and colour of a project', () => {
    const tile = (over: Partial<Project>) => projectTile({ id: 'chan_1', name: 'side project', seenAt: 0, ...over });
    expect(tile({ icon: 'Mailbox', color: 'blue' })).toEqual({ path: ICONS.Mailbox, initial: 'S', background: COLORS.blue });
    expect(tile({ icon: '', color: '' })).toEqual({ path: DEFAULT_ICON, initial: 'S' });
  });

  it('draws every icon as a single path', () => {
    for (const [name, path] of Object.entries(ICONS)) expect(path, name).toMatch(/^M[-\d.\sa-z]+$/i);
    expect(ICONS.Projects).toBe(DEFAULT_ICON);
  });

  it('knows every colour claude.ai offers', () => {
    expect(Object.keys(COLORS).sort()).toEqual(['aqua', 'blue', 'gray', 'green', 'magenta', 'orange', 'red', 'violet', 'yellow']);
  });

  it('falls back on the initial and a stable colour', () => {
    const tile = (over: Partial<Project>) => projectTile({ id: 'chan_1', seenAt: 0, ...over });
    expect(tile({}).initial).toBe('?');
    expect(tile({ name: 'A', icon: 'NewOne', color: 'newone' })).toEqual({ path: undefined, initial: 'A', color: tile({}).color });
    expect(tile({}).color).toBeLessThan(TILE_COLORS);
  });
});

describe('relativeTime', () => {
  it('writes relative times in French', () => {
    expect(relativeTime(0, 30_000)).toBe('');
    expect(relativeTime(1, 5 * 60_000)).toBe('il y a 5 min');
    expect(relativeTime(1, 26 * 3_600_000)).toBe('hier');
  });
});

describe('threadTitle', () => {
  it('names the main chat of a project after the project', () => {
    const project = { id: 'chan_1', name: 'Potager', seenAt: 1 };
    expect(threadTitle({ id: 'chan_1', projectId: 'chan_1', seenAt: 1 }, project)).toBe('Potager');
    expect(threadTitle({ id: 'session_1', projectId: 'chan_1', title: 'Arrosage', seenAt: 1 }, project)).toBe('Arrosage');
    expect(threadTitle({ id: 'session_1', seenAt: 1 })).toBe('session_1');
  });
});
