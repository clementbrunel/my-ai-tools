/** Status of a thread as shown in the inbox. */
export type ThreadState = 'waiting' | 'working' | 'unseen' | 'done' | 'archived';

export interface Thread {
  id: string;
  title?: string;
  projectId?: string;
  /** The thread's first message (`cmsg_…`), by which its project's address names it. */
  rootId?: string;
  /** Raw status fields as seen in the web app's JSON (any naming). */
  status?: string;
  bucket?: string;
  needsAction?: string;
  /** Marked as resolved in its project, or archived, by a field of its own rather than by its status. */
  resolved?: boolean;
  /** What started the thread, as reported by the web app (e.g. `web_claude_ai`, `scheduled_trigger`). */
  origin?: string;
  /** Scheduled task this thread is a run of. */
  triggerId?: string;
  unread?: boolean;
  /** Epoch ms of the last activity reported by the web app. */
  updatedAt?: number;
  /** Epoch ms of the last message seen in the thread itself, which can be ahead of `updatedAt`. */
  messageAt?: number;
  /** Epoch ms of the last time the user opened this thread in a tab. Also set when a thread is
   *  discovered with nothing new to show; undefined until opened otherwise. */
  lastVisitedAt?: number;
  /** Exact URL the user opened the thread at, preferred over a guessed one. */
  url?: string;
  /** Epoch ms when the extension last learned something about this thread. */
  seenAt: number;
}

export interface Project {
  id: string;
  name?: string;
  /** Icon and colour picked in claude.ai, by name, as sent ('' = none). */
  icon?: string;
  color?: string;
  /** Sessions behind the project's own chat, which is listed as one thread under the project's id. */
  sessions?: string[];
  seenAt: number;
}

/** A scheduled task, as listed on claude.ai's own page for them. */
export interface Task {
  id: string;
  name?: string;
  enabled: boolean;
  seenAt: number;
}

export interface InboxData {
  threads: Record<string, Thread>;
  projects: Record<string, Project>;
  tasks: Record<string, Task>;
  /** Key names (never values) of recent JSON responses, for the diagnostic export. */
  shapes: { url: string; keys: string[]; at: number }[];
}

export const emptyInbox = (): InboxData => ({ threads: {}, projects: {}, tasks: {}, shapes: [] });
