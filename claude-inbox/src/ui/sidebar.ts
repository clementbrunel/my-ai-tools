// Floating button + side panel, inside a shadow root so claude.ai's CSS and ours never mix.
import { classify, isNew } from '../core/classify';
import type { InboxData, Thread } from '../core/types';
import { projectUrl, threadUrl } from '../core/url';
import { groupRuns, listThreads, newCount, projectOptions, projectTile, relativeTime, STATE_LABEL, waitingCount, type Entry, type Filter } from './format';
import { CSS } from './styles';

type Child = Node | string | false | undefined;
function h(tag: string, attrs: Record<string, string | ((e: Event) => void)> = {}, ...children: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k, v);
    else el.setAttribute(k, v);
  }
  for (const c of children) if (c) el.append(c);
  return el;
}

const FILTERS: [Filter, string][] = [
  ['waiting', 'En attente'],
  ['active', 'Actifs'],
  ['scheduled', 'Tâches planifiées'],
  ['archived', 'Archivés'],
];

export interface SidebarActions {
  reset: () => void;
  diagnostic: () => string;
}

const OPEN_KEY = 'claude-inbox:open';

// localStorage can throw (sandboxed frame, storage disabled): the panel must still work.
function readOpen(fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(OPEN_KEY);
    return v === null ? fallback : v === '1';
  } catch {
    return fallback;
  }
}

function saveOpen(value: boolean) {
  try {
    localStorage.setItem(OPEN_KEY, value ? '1' : '0');
  } catch {
    // Not remembered across reloads; nothing else depends on it.
  }
}

