import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ORIGIN = 'https://claude.ai';
const LIST = `${ORIGIN}/v1/code/channels`;

/** The page the hook runs in: what it posts comes back as `message` events, as in a browser. */
class FakePage extends EventTarget {
  location = { href: `${ORIGIN}/code`, host: 'claude.ai', origin: ORIGIN, assign: vi.fn() };
  posted: Record<string, unknown>[] = [];
  WebSocket = FakeSocket;
  EventSource = FakeSocket;
  constructor(public fetch: typeof globalThis.fetch) {
    super();
  }
  postMessage(data: Record<string, unknown>) {
    this.posted.push(data);
    this.dispatchEvent(Object.assign(new Event('message'), { data, source: this }));
  }
}

class FakeSocket extends EventTarget {
  constructor(public url: string) {
    super();
  }
  receive(data: unknown, type = 'message') {
    this.dispatchEvent(Object.assign(new Event(type), { data }));
  }
}

class FakeXhr extends EventTarget {
  responseURL = `${ORIGIN}/api/x`;
  responseType = '';
  responseText = '{"via":"xhr"}';
  open() {}
  getResponseHeader = (name: string) => (name === 'content-type' ? 'application/json' : null);
}

function answer(body: BodyInit, { url = `${ORIGIN}/api/x`, type = 'application/json', ...headers }: Record<string, string> = {}): Response {
  const response = new Response(body, { headers: { 'content-type': type, ...headers } });
  // A clone has the address of its original.
  const clone = response.clone.bind(response);
  Object.defineProperty(response, 'url', { value: url });
  response.clone = () => Object.defineProperty(clone(), 'url', { value: url });
  return response;
}

let page: FakePage;
/** A class of its own for each test, since the hook changes its prototype. */
let Xhr: typeof FakeXhr;
const network = vi.fn<typeof fetch>();
const payloads = () => page.posted.filter((m) => m.type === 'payload').map(({ url, payload }) => ({ url, payload }));
/** Lets the copies the hook reads on the side come through. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

beforeEach(async () => {
  network.mockReset();
  page = new FakePage(network);
  vi.stubGlobal('window', page);
  Xhr = class extends FakeXhr {
    open() {}
  };
  vi.stubGlobal('XMLHttpRequest', Xhr);
  vi.stubGlobal('EventSource', FakeSocket);
  vi.resetModules();
  await import('../src/page-hook');
});
afterEach(() => vi.unstubAllGlobals());

describe('fetch', () => {
  it('copies a JSON response and leaves it readable by the app', async () => {
    network.mockResolvedValue(answer('{"a":1}'));
    const response = await page.fetch('/api/x');
    expect(await response.json()).toEqual({ a: 1 });
    await settle();
    expect(payloads()).toEqual([{ url: `${ORIGIN}/api/x`, payload: { a: 1 } }]);
  });

  it('leaves out other sites, other content and huge bodies', async () => {
    const others = [answer('{}', { url: 'https://example.com/x' }), answer('<p>', { type: 'text/html' }), answer('{}', { 'content-length': '6000000' })];
    for (const other of others) {
      network.mockResolvedValue(other);
      expect(await page.fetch('/x')).toBe(other);
    }
    await settle();
    expect(payloads()).toEqual([]);
  });

  it('never breaks the app: broken JSON still comes through, and a network failure stays one', async () => {
    network.mockResolvedValue(answer('{oops'));
    expect(await (await page.fetch('/api/x')).text()).toBe('{oops');
    network.mockRejectedValue(new TypeError('offline'));
    await expect(page.fetch('/api/x')).rejects.toThrow('offline');
    await settle();
    expect(payloads()).toEqual([]);
  });

  it('reads streams line by line, whatever the chunks', async () => {
    const chunks = ['event: x\ndata: {"n":', '1}\n\ndata: not json\n', '{"n":2}'];
    const body = new ReadableStream({
      start(c) {
        for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk));
        c.close();
      },
    });
    network.mockResolvedValue(answer(body, { type: 'text/event-stream' }));
    await page.fetch('/stream');
    await settle();
    expect(payloads().map((p) => p.payload)).toEqual([{ n: 1 }, { n: 2 }]);
  });
});

describe('other connections', () => {
  it('copies XMLHttpRequest responses', () => {
    const xhr = new Xhr();
    xhr.open();
    xhr.dispatchEvent(new Event('load'));
    expect(payloads()).toEqual([{ url: `${ORIGIN}/api/x`, payload: { via: 'xhr' } }]);
  });

  it('listens to live connections to claude.ai only, named events once', () => {
    const live = new page.EventSource(`${ORIGIN}/watch`);
    live.addEventListener('update', () => {});
    live.addEventListener('update', () => {});
    live.receive('{"n":1}');
    live.receive('{"n":2}', 'update');
    live.receive('ping');
    new page.WebSocket('wss://example.com/x').receive('{"n":3}');
    expect(payloads().map((p) => p.payload)).toEqual([{ n: 1 }, { n: 2 }]);
  });
});

describe('demands of the panel', () => {
  const ask = (message: object) => page.postMessage({ source: 'claude-inbox', ...message });

  it('sends the project list request again with its headers, and nothing before the app made it', async () => {
    ask({ type: 'refresh' });
    expect(network).not.toHaveBeenCalled();
    network.mockImplementation(async () => answer('{"data":[]}', { url: LIST }));
    await page.fetch(LIST, { headers: { 'x-org': 'demo' } });
    ask({ type: 'refresh' });
    await settle();
    expect(network).toHaveBeenCalledTimes(2);
    const [url, init] = network.mock.calls[1];
    expect([url, new Headers(init?.headers).get('x-org')]).toEqual([LIST, 'demo']);
    expect(payloads()).toHaveLength(2);
  });

  it('never repeats a request that changes something', async () => {
    network.mockResolvedValue(answer('{}', { url: LIST }));
    await page.fetch(LIST, { method: 'POST', body: '{}' });
    ask({ type: 'refresh' });
    expect(network).toHaveBeenCalledTimes(1);
  });

  it('opens a link, and ignores malformed messages', () => {
    for (const bad of [{ type: 'open' }, { type: 'open', href: 3 }, { type: 'other' }]) ask(bad);
    page.postMessage({ source: 'someone-else', type: 'open', href: `${ORIGIN}/code/a` });
    expect(page.location.assign).not.toHaveBeenCalled();
    ask({ type: 'open', href: `${ORIGIN}/code/b` });
    expect(page.location.assign).toHaveBeenCalledExactlyOnceWith(`${ORIGIN}/code/b`);
  });
});
