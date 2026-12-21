// Projects as the panel and the diagnostic export need them.
import type { InboxData, Project, Thread } from './types';

/** One emoji, joined sequences and flags included. */
const EMOJI = /^(?:\p{RI}{2}|\p{Extended_Pictographic}[\p{Emoji_Modifier}\uFE0F]*(?:\u200D\p{Extended_Pictographic}[\p{Emoji_Modifier}\uFE0F]*)*)$/u;
export const isEmoji = (v?: string): v is string => v !== undefined && EMOJI.test(v);

/** The project of a thread, reduced to its id while the web app has not shown the project itself. */
export function projectOf(data: InboxData, t: Thread): Project | undefined {
  return t.projectId ? (data.projects[t.projectId] ?? { id: t.projectId, seenAt: 0 }) : undefined;
}

export const projectName = (p: Project): string => p.name ?? p.id;

/** Whether a thread is the main chat of its project, which is stored under the project's id. */
export const isProjectChat = (t: Thread): boolean => t.id === t.projectId;

/** Distinct project icons and colours, without their projects, for the diagnostic export. */
export function projectLooks(data: InboxData): { icon?: string; color?: string }[] {
  // Only short tokens (`rocket`, `#aabbcc`) or an emoji: never free text or a URL.
  const safe = (v?: string) => (!v ? undefined : /^[#\w-]{1,32}$/.test(v) || isEmoji(v) ? v : '<other>');
  const looks = Object.values(data.projects).map((p) => ({ icon: safe(p.icon), color: safe(p.color) }));
  return [...new Map(looks.map((l) => [`${l.icon} ${l.color}`, l])).values()];
}
