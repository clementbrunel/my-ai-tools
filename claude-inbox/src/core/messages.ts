// What the two content scripts say to each other through the page: `page-hook.ts` in the page's own world,
// `content.ts` in the extension's.
const SOURCE = 'claude-inbox';

type Message =
  /** JSON the web app received. */
  | { type: 'payload'; url: string; payload: unknown }
  /** A link followed in the panel, to open in the web app. */
  | { type: 'open'; href: string }
  /** Asks for the project list again. */
  | { type: 'refresh' };

type Of<T extends Message['type']> = Extract<Message, { type: T }>;

export function send(message: Message) {
  window.postMessage({ source: SOURCE, ...message }, window.location.origin);
}

/** Any script of the page can post messages: only well-formed ones get through. */
function parse(raw: unknown): Message | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const { source, type, url, payload, href } = raw as Record<string, unknown>;
  if (source !== SOURCE) return undefined;
  if (type === 'payload' && typeof url === 'string') return { type, url, payload };
  if (type === 'open' && typeof href === 'string') return { type, href };
  return type === 'refresh' ? { type } : undefined;
}

export function onMessage<T extends Message['type']>(type: T, listener: (message: Of<T>) => void, signal?: AbortSignal) {
  window.addEventListener('message', (event) => {
    const message = event.source === window ? parse(event.data) : undefined;
    if (message?.type === type) listener(message as Of<T>);
  }, { signal });
}
