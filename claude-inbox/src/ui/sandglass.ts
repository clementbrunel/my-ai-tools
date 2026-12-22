// A little Claude that empties like a sandglass until the next refresh of the projects. A click refreshes now.
import { drawing } from './drawing';
import { refreshLabel } from './format';

// Body, arms and legs, then the eyes as holes.
const CLAUDE = 'M3 1h10v3h2v2h-2v3h-1v2h-1v-2h-1v2h-1v-2H7v2H6v-2H5v2H4v-2H3V6H1V4h2z M5 3v2h1V3z M10 3v2h1V3z';
const VIEW = '0 0 16 12';
/** Between two clicks taken into account, so that a double click asks once. */
const REST_MS = 2000;

/** Hidden until the first `start`, which fills it up again each time. */
export function createSandglass(refresh: () => void) {
  const element = document.createElement('button');
  element.className = 'sandglass';
  element.setAttribute('aria-label', 'Actualiser les projets');
  element.hidden = true;
  const sand = drawing(CLAUDE, VIEW);
  element.append(drawing(CLAUDE, VIEW), sand);
  let running: Animation | undefined;
  element.addEventListener('click', () => {
    element.disabled = true;
    window.setTimeout(() => (element.disabled = false), REST_MS);
    refresh();
  });

  return {
    element,
    /** Tells the time between two refreshes, 0 when only a click refreshes. */
    describe(refreshMs: number) {
      const otherwise = refreshMs ? ` (sinon ${refreshLabel(refreshMs).toLowerCase()}, tant que ce panneau est ouvert)` : '';
      element.title = `Actualiser les projets maintenant${otherwise}`;
    },
    /** An infinite duration leaves it full. */
    start(duration: number) {
      element.hidden = false;
      running?.cancel();
      running = undefined;
      if (duration === Infinity) return;
      running = sand.animate(
        { clipPath: ['inset(0)', 'inset(100% 0 0 0)'] },
        // In steps: a smooth animation would repaint all the time for nothing.
        { duration, easing: 'steps(30)', fill: 'forwards' },
      );
    },
  };
}
