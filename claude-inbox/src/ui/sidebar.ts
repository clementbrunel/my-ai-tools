// Floating button + side panel, inside a shadow root so claude.ai's CSS and ours never mix.
import { activityAt, classify, isNew } from '../core/classify';
import { FILTERS, hasNew, listEntries, newCount, waitingCount, type Entry, type Filter, type View } from '../core/list';
import { isPlainClick } from '../core/navigate';
import { isProjectChat, projectName, projectOf } from '../core/project';
import { DEFAULT_SETTINGS, matches, type Settings } from '../core/settings';
import { emptyInbox, type InboxData, type Project, type Thread } from '../core/types';
import { projectUrl, threadUrl } from '../core/url';
import { h } from './dom';
import { drawing } from './drawing';
import { NO_PROJECT_LABEL, projectOptions, projectTile, relativeTime, shortcutLabel, STATE_LABEL, threadTitle } from './format';
import { readOpen, readPanel, saveOpen, savePanel } from './memory';
import { createSandglass } from './sandglass';
import { createSettings } from './settings';
import { CSS } from './styles';

const TAB_LABEL: Record<Filter, string> = {
  waiting: 'En attente',
  active: 'Actifs',
  done: 'Terminés',
  archived: 'Archivés',
};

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

function renderTile(project: Project | undefined): HTMLElement {
  if (!project) return h('span', { class: 'tile', 'aria-hidden': 'true' }, '–');
  const { path, initial, background, color } = projectTile(project);
  const tile = h('span', { class: color === undefined ? 'tile' : `tile c${color}`, 'aria-hidden': 'true' }, path ? drawing(path, '0 0 24 24') : initial);
  if (background) {
    tile.classList.add('own');
    tile.style.backgroundColor = background;
  }
  return tile;
}

function renderProjectTag(project: Project | undefined): HTMLElement {
  if (!project) return h('span', { class: 'project' }, NO_PROJECT_LABEL);
  return h('a', { class: 'project', href: projectUrl(project.id), title: 'Ouvrir le projet' }, projectName(project));
}

/** State and age of a thread, shown on its card and on each run of a scheduled task. */
function renderState(t: Thread): HTMLElement[] {
  const state = classify(t);
  const time = h('span', { class: 'time' }, relativeTime(activityAt(t)));
  return state === 'unseen' ? [time] : [h('span', { class: `badge ${state}` }, STATE_LABEL[state]), time];
}

function renderRun(t: Thread): HTMLElement {
  return h('a', { class: isNew(t) ? 'run new' : 'run', href: threadUrl(t) }, ...renderState(t));
}

function emptyMessage({ filter, query, projectId }: View): string {
  if (query?.trim() || projectId) return 'Aucun fil ne correspond à ces filtres dans cet onglet.';
  if (filter === 'waiting') return 'Aucun fil en attente parmi ceux déjà vus. Ouvre la liste de tes projets pour la mettre à jour.';
  return 'Rien à afficher pour le moment.';
}

