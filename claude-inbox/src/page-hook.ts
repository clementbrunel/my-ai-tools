// Runs in the page's own JS world: copies the JSON responses the web app already receives
// to the extension. It sends no request of its own and never alters a response.
const SOURCE = 'claude-inbox';
const MAX_BYTES = 5_000_000;

function forward(url: string, payload: unknown) {
  window.postMessage({ source: SOURCE, url, payload }, window.location.origin);
}

function isSameOriginJson(url: string, contentType: string | null, length: string | null) {
  if (!contentType?.includes('application/json')) return false;
  if (length && Number(length) > MAX_BYTES) return false;
  try {
    return new URL(url, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

const originalFetch = window.fetch;
window.fetch = async function (...args: Parameters<typeof fetch>) {
  const response = await originalFetch.apply(this, args);
  try {
    if (isSameOriginJson(response.url, response.headers.get('content-type'), response.headers.get('content-length'))) {
      response
        .clone()
        .json()
        .then((json) => forward(response.url, json))
        .catch(() => {});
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
