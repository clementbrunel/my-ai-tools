// Reads which project and thread a claude.ai URL points at.
const PROJECT_IN_PATH = /\/(chan_[A-Za-z0-9]+)/;
export const MESSAGE_ID = /^cmsg_[A-Za-z0-9]+$/;
const THREAD_IN_PATH = /\/((?:session|cse)_[A-Za-z0-9]+)/;

/** claude.ai names one session `session_X` or `cse_X` depending on the endpoint: keep a single spelling. */
export const canonicalId = (id: string): string => id.replace(/^cse_/, 'session_');

export interface Location {
  projectId?: string;
  threadId?: string;
}

export function parseUrl(href: string): Location {
  let path: string;
  try {
    const u = new URL(href);
    if (u.hostname !== 'claude.ai') return {};
    path = u.pathname;
  } catch {
    return {};
  }
  const threadId = THREAD_IN_PATH.exec(path)?.[1];
  return { projectId: PROJECT_IN_PATH.exec(path)?.[1], threadId: threadId && canonicalId(threadId) };
}

export function projectUrl(projectId: string): string {
  return `https://claude.ai/code/project/${projectId}`;
}

/** The project whose own chat a page shows: a project address that names no thread. */
export function chatOf(href: string): string | undefined {
  const { projectId, threadId } = parseUrl(href);
  return projectId && !threadId && !new URL(href).searchParams.has('thread') ? projectId : undefined;
}

/** The thread open beside its project's chat, as the project's address names it. */
export function rootOf(href: string): string | undefined {
  const root = parseUrl(href).projectId && new URL(href).searchParams.get('thread');
  return root && MESSAGE_ID.test(root) ? root : undefined;
}

/** Best-known link to a thread: beside its project's chat, else where the user last opened it, else its plain URL. */
export function threadUrl(t: { id: string; projectId?: string; rootId?: string; url?: string }): string {
  if (t.id === t.projectId) return projectUrl(t.id);
  if (t.projectId && t.rootId) return `${projectUrl(t.projectId)}?thread=${t.rootId}`;
  return t.url ?? `https://claude.ai/code/${t.id}`;
}

/** Strips the app suffix from document.title ("My thread - Claude" -> "My thread"). */
export function cleanTitle(title: string): string | undefined {
  const t = title.replace(/\s*[-|–—]\s*Claude(\s+Code)?\s*$/i, '').trim();
  return t && !/^claude(\s+code)?$/i.test(t) ? t : undefined;
}
