import { emptyInbox, type InboxData, type Project, type Thread } from '../src/core/types';

const byId = <T extends { id: string }>(items: Omit<T, 'seenAt'>[]): Record<string, T> =>
  Object.fromEntries(items.map((o) => [o.id, { seenAt: 0, ...o } as unknown as T]));

/** Stored data holding these threads and projects as they are. */
export function inbox(threads: Omit<Thread, 'seenAt'>[], projects: Omit<Project, 'seenAt'>[] = []): InboxData {
  return { ...emptyInbox(), threads: byId<Thread>(threads), projects: byId<Project>(projects) };
}