/** `defaultOpen`: whether the panel starts open when no choice has been remembered yet. */
export function mountSidebar(actions: SidebarActions, { defaultOpen = false } = {}) {
  const host = h('div', { id: 'claude-inbox-root' });
  const root = host.attachShadow({ mode: 'open' });
  root.append(h('style', {}, CSS));
  document.documentElement.append(host);

  let data = emptyInbox();
  let open = readOpen(defaultOpen);
  const saved = readPanel();
  const view = saved.view;
  const expanded = new Set(saved.expanded);
  let showDisabled = saved.showDisabled;

  const toggle = h('button', { class: 'toggle', click: () => setOpen(!open) });
  const panel = h('aside', { class: 'panel' });
  root.append(toggle, panel);

  const search = h('input', {
    class: 'search',
    type: 'search',
    placeholder: 'Rechercher…',
    'aria-label': 'Rechercher un fil ou un projet',
    input: () => {
      view.query = search.value;
      renderList();
    },
  });
  search.value = view.query ?? '';
  const projectSelect = h('select', {
    class: 'projects',
    'aria-label': 'Filtrer par projet',
    change: () => {
      view.projectId = projectSelect.value;
      renderList();
    },
  });
  const sandglass = createSandglass(actions.refresh);
  const settingsPanel = createSettings(actions.saveSettings);
  const settingsButton = h(
    'button',
    { class: 'icon', title: 'Réglages', 'aria-label': 'Réglages', 'aria-expanded': 'false', 'aria-controls': 'settings', click: toggleSettings },
    drawing(SETTINGS_ICON, '0 0 24 24'),
  );
  const tabs = h('nav', { class: 'tabs' });
  let scroll = saved.scroll;
  const list = h('div', { class: 'list', scroll: () => (scroll = list.scrollTop) });
  const status = h('span', { class: 'status' });
  panel.append(
    h('header', {}, h('strong', {}, 'Claude Inbox'), sandglass.element, settingsButton, h('button', { class: 'icon', title: 'Fermer', click: () => setOpen(false) }, '×')),
    settingsPanel.element,
    tabs,
    h('div', { class: 'filters' }, search, projectSelect),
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
    if (open) list.scrollTop = scroll;
    if (open) search.focus();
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
    await navigator.clipboard.writeText(actions.diagnostic());
    status.textContent = 'Diagnostic copié';
    window.setTimeout(() => render(data), 2000);
  }

  window.addEventListener('pagehide', () => savePanel({ view, expanded: [...expanded], showDisabled, scroll }));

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

  function renderTabs() {
    tabs.replaceChildren(
      ...FILTERS.map((f) => {
        const count = f === 'archived' ? 0 : newCount(data, f);
        return h(
          'button',
          { class: f === view.filter ? 'tab active' : 'tab', click: () => ((view.filter = f), render(data)) },
          TAB_LABEL[f],
          count > 0 && h('span', { class: 'count', title: `${count} nouveau${count > 1 ? 'x' : ''}` }, count > 99 ? '99+' : String(count)),
        );
      }),
    );
  }

  let optionsKey = '';
  function renderProjects() {
    const options = projectOptions(data);
    // Renders happen in the background: rebuilding unchanged options would disturb an open list.
    const key = JSON.stringify(options);
    if (key === optionsKey) return;
    optionsKey = key;
    projectSelect.replaceChildren(...options.map((o) => h('option', { value: o.value }, o.label)));
    if (!options.some((o) => o.value === view.projectId)) view.projectId = '';
    projectSelect.value = view.projectId ?? '';
  }

  function renderList() {
    const entries = listEntries(data, view);
    if (!entries.length) list.replaceChildren(h('p', { class: 'empty' }, emptyMessage(view)));
    else list.replaceChildren(...renderEntries(entries));
  }

  /**
   * Scheduled tasks under a heading, the other threads, then switched-off tasks folded under a heading of
   * their own (a search unfolds them).
   */
  function renderEntries(entries: Entry[]): HTMLElement[] {
    const disabled = entries.filter((e) => e.disabled);
    const pinned = entries.filter((e) => e.scheduled && !e.disabled);
    const others = entries.filter((e) => !e.scheduled);
    const nodes = others.map(renderEntry);
    if (pinned.length) {
      nodes.unshift(
        h('section', { class: 'pinned', 'aria-label': 'Tâches planifiées' }, h('div', { class: 'section' }, `Tâches planifiées (${pinned.length})`), ...pinned.map(renderEntry)),
      );
    }
    if ((view.filter === 'active' || view.filter === 'done') && pinned.length && !Object.keys(data.tasks).length) {
      nodes.push(h('p', { class: 'empty' }, 'Ouvre la page des tâches planifiées de claude.ai pour que les tâches désactivées soient rangées à part.'));
    }
    if (!disabled.length) return nodes;
    const open = showDisabled || !!view.query?.trim();
    const toggleDisabled = () => {
      showDisabled = !open;
      renderList();
    };
    nodes.push(h('button', { class: 'section', 'aria-expanded': String(open), click: toggleDisabled }, `${open ? '▾' : '▸'} Tâches désactivées (${disabled.length})`));
    return open ? [...nodes, ...disabled.map(renderEntry)] : nodes;
  }

  // The title link covers the whole card (see styles), so the project tag can be a link of its own.
  function renderEntry(entry: Entry): HTMLElement {
    const { key, runs } = entry;
    const [t] = runs;
    const state = classify(t);
    const project = projectOf(data, t);
    const several = runs.length > 1;
    const open = several && expanded.has(key);
    return h(
      'article',
      { class: `thread ${state}${hasNew(entry) ? ' new' : ''}` },
      renderTile(project),
      h(
        'div',
        { class: 'body' },
        h('a', { class: 'title', href: threadUrl(t) }, threadTitle(t, project)),
        h(
          'span',
          { class: 'meta' },
          // Its title already is the project's name.
          isProjectChat(t) ? h('span', { class: 'project' }, 'Fil principal') : renderProjectTag(project),
          ...renderState(t),
          several &&
            h(
              'button',
              { class: 'runs-toggle', 'aria-expanded': String(open), title: 'Voir toutes les exécutions', click: () => toggleRuns(key) },
              `×${runs.length}`,
            ),
        ),
        state === 'waiting' && t.needsAction && h('span', { class: 'ask' }, t.needsAction),
        open && h('div', { class: 'runs' }, ...runs.map(renderRun)),
      ),
    );
  }

  function toggleRuns(key: string) {
    if (!expanded.delete(key)) expanded.add(key);
    renderList();
  }

  function render(next: InboxData) {
    data = next;
    const waiting = waitingCount(data);
    toggle.textContent = waiting ? `Inbox · ${waiting}` : 'Inbox';
    toggle.classList.toggle('alert', waiting > 0);
    status.textContent = `${Object.keys(data.threads).length} fils mémorisés`;
    renderTabs();
    renderProjects();
    renderList();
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
  let restored = false;
  return {
    render(next: InboxData) {
      render(next);
      // The list has its height back only once it is filled.
      if (!restored) list.scrollTop = saved.scroll;
      restored = true;
    },
    configure,
    retire,
    isOpen: () => open,
    countDown: sandglass.start,
  };
}
