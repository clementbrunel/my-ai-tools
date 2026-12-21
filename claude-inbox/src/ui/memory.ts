// What the panel remembers. Its choice open/closed is kept for good; what it shows is kept per tab, so
// following a link (a full page load) brings the same list back, and a new tab starts fresh.
import { FILTERS, type View } from '../core/list';

const OPEN_KEY = 'claude-inbox:open';
const PANEL_KEY = 'claude-inbox:panel';

export interface PanelState {
  view: View;
  /** Keys of the scheduled tasks whose runs are unfolded. */
  expanded: string[];
  showDisabled: boolean;
  scroll: number;
}

// Storage can throw (sandboxed frame, storage disabled): the panel must still work, without memory.
function attempt<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

export function readOpen(fallback: boolean): boolean {
  const v = attempt(() => localStorage.getItem(OPEN_KEY));
  return v ? v === '1' : fallback;
}

export const saveOpen = (value: boolean) => attempt(() => localStorage.setItem(OPEN_KEY, value ? '1' : '0'));

/** Stored text back to a usable state: anything missing or unexpected gets its default. */
export function parsePanel(raw: string | null | undefined): PanelState {
  const stored = (attempt(() => JSON.parse(raw ?? '')) ?? {}) as { [K in keyof PanelState]?: unknown };
  const view = (stored.view ?? {}) as { [K in keyof View]?: unknown };
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    view: {
      filter: FILTERS.find((f) => f === view.filter) ?? 'waiting',
      query: text(view.query),
      projectId: text(view.projectId),
    },
    expanded: Array.isArray(stored.expanded) ? stored.expanded.filter((k) => typeof k === 'string') : [],
    showDisabled: stored.showDisabled === true,
    scroll: typeof stored.scroll === 'number' ? stored.scroll : 0,
  };
}

export const readPanel = (): PanelState => parsePanel(attempt(() => sessionStorage.getItem(PANEL_KEY)));

export const savePanel = (state: PanelState) => attempt(() => sessionStorage.setItem(PANEL_KEY, JSON.stringify(state)));
