// When to ask again for the project list, which claude.ai itself only loads with the page.

/** The web app's own request for the project list. */
export const PROJECT_LIST = '/v1/code/channels';
export const REFRESH_MS = 60_000;
/** Requests left without an answer before giving up, until the web app loads the list again or a link is followed. */
const MAX_UNANSWERED = 3;

export function createRefresh() {
  let dueAt: number | undefined;
  let unanswered = 0;
  return {
    /** The list just came in, whoever asked for it. */
    received(now = Date.now()) {
      dueAt = now + REFRESH_MS;
      unanswered = 0;
    },
    /** The user is moving around the app: worth asking again, even after giving up. */
    resume() {
      unanswered = 0;
    },
    /** Time left before the next request, undefined while the list never came in. */
    remaining: (now = Date.now()): number | undefined => dueAt && Math.max(dueAt - now, 0),
    /** Whether to ask now; `watching`: the user has the panel in front of them. */
    isDue(watching: boolean, now = Date.now()): boolean {
      if (dueAt === undefined || !watching || now < dueAt || unanswered >= MAX_UNANSWERED) return false;
      dueAt = now + REFRESH_MS;
      unanswered++;
      return true;
    },
  };
}
