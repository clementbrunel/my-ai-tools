// When to ask again for the project list, which claude.ai itself only loads with the page.
import { DEFAULT_SETTINGS } from './settings';

/** The web app's own request for the project list. */
export const PROJECT_LIST = '/v1/code/channels';
/** Requests left without an answer before giving up, until the web app loads the list again or a link is followed. */
const MAX_UNANSWERED = 3;

export function createRefresh() {
  let interval = DEFAULT_SETTINGS.refreshMs;
  /** When the list last came in, or was last asked for. */
  let lastAt: number | undefined;
  let unanswered = 0;
  return {
    /** Time between two requests, 0 for none; counts from the last one. */
    every(ms: number) {
      interval = ms || Infinity;
    },
    /** The list just came in, whoever asked for it. */
    received(now = Date.now()) {
      lastAt = now;
      unanswered = 0;
    },
    /** The user is moving around the app: worth asking again, even after giving up. */
    resume() {
      unanswered = 0;
    },
    /** Time left before the next request: undefined while the list never came in, infinite when none is planned. */
    remaining: (now = Date.now()): number | undefined => (lastAt === undefined ? undefined : Math.max(lastAt + interval - now, 0)),
    /** Whether to ask now; `watching`: the user has the panel in front of them. */
    isDue(watching: boolean, now = Date.now()): boolean {
      if (lastAt === undefined || !watching || now < lastAt + interval || unanswered >= MAX_UNANSWERED) return false;
      lastAt = now;
      unanswered++;
      return true;
    },
  };
}
