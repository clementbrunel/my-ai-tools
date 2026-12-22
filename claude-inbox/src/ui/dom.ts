type Child = Node | string | false | undefined;

/** Builds an element: a function attribute is an event listener, falsy children are skipped. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | ((e: Event) => void)> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (typeof v === 'function') el.addEventListener(k, v);
    else el.setAttribute(k, v);
  }
  for (const c of children) if (c) el.append(c);
  return el;
}

/**
 * Replaces what an element shows, keeping the keyboard focus where it was: on the same control (`data-focus`)
 * if it is still there, else on the element itself. Without it, Escape would no longer reach the panel.
 */
export function refill(parent: HTMLElement, ...children: HTMLElement[]) {
  const focused = (parent.getRootNode() as Document | ShadowRoot).activeElement;
  const inside = focused instanceof HTMLElement && parent.contains(focused);
  parent.replaceChildren(...children);
  if (!inside) return;
  const same = [...parent.querySelectorAll<HTMLElement>('[data-focus]')].find((el) => el.dataset.focus === focused.dataset.focus);
  (same ?? parent).focus({ preventScroll: true });
}
