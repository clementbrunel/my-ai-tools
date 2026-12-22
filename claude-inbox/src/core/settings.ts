// What the user can change from the panel. Stored on its own, so forgetting the threads keeps it.

export interface Shortcut {
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
  /** Physical key (`KeyboardEvent.code`): what a key types can change with the modifiers held. */
  code: string;
  /** What that key is called on the user's keyboard. */
  key: string;
}

export interface Settings {
  /** Time between two refreshes of the projects, 0 to refresh only on a click. */
  refreshMs: number;
  shortcut: Shortcut;
}

export const REFRESH_CHOICES = [30_000, 60_000, 120_000, 300_000, 600_000, 0];

export const DEFAULT_SETTINGS: Settings = {
  refreshMs: 60_000,
  shortcut: { ctrl: false, alt: true, shift: true, meta: false, code: 'KeyI', key: 'I' },
};

/** Ctrl or Cmd with a key alone belongs to the browser and the page (copy, paste, find…). */
const isAllowed = ({ ctrl, alt, shift, meta }: Shortcut): boolean => alt || ((ctrl || meta) && shift);

/** Stored value back to usable settings: anything missing or unexpected gets its default. */
export function parseSettings(raw: unknown): Settings {
  const stored = (raw ?? {}) as { [K in keyof Settings]?: unknown };
  const refreshMs = REFRESH_CHOICES.find((ms) => ms === stored.refreshMs) ?? DEFAULT_SETTINGS.refreshMs;
  const s = (stored.shortcut ?? {}) as { [K in keyof Shortcut]?: unknown };
  if (typeof s.code !== 'string' || !s.code || typeof s.key !== 'string' || !s.key) return { ...DEFAULT_SETTINGS, refreshMs };
  const shortcut = { ctrl: s.ctrl === true, alt: s.alt === true, shift: s.shift === true, meta: s.meta === true, code: s.code, key: s.key };
  return { refreshMs, shortcut: isAllowed(shortcut) ? shortcut : DEFAULT_SETTINGS.shortcut };
}

type KeyPress = Pick<KeyboardEvent, 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey' | 'code' | 'key' | 'getModifierState'>;

const MODIFIER = /^(Control|Alt|Shift|Meta|OS)(Left|Right)?$/;

/** The shortcut a key press makes, undefined when it cannot be one; `layout`: what each physical key types alone. */
export function shortcutFrom(e: KeyPress, layout?: ReadonlyMap<string, string>): Shortcut | undefined {
  // AltGr types characters (@, #, €…), and Windows also reports it as Ctrl+Alt.
  if (!e.code || MODIFIER.test(e.code) || e.getModifierState('AltGraph')) return undefined;
  // With Alt or Shift held, a key can type something else than its name: only a plain letter is trusted.
  // `code` names keys as on a US keyboard, which is right everywhere for digits only.
  const typed = /^[a-z]$/i.test(e.key) ? e.key : !e.code.startsWith('Digit') && layout?.get(e.code);
  const key = typed ? typed.toUpperCase() : e.code.replace(/^(Key|Digit)/, '');
  const shortcut = { ctrl: e.ctrlKey, alt: e.altKey, shift: e.shiftKey, meta: e.metaKey, code: e.code, key };
  return isAllowed(shortcut) ? shortcut : undefined;
}

export const matches = (e: KeyPress, s: Shortcut): boolean =>
  e.code === s.code &&
  e.ctrlKey === s.ctrl &&
  e.altKey === s.alt &&
  e.shiftKey === s.shift &&
  e.metaKey === s.meta &&
  !e.getModifierState('AltGraph');
