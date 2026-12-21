// Reads which project and thread a claude.ai URL points at.
const PROJECT_IN_PATH = /\/(chan_[A-Za-z0-9]+)/;
const THREAD_IN_PATH = /\/((?:session|cse)_[A-Za-z0-9]+)/;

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
  return {
    projectId: PROJECT_IN_PATH.exec(path)?.[1],
    threadId: THREAD_IN_PATH.exec(path)?.[1],
  };
}

export function projectUrl(projectId: string): string {
  return `https://claude.ai/code/project/${projectId}`;
}

/** Best-known link to a thread: where the user last opened it, else the plain session URL. */
export function threadUrl(t: { id: string; url?: string }): string {
  return t.url ?? `https://claude.ai/code/${t.id}`;
}

/** Strips the app suffix from document.title ("My thread - Claude" -> "My thread"). */
export function cleanTitle(title: string): string | undefined {
  const t = title.replace(/\s*[-|–—]\s*Claude(\s+Code)?\s*$/i, '').trim();
  return t && !/^claude(\s+code)?$/i.test(t) ? t : undefined;
}
