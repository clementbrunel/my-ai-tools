// Floating button + side panel, inside a shadow root so claude.ai's CSS and ours never mix.
import { waitingCount } from '../core/list';
import { isPlainClick } from '../core/navigate';
import { DEFAULT_SETTINGS, matches, type Settings } from '../core/settings';
import { emptyInbox, type InboxData } from '../core/types';
import { h, refill } from './dom';
import { drawing } from './drawing';
import { renderList } from './entries';
import { createFilters } from './filters';
import { shortcutLabel } from './format';
import { readOpen, readPanel, saveOpen, savePanel } from './memory';
import { createSandglass } from './sandglass';
import { createSettings } from './settings';
import { CSS } from './styles';
import { renderTabs } from './tabs';

/** Two sliders. */
const SETTINGS_ICON = 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0';

export interface SidebarActions {
  /** Follows a link of the panel in this tab. */
  open: (href: string) => void;
  reset: () => void;
  /** Asks for the project list now. */
  refresh: () => void;
  diagnostic: () => string;
  /** Keeps the settings; the panel follows them once `configure` brings them back. */
  saveSettings: (settings: Settings) => void;
}

/** `defaultOpen`: whether the panel starts open when no choice has been remembered yet. */
export function mountSidebar(actions: SidebarActions, { defaultOpen = false } = {}) {
  const host = h('div', { id: 'claude-inbox-root' });
  const root = host.attachShadow({ mode: 'open' });
  root.append(h('style', {}, CSS));
  document.documentElement.append(host);

  let data = emptyInbox();
  let open = readOpen(defaultOpen);
  /** What the panel shows, changed in place by its parts, which then ask for a redraw. */
  const state = readPanel();

  const toggle = h('button', { class: 'toggle', click: () => setOpen(!open) });
  const panel = h('aside', { class: 'panel' });
  root.append(toggle, panel);

  const filters = createFilters(state.view, redrawList);
  const sandglass = createSandglass(actions.refresh);
  const settingsPanel = createSettings(actions.saveSettings);
  const settingsButton = h(
    'button',
    { class: 'icon', title: 'Réglages', 'aria-label': 'Réglages', 'aria-expanded': 'false', 'aria-controls': 'settings', click: toggleSettings },
    drawing(SETTINGS_ICON, '0 0 24 24'),
  );
  const tabs = h('nav', { class: 'tabs', tabindex: '-1' });
  const list = h('div', { class: 'list', tabindex: '-1', scroll: () => (state.scroll = list.scrollTop) });
  const status = h('span', { class: 'status' });
  panel.append(
    h('header', {}, h('strong', {}, 'Claude Inbox'), sandglass.element, settingsButton, h('button', { class: 'icon', title: 'Fermer', click: () => setOpen(false) }, '×')),
    settingsPanel.element,
    tabs,
    filters.element,
    list,
    h(
      'footer',
      {},
      status,
      h('button', { class: 'link', click: copyDiagnostic, title: 'Copie les noms de champs vus, plus les icônes et couleurs de projet (aucune autre valeur)' }, 'Diagnostic'),
      h('button', { class: 'link', click: () => confirm('Oublier tous les fils mémorisés ?') && actions.reset() }, 'Réinitialiser'),
    ),
  );

  function setOpen(value: boolean) {
    open = value;
    saveOpen(value);
    panel.classList.toggle('open', open);
    // A closed panel has no scroll position to keep.
    if (open) list.scrollTop = state.scroll;
    if (open) filters.focus();
  }

  function toggleSettings() {
    const { element } = settingsPanel;
    element.hidden = !element.hidden;
    settingsButton.setAttribute('aria-expanded', String(!element.hidden));
  }

  let settings = DEFAULT_SETTINGS;
  function configure(next: Settings) {
    settings = next;
    toggle.title = `Claude Inbox (${shortcutLabel(next.shortcut)})`;
    sandglass.describe(next.refreshMs);
    settingsPanel.show(next);
  }

  async function copyDiagnostic() {
    const copied = await navigator.clipboard.writeText(actions.diagnostic()).then(() => true, () => false);
    status.textContent = copied ? 'Diagnostic copié' : 'Copie refusée par le navigateur';
    window.setTimeout(() => render(data), 2000);
  }

  window.addEventListener('pagehide', () => savePanel(state));

  const shortcuts = new AbortController();
  document.addEventListener('keydown', (e) => {
    if (matches(e, settings.shortcut)) {
      e.preventDefault();
      // Held down, the keys must not open and close it over and over.
      if (!e.repeat) setOpen(!open);
    } else if (e.key === 'Escape' && open && e.composedPath().includes(host)) {
      setOpen(false);
    }
  }, { signal: shortcuts.signal });

  // One listener for every link: the page, and this panel with it, stay loaded.
  panel.addEventListener('click', (e) => {
    const link = (e.target as Element).closest('a');
    if (!link || !isPlainClick(e)) return;
    e.preventDefault();
    actions.open(link.href);
  });

  function redrawList() {
    refill(list, ...renderList({ data, state, redraw: redrawList }));
  }

  function render(next: InboxData) {
    data = next;
    const waiting = waitingCount(data);
    toggle.textContent = waiting ? `Inbox · ${waiting}` : 'Inbox';
    toggle.classList.toggle('alert', waiting > 0);
    status.textContent = `${Object.keys(data.threads).length} fils mémorisés`;
    refill(tabs, ...renderTabs(data, state.view.filter, (filter) => {
      state.view.filter = filter;
      render(data);
    }));
    filters.render(data);
    redrawList();
  }

  /** The extension was reloaded: this copy of the panel is dead, only a reload of the tab brings the new one. */
  function retire() {
    shortcuts.abort();
    panel.remove();
    toggle.replaceWith(
      h('button', { class: 'toggle', title: 'L’extension a été mise à jour', click: () => location.reload() }, 'Inbox · recharger l’onglet'),
    );
  }

  panel.classList.toggle('open', open);
  configure(settings);
  const { scroll } = state;
  let restored = false;
  return {
    render(next: InboxData) {
      render(next);
      // The list has its height back only once it is filled.
      if (!restored) list.scrollTop = scroll;
      restored = true;
    },
    configure,
    retire,
    isOpen: () => open,
    countDown: sandglass.start,
  };
}
