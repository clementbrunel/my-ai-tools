// Follow mode decisions of the viewport, kept pure so they can be tested without a DOM.
// Invariant: while the Follow button is on, the view shows the end of the file. A text selection
// holds the view instead, so it switches follow off (the button then tells the truth) rather than
// leaving follow on with the view silently frozen.
import { isCollapsed, type TextSelection } from "./selection";

export interface PinContext {
  /** Follow mode is on. */
  follow: boolean;
  /** Follow was just switched on (button, End / Ctrl+End, scroll back to the bottom). */
  justEnabled: boolean;
  /** The user scrolled away from the bottom and React has not caught up yet. */
  userUnpinned: boolean;
  /** A mouse selection is being made (the rows under the pointer must not move). */
  dragging: boolean;
}

/** Whether the view must be put at the end after its content or size changed. */
export function shouldPinToEnd({ follow, justEnabled, userUnpinned, dragging }: PinContext): boolean {
  if (!follow) return false;
  // an explicit request always wins, whatever text is selected
  if (justEnabled) return true;
  return !userUnpinned && !dragging;
}

/** A selection that holds the view: making one while following switches follow off. */
export function selectionStopsFollow(selection: TextSelection | undefined, follow: boolean): boolean {
  return follow && !isCollapsed(selection);
}
