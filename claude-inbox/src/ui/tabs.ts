// The tabs of the panel, each with the number of new entries it holds.
import { FILTERS, newCount, type Filter } from '../core/list';
import type { InboxData } from '../core/types';
import { h } from './dom';

const TAB_LABEL: Record<Filter, string> = {
  waiting: 'En attente',
  active: 'Actifs',
  done: 'Terminés',
  archived: 'Archivés',
};

export function renderTabs(data: InboxData, current: Filter, select: (filter: Filter) => void): HTMLElement[] {
  return FILTERS.map((f) => {
    const count = f === 'archived' ? 0 : newCount(data, f);
    return h(
      'button',
      { class: f === current ? 'tab active' : 'tab', 'aria-pressed': String(f === current), 'data-focus': f, click: () => select(f) },
      TAB_LABEL[f],
      count > 0 && h('span', { class: 'count', title: `${count} nouveau${count > 1 ? 'x' : ''}` }, count > 99 ? '99+' : String(count)),
    );
  });
}
