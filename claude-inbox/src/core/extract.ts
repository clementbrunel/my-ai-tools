// Pulls thread- and project-like objects out of any JSON the web app receives.
// The web app's internal API is undocumented, so this matches on shape, not on endpoint.
import type { Project, Thread } from './types';

export const THREAD_ID = /^(session|cse)_[A-Za-z0-9]+$/;
export const PROJECT_ID = /^chan_[A-Za-z0-9]+$/;

const MAX_NODES = 20_000;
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

function findProjectId(o: Obj): string | undefined {
  for (const k of ['project_id', 'projectId', 'channel_id', 'channelId', 'chan_id']) {
    const v = str(o[k]);
    if (v && PROJECT_ID.test(v)) return v;
  }
  for (const k of ['project', 'channel']) {
    const nested = o[k];
    if (isObj(nested)) {
      const v = firstStr(nested, ['id', 'uuid', 'project_id']);
      if (v && PROJECT_ID.test(v)) return v;
    }
  }
  // Last resort: any shallow string value that looks like a project id.
  for (const v of Object.values(o)) {
    if (typeof v === 'string' && PROJECT_ID.test(v)) return v;
  }
  return undefined;
}

function toThread(o: Obj, id: string, now: number): Omit<Thread, 'lastVisitedAt' | 'url'> {
  const summary = isObj(o.post_turn_summary) ? o.post_turn_summary : undefined;
  return {
    id,
    title: firstStr(o, ['title', 'name', 'summary']),
    projectId: findProjectId(o),
    status: firstStr(o, ['session_status', 'status', 'state']),
    bucket: firstStr(o, ['status_bucket', 'statusBucket']),
    needsAction: summary ? str(summary.needs_action) : str(o.needs_action),
    unread: typeof o.unread === 'boolean' ? o.unread : undefined,
    updatedAt: toTime(o.updated_at ?? o.updatedAt ?? o.last_activity_at ?? o.lastActivityAt),
    seenAt: now,
  };
}

export interface Extracted {
  threads: Omit<Thread, 'lastVisitedAt' | 'url'>[];
  projects: Project[];
}

export function extract(json: unknown, now = Date.now()): Extracted {
  const out: Extracted = { threads: [], projects: [] };
  let nodes = 0;

  const walk = (v: unknown, depth: number, parentProjectId?: string) => {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) return;
    if (Array.isArray(v)) {
      for (const item of v) walk(item, depth + 1, parentProjectId);
      return;
    }
    if (!isObj(v)) return;

    const id = firstStr(v, ['id', 'uuid', 'session_id', 'sessionId']);
    let projectId = parentProjectId;
    if (id && THREAD_ID.test(id)) {
      const t = toThread(v, id, now);
      if (!t.projectId && parentProjectId) t.projectId = parentProjectId;
      out.threads.push(t);
    } else if (id && PROJECT_ID.test(id)) {
      out.projects.push({ id, name: firstStr(v, ['name', 'title', 'project_name']), seenAt: now });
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

  walk(json, 0);
  return out;
}

/** Top-level key names of a JSON payload, for diagnostics. Values are never kept. */
/**
 * Replaces anything that looks like an identifier (prefixed ids, UUIDs, emails, long numbers or
 * opaque tokens) with a placeholder, so the diagnostic export never carries a value.
 */
export function maskId(part: string): string {
  if (/^(session|cse|chan|user|org|cmsg)_/.test(part)) return part.replace(/_.*/, '_*');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(part)) return '<uuid>';
  if (part.includes('@')) return '<email>';
  if (/\d{4,}/.test(part) || part.length > 32) return '<id>';
  return part;
}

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
