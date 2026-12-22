// Opening a link inside the web app, the way its own links do, instead of loading the whole page again.

/** What we use of claude.ai's router (TanStack Router, which publishes itself on `window`). */
export interface AppRouter {
  history?: { push?: (path: string) => void };
  /** Result: `[routes, params, found]`, or `{ foundRoute }` in earlier versions. */
  getMatchedRoutes?: (path: string) => unknown;
}

/** Whether the router has a page for this path; an answer we cannot read counts as yes. */
function knows(router: AppRouter, path: string): boolean {
  const match = router.getMatchedRoutes?.(path);
  if (Array.isArray(match)) return match[2] !== undefined;
  return !match || typeof match !== 'object' || !('foundRoute' in match) || match.foundRoute !== undefined;
}

/** A click the browser would follow in this tab (Ctrl/Cmd, Shift and Alt open elsewhere or download). */
export const isPlainClick = (e: Pick<MouseEvent, 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>): boolean =>
  e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;

/** Goes to `href` through the app's router; loads the page when no router can take it there. */
export function openInApp(href: string, router: AppRouter | undefined, page: Pick<Location, 'href' | 'origin' | 'assign'>) {
  const target = new URL(href, page.href);
  if (target.origin !== page.origin || target.href === page.href) return;
  try {
    if (router?.history?.push && knows(router, target.pathname)) return router.history.push(target.pathname + target.search + target.hash);
  } catch {
    // Not the router we know: load the page.
  }
  page.assign(target.href);
}
