// Runs in the page's own JS world: copies the JSON responses the web app already receives
// to the extension. It never alters a response, and sends one request of its own (see the end).
import { openInApp, type AppRouter } from './core/navigate';
import { PROJECT_LIST } from './core/refresh';

const SOURCE = 'claude-inbox';
const MAX_BYTES = 5_000_000;

function forward(url: string, payload: unknown) {
  window.postMessage({ source: SOURCE, url, payload }, window.location.origin);
}

function isSameOrigin(url: string): boolean {
  try {
    // A socket has its own scheme: compare hosts.
    return new URL(url, window.location.href).host === window.location.host;
  } catch {
    return false;
  }
}

function isSameOriginJson(url: string, contentType: string | null, length: string | null) {
  if (!contentType?.includes('application/json')) return false;
  if (length && Number(length) > MAX_BYTES) return false;
  return isSameOrigin(url);
}

/** Forwards one message of a live connection (they carry the updates that follow the first load). */
function forwardMessage(url: string, text: unknown) {
  if (typeof text !== 'string' || text.length > MAX_BYTES || !text.startsWith('{')) return;
  try {
    forward(url, JSON.parse(text));
  } catch {
    // Not JSON.
  }
}

const STREAM = /event-stream|ndjson|jsonl/;

/** Reads a clone of a streamed response line by line: server-sent events or one JSON per line. */
async function forwardStream(response: Response) {
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
  if (!reader) return;
  let rest = '';
  for (;;) {
    const { done, value } = await reader.read();
    const lines = (rest + (value ?? '')).split('\n');
    rest = done ? '' : (lines.pop() ?? '');
    if (rest.length > MAX_BYTES) rest = '';
    for (const line of lines) forwardMessage(response.url, line.replace(/^data:/, '').trim());
    if (done) return;
  }
}

/** The web app's last request for its project list, kept in memory only, to send the same one again. */
let projectList: { url: string; headers: Headers } | undefined;

function rememberProjectList(...args: Parameters<typeof fetch>) {
  const { method, url, headers } = new Request(...args);
  if (method === 'GET' && isSameOrigin(url) && new URL(url).pathname === PROJECT_LIST) projectList = { url, headers };
}

const originalFetch = window.fetch;
window.fetch = async function (...args: Parameters<typeof fetch>) {
  const response = await originalFetch.apply(this, args);
  try {
    // An address or a request without a body: reading it again consumes nothing.
    if (response.url.includes(PROJECT_LIST)) rememberProjectList(...args);
  } catch {
    // Not refreshed, then.
  }
  try {
    if (isSameOriginJson(response.url, response.headers.get('content-type'), response.headers.get('content-length'))) {
      response
        .clone()
        .json()
        .then((json) => forward(response.url, json))
        .catch(() => {});
    } else if (STREAM.test(response.headers.get('content-type') ?? '') && isSameOrigin(response.url)) {
      forwardStream(response.clone()).catch(() => {});
    }
  } catch {
    // Never break the app because of the inbox.
  }
  return response;
};

const originalOpen = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
  this.addEventListener('load', () => {
    try {
      if (!isSameOriginJson(this.responseURL, this.getResponseHeader('content-type'), this.getResponseHeader('content-length'))) return;
      const json = this.responseType === 'json' ? this.response : this.responseType === '' ? JSON.parse(this.responseText) : undefined;
      if (json !== undefined) forward(this.responseURL, json);
    } catch {
      // Ignore unparsable bodies.
    }
  });
  return (originalOpen as (...a: unknown[]) => void).apply(this, args);
} as typeof XMLHttpRequest.prototype.open;

/** Same constructor, with a listener of ours added to each connection to claude.ai. */
function listening<T extends typeof WebSocket | typeof EventSource>(Original: T): T {
  return new Proxy(Original, {
    construct(target, args, newTarget) {
      const connection = Reflect.construct(target, args, newTarget) as WebSocket | EventSource;
      try {
        if (isSameOrigin(connection.url)) {
          const listen = connection.addEventListener.bind(connection) as EventTarget['addEventListener'];
          const heard = new Set<string>();
          const hear = (type: string) => {
            if (heard.has(type)) return;
            heard.add(type);
            listen(type, (e) => forwardMessage(connection.url, (e as MessageEvent).data));
          };
          hear('message');
          if (connection instanceof EventSource) {
            // Server-sent events can carry a name of their own: hear those the app listens to.
            connection.addEventListener = (type: string, ...rest: unknown[]) => {
              hear(type);
              (listen as (...a: unknown[]) => void)(type, ...rest);
            };
          }
        }
      } catch {
        // Never break the app because of the inbox.
      }
      return connection;
    },
  });
}
window.WebSocket = listening(window.WebSocket);
window.EventSource = listening(window.EventSource);

// A link followed in the panel: only this world can reach the app's router.
window.addEventListener('message', (event) => {
  if (event.source !== window || event.data?.source !== `${SOURCE}:open`) return;
  openInApp(String(event.data.href), (window as { __TSR_ROUTER__?: AppRouter }).__TSR_ROUTER__, window.location);
});

// The only request the extension ever makes, at the content script's demand.
window.addEventListener('message', (event) => {
  if (event.source !== window || event.data?.source !== `${SOURCE}:refresh` || !projectList) return;
  const { url, headers } = projectList;
  originalFetch(url, { headers })
    .then(async (response) => {
      if (response.ok) forward(response.url, await response.json());
    })
    .catch(() => {});
});
