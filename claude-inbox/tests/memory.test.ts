import { describe, expect, it } from 'vitest';
import { parsePanel, type PanelState } from '../src/ui/memory';

const DEFAULT: PanelState = { view: { filter: 'waiting', query: '', projectId: '' }, expanded: [], showDisabled: false, scroll: 0 };

describe('parsePanel', () => {
  it('brings back what was saved', () => {
    const state: PanelState = { view: { filter: 'scheduled', query: 'index', projectId: 'chan_1' }, expanded: ['trig_1'], showDisabled: true, scroll: 120 };
    expect(parsePanel(JSON.stringify(state))).toEqual(state);
  });

  it('falls back to the default on anything unusable', () => {
    for (const raw of [null, undefined, '', '{', 'null', '3', '{"view":{"filter":"gone","query":4},"expanded":{},"scroll":"x"}']) {
      expect(parsePanel(raw)).toEqual(DEFAULT);
    }
  });
});
