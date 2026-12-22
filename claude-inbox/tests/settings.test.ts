import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, matches, parseSettings, shortcutFrom, type Settings } from '../src/core/settings';
import { shortcutLabel } from '../src/ui/format';

const press = (code: string, key: string, held = '') => ({
  code,
  key,
  ctrlKey: held.includes('ctrl'),
  altKey: held.includes('alt'),
  shiftKey: held.includes('shift'),
  metaKey: held.includes('meta'),
  getModifierState: (name: string) => name === 'AltGraph' && held.includes('graph'),
});

describe('parseSettings', () => {
  it('brings back what was saved', () => {
    const settings: Settings = { refreshMs: 0, shortcut: { ctrl: true, alt: false, shift: true, meta: false, code: 'KeyK', key: 'K' } };
    expect(parseSettings(JSON.parse(JSON.stringify(settings)))).toEqual(settings);
  });

  it('falls back to the default on anything unusable, one setting at a time', () => {
    for (const raw of [undefined, null, 3, {}, { refreshMs: 5, shortcut: 'x' }, { shortcut: { ctrl: true, code: 'KeyC', key: 'C' } }]) {
      expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
    }
    expect(parseSettings({ refreshMs: 300_000, shortcut: {} })).toEqual({ ...DEFAULT_SETTINGS, refreshMs: 300_000 });
  });
});

describe('shortcuts', () => {
  it('records a key with its modifiers, named as on the keyboard', () => {
    const label = (...args: Parameters<typeof press>) => {
      const shortcut = shortcutFrom(press(...args));
      return shortcut && shortcutLabel(shortcut);
    };
    // The A of a French keyboard sits where the Q is on a US one.
    expect(label('KeyQ', 'a', 'alt')).toBe('Alt+A');
    // On a Mac, Alt makes the key type another character.
    expect(label('KeyI', 'ˆ', 'alt shift')).toBe('Alt+Maj+I');
    expect(label('Digit1', '&', 'ctrl shift')).toBe('Ctrl+Maj+1');
  });

  it('names the other keys after the keyboard layout when it is known', () => {
    const azerty = new Map([['KeyM', ','], ['KeyQ', 'a'], ['Digit1', '&']]);
    const key = (...args: Parameters<typeof press>) => shortcutFrom(press(...args), azerty)?.key;
    expect(key('KeyM', ',', 'alt')).toBe(',');
    expect(key('KeyQ', 'æ', 'alt')).toBe('A');
    expect(key('Digit1', '1', 'alt shift')).toBe('1');
    expect(key('F2', 'F2', 'alt')).toBe('F2');
  });

  it('refuses modifiers alone, plain keys, the page\'s own shortcuts and AltGr', () => {
    expect(shortcutFrom(press('AltLeft', 'Alt', 'alt'))).toBeUndefined();
    expect(shortcutFrom(press('KeyI', 'I', 'shift'))).toBeUndefined();
    expect(shortcutFrom(press('KeyC', 'c', 'ctrl'))).toBeUndefined();
    expect(shortcutFrom(press('Digit0', '@', 'ctrl alt graph'))).toBeUndefined();
  });

  it('matches the exact combination only', () => {
    const { shortcut } = DEFAULT_SETTINGS;
    expect(matches(press('KeyI', 'I', 'alt shift'), shortcut)).toBe(true);
    expect(matches(press('KeyI', 'I', 'ctrl alt shift'), shortcut)).toBe(false);
    expect(matches(press('KeyI', 'i', 'alt'), shortcut)).toBe(false);
    expect(matches(press('KeyK', 'K', 'alt shift'), shortcut)).toBe(false);
  });
});
