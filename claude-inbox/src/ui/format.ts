// Pure helpers for the sidebar (kept apart from the DOM so they can be unit-tested).
import { NO_PROJECT } from '../core/list';
import { isProjectChat, projectName, projectOf } from '../core/project';
import type { Shortcut } from '../core/settings';
import type { InboxData, Project, Thread, ThreadState } from '../core/types';
import { COLORS, DEFAULT_ICON, ICONS } from './icons';

export function relativeTime(at: number | undefined, now = Date.now()): string {
  if (!at) return '';
  const min = Math.round((now - at) / 60_000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'hier' : `il y a ${d} j`;
}

export function refreshLabel(ms: number): string {
  if (!ms) return 'Seulement au clic';
  if (ms < 60_000) return `Toutes les ${ms / 1000} secondes`;
  return ms === 60_000 ? 'Chaque minute' : `Toutes les ${ms / 60_000} minutes`;
}

export const shortcutLabel = ({ ctrl, alt, shift, meta, key }: Shortcut): string =>
  [ctrl && 'Ctrl', alt && 'Alt', shift && 'Maj', meta && 'Cmd', key].filter(Boolean).join('+');

/** No label for `unseen`: the blue dot already says it. */
export const STATE_LABEL: Record<Exclude<ThreadState, 'unseen'>, string> = {
  waiting: 'Attend ta réponse',
  working: 'En cours',
  done: 'Terminé',
  archived: 'Archivé',
};

/** The main chat of a project goes by the name of the project. */
export const threadTitle = (t: Thread, project?: Project): string =>
  project && isProjectChat(t) ? projectName(project) : (t.title ?? t.id);

export const NO_PROJECT_LABEL = 'Hors projet';

/** Choices of the project filter: projects with at least one known thread, by name, then « Hors projet ». */
export function projectOptions(data: InboxData): { value: string; label: string }[] {
  const labels = new Map<string, string>();
  let outside = false;
  for (const t of Object.values(data.threads)) {
    const project = projectOf(data, t);
    if (project) labels.set(project.id, projectName(project));
    else outside = true;
  }
  const options = [...labels].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, 'fr'));
  if (outside) options.push({ value: NO_PROJECT, label: NO_PROJECT_LABEL });
  return [{ value: '', label: 'Tous les projets' }, ...options];
}

/** Number of `.c0`…`.cN` tile colours in styles.ts. */
export const TILE_COLORS = 8;

export interface Tile {
  /** Outline of the project's icon, or its initial when the icon is not known. */
  path?: string;
  initial: string;
  /** The project's colour. */
  background?: string;
  /** Stand-in colour while the project's own is unknown: always the same for a given project. */
  color?: number;
}

export function projectTile({ id, name, icon, color }: Project): Tile {
  const [initial = '?'] = name?.trim() ?? '';
  const tile: Tile = { path: icon === '' ? DEFAULT_ICON : ICONS[icon ?? ''], initial: initial.toUpperCase() };
  if (color === '') return tile;
  if (color && COLORS[color]) return { ...tile, background: COLORS[color] };
  let hash = 0;
  for (const c of id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return { ...tile, color: hash % TILE_COLORS };
}
