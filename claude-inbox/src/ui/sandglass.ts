// A little Claude that empties like a sandglass until the next refresh of the projects.
import { drawing } from './drawing';

// Body, arms and legs, then the eyes as holes.
const CLAUDE = 'M3 1h10v3h2v2h-2v3h-1v2h-1v-2h-1v2h-1v-2H7v2H6v-2H5v2H4v-2H3V6H1V4h2z M5 3v2h1V3z M10 3v2h1V3z';
const VIEW = '0 0 16 12';

/** Hidden until the first `start`, which fills it up again each time. */
export function createSandglass() {
  const element = document.createElement('span');
  element.className = 'sandglass';
  element.title = 'Projets actualisés chaque minute tant que ce panneau est ouvert';
  element.hidden = true;
  const sand = drawing(CLAUDE, VIEW);
  element.append(drawing(CLAUDE, VIEW), sand);
  let running: Animation | undefined;

  return {
    element,
    start(duration: number) {
      element.hidden = false;
      running?.cancel();
      running = sand.animate(
        { clipPath: ['inset(0)', 'inset(100% 0 0 0)'] },
        // In steps: a minute-long smooth animation would repaint all along for nothing.
        { duration, easing: 'steps(30)', fill: 'forwards' },
      );
    },
  };
}
