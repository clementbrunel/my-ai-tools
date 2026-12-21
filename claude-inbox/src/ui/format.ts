// Pure helpers for the sidebar (kept apart from the DOM so they can be unit-tested).
import { NO_PROJECT } from '../core/list';
import { isEmoji, isProjectChat, projectName, projectOf } from '../core/project';
import type { InboxData, Project, Thread, ThreadState } from '../core/types';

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

/** Icon tile of a project: its emoji, else its initial, on a colour that stays the same for a given project. */
export function projectTile({ id, name, icon }: Project): { symbol: string; color: number } {
  let hash = 0;
  for (const c of id) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  const [initial = '?'] = name?.trim() ?? '';
  return { symbol: isEmoji(icon) ? icon : initial.toUpperCase(), color: hash % TILE_COLORS };
}
