// Pulls thread- and project-like objects out of any JSON the web app receives.
// The web app's internal API is undocumented, so this matches on shape, not on endpoint.
import type { Project, Task, Thread } from './types';
import { canonicalId, MESSAGE_ID } from './url';

export const THREAD_ID = /^(session|cse)_[A-Za-z0-9]+$/;
export const PROJECT_ID = /^chan_[A-Za-z0-9]+$/;
const TASK_ID = /^trig_[A-Za-z0-9]+$/;

// Counts objects only; matched threads are not walked into, so the budget goes to finding more threads.
const MAX_NODES = 100_000;
const MAX_DEPTH = 12;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined);

function firstStr(o: Obj, keys: string[]): string | undefined {
  for (const k of keys) {
    const v = str(o[k]);
    if (v) return v;
  }
  return undefined;
}

function toTime(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v < 1e12 ? v * 1000 : v;
  if (typeof v === 'string') {
    const t = Date.parse(v);
    return Number.isNaN(t) ? undefined : t;
  }
  return undefined;
}

/** The most recent of several raw dates. */
const latest = (...raw: unknown[]): number | undefined => Math.max(...raw.map((v) => toTime(v) ?? 0)) || undefined;

/** First project id in a small nested value. */
function nestedProjectId(v: unknown, depth = 0): string | undefined {
  if (typeof v === 'string') return PROJECT_ID.test(v) ? v : undefined;
  if (typeof v !== 'object' || v === null || depth > 3) return undefined;
  for (const child of Object.values(v)) {
    const found = nestedProjectId(child, depth + 1);
    if (found) return found;
  }
  return undefined;
}

function findProjectId(o: Obj): string | undefined {
  for (const k of ['project_id', 'projectId', 'channel_id', 'channelId', 'chan_id']) {
    const v = str(o[k]);
    if (v && PROJECT_ID.test(v)) return v;
  }
  const nested = nestedProjectId([o.project, o.channel, o.relations]);
  if (nested) return nested;
  // Last resort: any shallow string value that looks like a project id.
  for (const v of Object.values(o)) {
    if (typeof v === 'string' && PROJECT_ID.test(v)) return v;
  }
  return undefined;
}

/** Fields a fresh payload is authoritative for: present but empty in the source means "no longer set". */
export type ClearableField = 'needsAction' | 'status' | 'bucket' | 'resolved';

const STATUS_KEYS = ['session_status', 'status', 'state'];
const BUCKET_KEYS = ['status_bucket', 'statusBucket'];
// A project lists its threads with a `thread_id`, and leaves `resolved` out of the open ones.
const RESOLVED_KEYS = ['resolved', 'resolved_at', 'is_archived', 'archived_at'];
const RESOLVABLE_KEYS = [...RESOLVED_KEYS, 'thread_id'];

export type ExtractedThread = Omit<Thread, 'lastVisitedAt' | 'url'> & { clear?: ClearableField[] };

function toThread(o: Obj, id: string, now: number): ExtractedThread {
  const summary = isObj(o.post_turn_summary) ? o.post_turn_summary : undefined;
  const t: ExtractedThread = {
    id,
    title: firstStr(o, ['title', 'name', 'summary']),
    projectId: findProjectId(o),
    rootId: [str(o.thread_id), str(o.id)].find((v) => v && MESSAGE_ID.test(v)),
    status: firstStr(o, STATUS_KEYS),
    bucket: firstStr(o, BUCKET_KEYS),
    needsAction: summary ? str(summary.needs_action) : str(o.needs_action),
    resolved: RESOLVED_KEYS.some((k) => o[k]) || undefined,
    origin: str(o.origin) ?? (isObj(o.config) ? str(o.config.origin) : undefined),
    triggerId: str(o.trigger_id),
    unread: typeof o.unread === 'boolean' ? o.unread : undefined,
    updatedAt: latest(o.updated_at, o.updatedAt, o.last_activity_at, o.lastActivityAt, o.last_event_at, o.last_message_at),
    seenAt: now,
  };
  const clear: ClearableField[] = [];
  if (!t.needsAction && ('post_turn_summary' in o || 'needs_action' in o)) clear.push('needsAction');
  if (!t.status && STATUS_KEYS.some((k) => k in o)) clear.push('status');
  if (!t.bucket && BUCKET_KEYS.some((k) => k in o)) clear.push('bucket');
  if (!t.resolved && RESOLVABLE_KEYS.some((k) => k in o)) clear.push('resolved');
  if (clear.length) t.clear = clear;
  return t;
}

/** A session_id alone also sits on a thread's messages and events: only trust it on thread-like objects. */
function threadId(o: Obj): string | undefined {
  const id = firstStr(o, ['id', 'uuid']);
  // Inside a project, a thread can be listed under the id of its first message.
  if (id && !MESSAGE_ID.test(id)) return THREAD_ID.test(id) ? id : undefined;
  const sid = firstStr(o, ['session_id', 'sessionId']);
  const threadLike = firstStr(o, ['title', 'name', ...BUCKET_KEYS]) !== undefined;
  return sid && THREAD_ID.test(sid) && threadLike ? sid : undefined;
}

