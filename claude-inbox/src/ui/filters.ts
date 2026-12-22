// The search box and the project filter, which narrow down every tab.
import type { View } from '../core/list';
import type { InboxData } from '../core/types';
import { h } from './dom';
import { projectOptions } from './format';

/** Writes the user's choices into `view`, then calls `changed`. */
export function createFilters(view: View, changed: () => void) {
  const search = h('input', {
    class: 'search',
    type: 'search',
    placeholder: 'Rechercher…',
    'aria-label': 'Rechercher un fil ou un projet',
    input: () => {
      view.query = search.value;
      changed();
    },
  });
  search.value = view.query ?? '';
  const projects = h('select', {
    class: 'projects',
    'aria-label': 'Filtrer par projet',
    change: () => {
      view.projectId = projects.value;
      changed();
    },
  });

  let optionsKey = '';
  return {
    element: h('div', { class: 'filters' }, search, projects),
    focus: () => search.focus(),
    /** Offers the known projects, and forgets a choice that is no longer among them. */
    render(data: InboxData) {
      const options = projectOptions(data);
      // Renders happen in the background: rebuilding unchanged options would disturb an open list.
      const key = JSON.stringify(options);
      if (key === optionsKey) return;
      optionsKey = key;
      projects.replaceChildren(...options.map((o) => h('option', { value: o.value }, o.label)));
      if (!options.some((o) => o.value === view.projectId)) view.projectId = '';
      projects.value = view.projectId ?? '';
    },
  };
}
