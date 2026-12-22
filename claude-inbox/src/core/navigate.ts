// Opening a link inside the web app, the way its own links do, instead of loading the whole page again.

/** What we use of claude.ai's router (TanStack Router, which publishes itself on `window`). */
export interface AppRouter {
  history?: { push?: (path: string) => void };
}

/** A click the browser would follow in this tab (Ctrl/Cmd, Shift and Alt open elsewhere or download). */
export const isPlainClick = (e: Pick<MouseEvent, 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>): boolean =>
  e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;

/** Goes to `href` through the app's router; loads the page when there is no router to ask. */
export function openInApp(href: string, router: AppRouter | undefined, page: Pick<Location, 'href' | 'origin' | 'assign'>) {
  const target = new URL(href, page.href);
  if (target.origin !== page.origin || target.href === page.href) return;
  try {
    if (router?.history?.push) return router.history.push(target.pathname + target.search + target.hash);
  } catch {
    // Not the router we know: load the page.
  }
  page.assign(target.href);
}