function toProject(o: Obj, id: string, now: number): Project {
  // '' records that the project has no icon or colour any more; undefined that this payload does not say.
  const look = (k: string) => (k in o ? (str(o[k]) ?? '') : undefined);
  const sessions = [o.channel_session_id, o.overview_session_id].flatMap((v) => (str(v) ? [canonicalId(v as string)] : []));
  return {
    id,
    name: firstStr(o, ['name', 'title', 'project_name']),
    icon: look('icon'),
    color: look('color'),
    sessions: sessions.length ? sessions : undefined,
    seenAt: now,
  };
}

/** The project's own chat as a thread, once something happened in the project. It stands for all its threads. */
function toChat(o: Obj, id: string, now: number): ExtractedThread | undefined {
  const updatedAt = latest(o.last_message_at, o.last_activity_at);
  if (!updatedAt) return undefined;
  const archived = str(o.archived_at) !== undefined;
  return {
    id,
    projectId: id,
    status: archived ? 'archived' : undefined,
    unread: typeof o.has_unread === 'boolean' ? o.has_unread : undefined,
    updatedAt,
    seenAt: now,
    ...(archived ? {} : { clear: ['status'] }),
  };
}

export interface Extracted {
  threads: ExtractedThread[];
  projects: Project[];
  tasks: Task[];
}

/** `pageProjectId`: the project the payload was requested for, when its URL names one. */
export function extract(json: unknown, now = Date.now(), pageProjectId?: string): Extracted {
  const out: Extracted = { threads: [], projects: [], tasks: [] };
  let nodes = 0;

  const walk = (v: unknown, depth: number, parentProjectId?: string) => {
    if (depth > MAX_DEPTH) return;
    if (Array.isArray(v)) {
      for (const item of v) if (typeof item === 'object' && item !== null) walk(item, depth + 1, parentProjectId);
      return;
    }
    if (!isObj(v) || ++nodes > MAX_NODES) return;

    const tid = threadId(v);
    if (tid) {
      const t = toThread(v, canonicalId(tid), now);
      if (!t.projectId && parentProjectId) t.projectId = parentProjectId;
      out.threads.push(t);
      // A thread's children are its messages and events, never other threads; only pick up its project's name.
      const p = isObj(v.project) ? v.project : undefined;
      const pid = p && firstStr(p, ['id', 'uuid']);
      if (p && pid && PROJECT_ID.test(pid)) out.projects.push(toProject(p, pid, now));
      return;
    }
    const id = firstStr(v, ['id', 'uuid']);
    if (id && TASK_ID.test(id) && typeof v.enabled === 'boolean') {
      out.tasks.push({ id, name: str(v.name), enabled: v.enabled, seenAt: now });
      return;
    }
    let projectId = parentProjectId;
    if (id && PROJECT_ID.test(id)) {
      out.projects.push(toProject(v, id, now));
      const chat = toChat(v, id, now);
      if (chat) out.threads.push(chat);
      projectId = id;
    } else {
      const pid = str(v.project_id);
      const pname = str(v.project_name);
      if (pid && PROJECT_ID.test(pid) && pname) out.projects.push({ id: pid, name: pname, seenAt: now });
    }
    for (const child of Object.values(v)) {
      if (typeof child === 'object' && child !== null) walk(child, depth + 1, projectId);
    }
  };

  walk(json, 0, pageProjectId);
  return out;
}

/**
 * Reads messages of a thread, which the web app loads or receives live to display it: the date of the
 * latest one (0 if unknown), or undefined when the payload is something else.
 */
export function transcriptAt(json: unknown): number | undefined {
  if (!isObj(json)) return undefined;
  const events = (Array.isArray(json.data) ? json.data : [json]).filter(isObj);
  const [first] = events;
  if (!first || !('event_id' in first && 'event_type' in first)) return undefined;
  return latest(...events.map((e) => e.created_at)) ?? 0;
}

/**
 * Replaces anything that looks like an identifier (prefixed ids, UUIDs, emails, long numbers or
 * opaque tokens) with a placeholder, so the diagnostic export never carries a value.
 */
export function maskId(part: string): string {
  if (/^(session|cse|chan|user|org|cmsg|trig)_/.test(part)) return part.replace(/_.*/, '_*');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(part)) return '<uuid>';
  if (part.includes('@')) return '<email>';
  // Field names and URL segments are plain words: anything else (`secret:Ab+/`) is data used as a key.
  if (/[^\w.$-]/.test(part)) return '<id>';
  if (/\d{4,}/.test(part) || part.length > 32) return '<id>';
  // Ids of any other kind (`env_01AbC…`): a long run mixing digits and capitals is no field name.
  if (/[A-Za-z0-9]{12,}/.test(part) && /\d/.test(part) && /[A-Z]/.test(part)) return '<id>';
  return part;
}

/** Key names of a JSON payload, for diagnostics. Values are never kept. */
export function shapeOf(json: unknown): string[] {
  const keys = new Set<string>();
  const visit = (v: unknown, prefix: string, depth: number): void => {
    if (depth > 3 || keys.size > 80) return;
    if (Array.isArray(v)) {
      if (v.length) visit(v[0], `${prefix}[]`, depth + 1);
      return;
    }
    if (!isObj(v)) return;
    for (const [k, child] of Object.entries(v)) {
      // Objects keyed by id or email would otherwise leak those values as "key names".
      const name = maskId(k);
      const path = prefix ? `${prefix}.${name}` : name;
      keys.add(path);
      visit(child, path, depth + 1);
    }
  };
  visit(json, '', 0);
  return [...keys];
}
