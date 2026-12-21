// Floating button + side panel, inside a shadow root so claude.ai's CSS and ours never mix.
import { classify } from '../core/classify';
import type { InboxData } from '../core/types';
import { projectUrl, threadUrl } from '../core/url';
import { groupThreads, relativeTime, STATE_LABEL, waitingCount, type Filter } from './format';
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

  const toggle = h('button', { class: 'toggle', title: 'Claude Inbox (Alt+Shift+I)', click: () => setOpen(!open) });
  const panel = h('aside', { class: 'panel' });
  root.append(toggle, panel);

  const search = h('input', { class: 'search', type: 'search', placeholder: 'Rechercher un fil ou un projet…' }) as HTMLInputElement;
  search.addEventListener('input', () => {
    query = search.value;
    renderList();
  });
  const tabs = h('nav', { class: 'tabs' });
  const list = h('div', { class: 'list' });
  const status = h('span', { class: 'status' });
  panel.append(
    h('header', {}, h('strong', {}, 'Claude Inbox'), h('button', { class: 'icon', title: 'Fermer', click: () => setOpen(false) }, '×')),
    tabs,
    search,
    list,
    h(
      'footer',
      {},
      status,
      h('button', { class: 'link', click: copyDiagnostic, title: 'Copie les noms de champs vus (jamais les valeurs)' }, 'Diagnostic'),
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
      ...FILTERS.map(([f, label]) =>
        h('button', { class: f === filter ? 'tab active' : 'tab', click: () => ((filter = f), render(data)) }, label),
      ),
    );
  }

  function renderList() {
    if (!data) return;
    const groups = groupThreads(data, filter, query);
    if (!groups.length) {
      list.replaceChildren(
        h(
          'p',
          { class: 'empty' },
          filter === 'waiting'
            ? 'Aucun fil en attente parmi ceux déjà vus. Ouvre la liste de tes projets pour la mettre à jour.'
            : 'Rien à afficher pour le moment.',
        ),
      );
      return;
    }
    list.replaceChildren(
      ...groups.map((g) =>
        h(
          'section',
          {},
          g.project
            ? h('a', { class: 'project', href: g.project.url ?? projectUrl(g.project.id) }, g.project.name ?? g.project.id)
            : h('span', { class: 'project' }, 'Hors projet'),
          ...g.threads.map((t) => {
            const state = classify(t);
            return h(
              'a',
              { class: `thread ${state}`, href: threadUrl(t) },
              h('span', { class: 'title' }, t.title ?? t.id),
              h('span', { class: 'meta' }, h('span', { class: `badge ${state}` }, STATE_LABEL[state]), relativeTime(t.updatedAt ?? t.seenAt)),
              state === 'waiting' && t.needsAction && h('span', { class: 'ask' }, t.needsAction),
            );
          }),
        ),
      ),
    );
  }

  function render(next: InboxData | undefined) {
    data = next;
    if (!data) return;
    const waiting = waitingCount(data);
    toggle.textContent = waiting ? `Inbox · ${waiting}` : 'Inbox';
    toggle.classList.toggle('alert', waiting > 0);
    status.textContent = `${Object.keys(data.threads).length} fils mémorisés`;
    renderTabs();
    renderList();
  }

  setOpen(open);
  return { render };
}
