// The settings, unfolded under the panel's header. Each change applies at once.
import { DEFAULT_SETTINGS, REFRESH_CHOICES, shortcutFrom, type Settings } from '../core/settings';
import { h } from './dom';
import { refreshLabel, shortcutLabel } from './format';

const HINT = 'Clique sur le raccourci pour le changer.';

/** The user's keyboard, when the browser can tell (Chromium only, missing from TypeScript's types). */
async function readLayout(): Promise<ReadonlyMap<string, string> | undefined> {
  const { keyboard } = navigator as { keyboard?: { getLayoutMap(): Promise<ReadonlyMap<string, string>> } };
  return keyboard?.getLayoutMap().catch(() => undefined);
}

export function createSettings(save: (settings: Settings) => void) {
  let settings = DEFAULT_SETTINGS;
  let recording = false;
  let layout: ReadonlyMap<string, string> | undefined;

  const interval = h(
    'select',
    { id: 'refresh', change: () => save({ ...settings, refreshMs: Number(interval.value) }) },
    ...REFRESH_CHOICES.map((ms) => h('option', { value: String(ms) }, refreshLabel(ms))),
  );
  const shortcut = h('button', {
    id: 'shortcut',
    class: 'shortcut',
    click: () => {
      record(true);
      void readLayout().then((map) => (layout = map));
    },
    blur: () => record(false),
    keydown: (e) => onKey(e as KeyboardEvent),
  });
  const hint = h('p', { class: 'hint', role: 'status' }, HINT);
  const reset = h('button', { class: 'link', click: () => save(DEFAULT_SETTINGS) }, 'Valeurs par défaut');
  const element = h(
    'section',
    { class: 'settings', id: 'settings', 'aria-label': 'Réglages' },
    h('label', { for: 'refresh' }, 'Actualiser les projets'),
    interval,
    h('label', { for: 'shortcut' }, 'Ouvrir le panneau'),
    shortcut,
    hint,
    reset,
  );
  element.hidden = true;

  function record(value: boolean) {
    recording = value;
    shortcut.classList.toggle('recording', value);
    shortcut.textContent = value ? 'Tape le raccourci…' : shortcutLabel(settings.shortcut);
    hint.textContent = value ? 'Alt + une touche, ou Ctrl + Maj + une touche. Échap pour annuler.' : HINT;
  }

  function onKey(e: KeyboardEvent) {
    // Tab still leaves the field, which ends the recording.
    if (!recording || e.key === 'Tab') return;
    // Neither the panel nor claude.ai may act on what is typed here.
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') return record(false);
    const typed = shortcutFrom(e, layout);
    if (!typed) return;
    record(false);
    save({ ...settings, shortcut: typed });
  }

  return {
    element,
    show(next: Settings) {
      settings = next;
      interval.value = String(next.refreshMs);
      reset.hidden = JSON.stringify(next) === JSON.stringify(DEFAULT_SETTINGS);
      // Another tab can change the settings while a shortcut is being typed here.
      if (!recording) record(false);
    },
  };
}
