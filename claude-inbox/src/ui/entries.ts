// The list of the panel: one card per entry, and what it says when there is none.
import { activityAt, classify, isNew } from '../core/classify';
import { hasNew, listEntries, type Entry, type View } from '../core/list';
import { isProjectChat, projectName, projectOf } from '../core/project';
import type { InboxData, Project, Thread } from '../core/types';
import { projectUrl, threadUrl } from '../core/url';
import { h } from './dom';
import { drawing } from './drawing';
import { NO_PROJECT_LABEL, projectTile, relativeTime, STATE_LABEL, threadTitle } from './format';
import type { PanelState } from './memory';

export interface ListContext {
  data: InboxData;
  state: PanelState;
  /** Shows the list again after a change of `state`. */
  redraw: () => void;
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

function renderProjectTag(project: Project | undefined, focusKey: string): HTMLElement {
  if (!project) return h('span', { class: 'project' }, NO_PROJECT_LABEL);
  return h('a', { class: 'project', 'data-focus': focusKey, href: projectUrl(project.id), title: 'Ouvrir le projet' }, projectName(project));
}

/** State and age of a thread, shown on its card and on each run of a scheduled task. */
function renderState(t: Thread): HTMLElement[] {
  const state = classify(t);
  const time = h('span', { class: 'time' }, relativeTime(activityAt(t)));
  return state === 'unseen' ? [time] : [h('span', { class: `badge ${state}` }, STATE_LABEL[state]), time];
}

function renderRun(t: Thread): HTMLElement {
  return h('a', { class: isNew(t) ? 'run new' : 'run', href: threadUrl(t), 'data-focus': `${t.id} run` }, ...renderState(t));
}

function emptyMessage({ filter, query, projectId }: View): string {
  if (query?.trim() || projectId) return 'Aucun fil ne correspond à ces filtres dans cet onglet.';
  if (filter === 'waiting') return 'Aucun fil en attente parmi ceux déjà vus. Ouvre la liste de tes projets pour la mettre à jour.';
  return 'Rien à afficher pour le moment.';
}

/**
 * Scheduled tasks under a heading, the other threads, then switched-off tasks folded under a heading of
 * their own (a search unfolds them).
 */
function renderEntries({ data, state, redraw }: ListContext, entries: Entry[]): HTMLElement[] {
  const { view } = state;
  const render = (entry: Entry) => renderEntry({ data, state, redraw }, entry);
  const disabled = entries.filter((e) => e.disabled);
  const pinned = entries.filter((e) => e.scheduled && !e.disabled);
  const others = entries.filter((e) => !e.scheduled);
  const nodes = others.map(render);
  if (pinned.length) {
    nodes.unshift(
      h('section', { class: 'pinned', 'aria-label': 'Tâches planifiées' }, h('div', { class: 'section' }, `Tâches planifiées (${pinned.length})`), ...pinned.map(render)),
    );
  }
  if ((view.filter === 'active' || view.filter === 'done') && pinned.length && !Object.keys(data.tasks).length) {
    nodes.push(h('p', { class: 'empty' }, 'Ouvre la page des tâches planifiées de claude.ai pour que les tâches désactivées soient rangées à part.'));
  }
  if (!disabled.length) return nodes;
  const unfolded = state.showDisabled || !!view.query?.trim();
  const toggleDisabled = () => {
    state.showDisabled = !unfolded;
    redraw();
  };
  nodes.push(h('button', { class: 'section', 'data-focus': 'disabled', 'aria-expanded': String(unfolded), click: toggleDisabled }, `${unfolded ? '▾' : '▸'} Tâches désactivées (${disabled.length})`));
  return unfolded ? [...nodes, ...disabled.map(render)] : nodes;
}

// The title link covers the whole card (see styles), so the project tag can be a link of its own.
function renderEntry({ data, state, redraw }: ListContext, entry: Entry): HTMLElement {
  const { key, runs, latest: t } = entry;
  const status = classify(t);
  const project = projectOf(data, t);
  const several = runs.length > 1;
  const unfolded = several && state.expanded.includes(key);
  const toggleRuns = () => {
    state.expanded = unfolded ? state.expanded.filter((k) => k !== key) : [...state.expanded, key];
    redraw();
  };
  return h(
    'article',
    { class: `thread ${status}${hasNew(entry) ? ' new' : ''}` },
    renderTile(project),
    h(
      'div',
      { class: 'body' },
      h('a', { class: 'title', 'data-focus': key, href: threadUrl(t) }, threadTitle(t, project)),
      h(
        'span',
        { class: 'meta' },
        // Its title already is the project's name.
        isProjectChat(t) ? h('span', { class: 'project' }, 'Fil principal') : renderProjectTag(project, `${key} project`),
        ...renderState(t),
        several &&
          h(
            'button',
            { class: 'runs-toggle', 'data-focus': `${key} runs`, 'aria-expanded': String(unfolded), title: 'Voir toutes les exécutions', click: toggleRuns },
            `×${runs.length}`,
          ),
      ),
      status === 'waiting' && t.needsAction && h('span', { class: 'ask' }, t.needsAction),
      unfolded && h('div', { class: 'runs' }, ...runs.map(renderRun)),
    ),
  );
}

/** Everything the current tab lists. */
export function renderList(context: ListContext): HTMLElement[] {
  const entries = listEntries(context.data, context.state.view);
  return entries.length ? renderEntries(context, entries) : [h('p', { class: 'empty' }, emptyMessage(context.state.view))];
}
