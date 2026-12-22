import { describe, expect, it, vi } from 'vitest';
import { isPlainClick, openInApp } from '../src/core/navigate';

const pageAt = (href: string) => ({ href, origin: new URL(href).origin, assign: vi.fn() });
const THREAD = 'https://claude.ai/code/project/chan_01P?thread=cmsg_01T';

describe('openInApp', () => {
  it('asks the router of the app, without loading the page', () => {
    const page = pageAt('https://claude.ai/code');
    const push = vi.fn();
    openInApp(THREAD, { history: { push } }, page);
    expect(push).toHaveBeenCalledExactlyOnceWith('/code/project/chan_01P?thread=cmsg_01T');
    expect(page.assign).not.toHaveBeenCalled();
  });

  it('loads the page when the router is missing, unknown or failing', () => {
    const failing = { history: { push: () => { throw new Error('no'); } } };
    for (const router of [undefined, {}, failing]) {
      const page = pageAt('https://claude.ai/code');
      openInApp(THREAD, router, page);
      expect(page.assign).toHaveBeenCalledExactlyOnceWith(THREAD);
    }
  });

  it('stays put for the address already open and for other sites', () => {
    const page = pageAt(THREAD);
    const push = vi.fn();
    for (const href of [THREAD, 'https://example.com/code', 'javascript:alert(1)']) openInApp(href, { history: { push } }, page);
    expect(push).not.toHaveBeenCalled();
    expect(page.assign).not.toHaveBeenCalled();
  });
});

describe('isPlainClick', () => {
  const click = { button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false };

  it('leaves new tabs, new windows and downloads to the browser', () => {
    expect(isPlainClick(click)).toBe(true);
    expect(isPlainClick({ ...click, button: 1 })).toBe(false);
    for (const key of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey']) expect(isPlainClick({ ...click, [key]: true })).toBe(false);
  });
});