/** `defaultOpen`: whether the panel starts open when no choice has been remembered yet. */
export function mountSidebar(actions: SidebarActions, { defaultOpen = false } = {}) {
  const host = h('div', { id: 'claude-inbox-root' });
  const root = host.attachShadow({ mode: 'open' });
  root.append(h('style', {}, CSS));
  document.documentElement.append(host);

  let data: InboxData | undefined;
  let open = readOpen(defaultOpen);
  let filter: Filter = 'waiting';
  let query = '';
  let projectId = '';
  const expanded = new Set<string>();

  const toggle = h('button', { class: 'toggle', title: 'Claude Inbox (Alt+Shift+I)', click: () => setOpen(!open) });
  const panel = h('aside', { class: 'panel' });
  root.append(toggle, panel);

  const search = h('input', { class: 'search', type: 'search', placeholder: 'Rechercher…', 'aria-label': 'Rechercher un fil ou un projet' }) as HTMLInputElement;
  search.addEventListener('input', () => {
    query = search.value;
    renderList();
  });
  const projectSelect = h('select', { class: 'projects', 'aria-label': 'Filtrer par projet' }) as HTMLSelectElement;
  projectSelect.addEventListener('change', () => {
    projectId = projectSelect.value;
    renderList();
  });
  const tabs = h('nav', { class: 'tabs' });
  const list = h('div', { class: 'list' });
  const status = h('span', { class: 'status' });
  panel.append(
    h('header', {}, h('strong', {}, 'Claude Inbox'), h('button', { class: 'icon', title: 'Fermer', click: () => setOpen(false) }, '×')),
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
    if (open) search.focus();
  }

  async function copyDiagnostic() {
    await navigator.clipboard.writeText(actions.diagnostic());
    status.textContent = 'Diagnostic copié';
    window.setTimeout(() => render(data), 2000);
  }

  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyI') {
      e.preventDefault();
      setOpen(!open);
    } else if (e.key === 'Escape' && open && e.composedPath().includes(host)) {
      setOpen(false);
    }
  });

  function renderTabs() {
    tabs.replaceChildren(
      ...FILTERS.map(([f, label]) => {
        const count = data && f !== 'archived' ? newCount(data, f) : 0;
        return h(
          'button',
          { class: f === filter ? 'tab active' : 'tab', click: () => ((filter = f), render(data)) },
          label,
          count > 0 && h('span', { class: 'count', title: `${count} nouveau${count > 1 ? 'x' : ''}` }, count > 99 ? '99+' : String(count)),
        );
      }),
    );
  }

  let optionsKey = '';
  function renderProjects() {
    if (!data) return;
    const options = projectOptions(data);
    // Renders happen in the background: rebuilding unchanged options would disturb an open list.
    const key = JSON.stringify(options);
    if (key === optionsKey) return;
    optionsKey = key;
    projectSelect.replaceChildren(...options.map((o) => h('option', { value: o.value }, o.label)));
    if (!options.some((o) => o.value === projectId)) projectId = '';
    projectSelect.value = projectId;
  }

  function renderList() {
    if (!data) return;
    const threads = listThreads(data, filter, query, projectId);
    if (!threads.length) {
      list.replaceChildren(
        h(
          'p',
          { class: 'empty' },
          query.trim() || projectId
            ? 'Aucun fil ne correspond à ces filtres dans cet onglet.'
            : filter === 'waiting'
            ? 'Aucun fil en attente parmi ceux déjà vus. Ouvre la liste de tes projets pour la mettre à jour.'
            : 'Rien à afficher pour le moment.',
        ),
      );
      return;
    }
    list.replaceChildren(...groupRuns(threads, filter).map(renderEntry));
  }

  // The title link covers the whole card (see styles), so the project tag can be a link of its own.
  function renderEntry({ key, runs }: Entry): HTMLElement {
    const [t] = runs;
    const state = classify(t);
    const project = t.projectId ? (data?.projects[t.projectId] ?? { id: t.projectId, seenAt: 0 }) : undefined;
    const tile = project && projectTile(project);
    const icon = h('span', { class: tile ? `tile c${tile.color}` : 'tile', 'aria-hidden': 'true' }, tile ? tile.symbol : '–');
    // The project's own colour wins; the browser ignores a value that is not a colour.
    if (project?.color) icon.style.backgroundColor = project.color;
    return h(
      'article',
      { class: `thread ${state}${runs.some(isNew) ? ' new' : ''}` },
      icon,
      h(
        'div',
        { class: 'body' },
        h('a', { class: 'title', href: threadUrl(t) }, t.title ?? t.id),
        h(
          'span',
          { class: 'meta' },
          project
            ? h('a', { class: 'project', href: project.url ?? projectUrl(project.id), title: 'Ouvrir le projet' }, project.name ?? project.id)
            : h('span', { class: 'project' }, 'Hors projet'),
          h('span', { class: `badge ${state}` }, STATE_LABEL[state]),
          h('span', { class: 'time' }, relativeTime(t.updatedAt ?? t.seenAt)),
          runs.length > 1 &&
            h(
              'button',
              { class: 'runs-toggle', 'aria-expanded': String(expanded.has(key)), title: 'Voir toutes les exécutions', click: () => toggleRuns(key) },
              `×${runs.length}`,
            ),
        ),
        state === 'waiting' && t.needsAction && h('span', { class: 'ask' }, t.needsAction),
        runs.length > 1 && expanded.has(key) && h('div', { class: 'runs' }, ...runs.map(renderRun)),
      ),
    );
  }

  function renderRun(t: Thread): HTMLElement {
    const state = classify(t);
    return h(
      'a',
      { class: isNew(t) ? 'run new' : 'run', href: threadUrl(t) },
      h('span', { class: `badge ${state}` }, STATE_LABEL[state]),
      relativeTime(t.updatedAt ?? t.seenAt),
    );
  }

  function toggleRuns(key: string) {
    if (!expanded.delete(key)) expanded.add(key);
    renderList();
  }

  function render(next: InboxData | undefined) {
    data = next;
    if (!data) return;
    const waiting = waitingCount(data);
    toggle.textContent = waiting ? `Inbox · ${waiting}` : 'Inbox';
    toggle.classList.toggle('alert', waiting > 0);
    status.textContent = `${Object.keys(data.threads).length} fils mémorisés`;
    renderTabs();
    renderProjects();
    renderList();
  }

  setOpen(open);
  return { render };
}
