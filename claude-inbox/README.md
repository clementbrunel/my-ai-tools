# claude-inbox

Chrome extension that adds an inbox to [claude.ai](https://claude.ai/code): every Claude Code thread
waiting for your answer, across all your projects, in one side panel.

Everything still runs on Anthropic's side. The extension only adds a panel on top of the web app.

## What it does

- A floating **Inbox · n** button (bottom right) shows how many threads are waiting for you.
- **Alt+Shift+I** (or the button) opens the panel:
  - **En attente**: threads blocked on you, the longest wait first, grouped by project, with the question they asked;
  - **Actifs**: every non-archived thread (waiting, new activity since your last visit, running, done);
  - **Archivés**;
  - a search box over thread titles, project names and pending questions.
- A click opens the thread in the current tab (Ctrl/Cmd-click: new tab).

## How it knows (and its limits)

claude.ai has no public API for this, so the extension is **passive**:

1. `page-hook.js` runs in the page and copies the JSON responses **the web app already receives**
   (same origin, `application/json`). It sends no request of its own and never changes a response.
2. `content.js` looks in that JSON for anything shaped like a thread (`session_…`/`cse_…` ids) or a
   project (`chan_…` ids) and keeps its title, project, status, last activity and pending question.
3. It also records the URL and time of each thread you open, so the link goes back to where you were and
   « Nouveau » means « activity since your last visit ».

So the inbox only knows threads the web app has loaded in your browser. **Open your project list (and each
project once) to populate it.** After that it stays up to date while you browse claude.ai.

All data stays in `chrome.storage.local`. Nothing is sent anywhere.

### When detection misses threads

The web app's internal JSON is undocumented and may change. If threads are missing or have the wrong status:

1. Browse your projects for a minute, then click **Diagnostic** in the panel footer. It copies the endpoints
   (ids masked) and **field names** the extension saw. It never copies values.
2. Paste that into a Claude Code session on this repo and ask to adjust `src/core/extract.ts` /
   `src/core/classify.ts`.

## Install (unpacked)

```bash
cd claude-inbox
npm install
npm run build
```

Then in Chrome: `chrome://extensions` → enable **Developer mode** → **Load unpacked** → pick `claude-inbox/dist`.
After a rebuild, click the reload icon on the extension's card and refresh claude.ai.

## Development

```bash
npm run watch       # rebuild on change
npm run typecheck
npm test
```

| File | Role |
|---|---|
| `public/manifest.json` | MV3 manifest: two content scripts on `https://claude.ai/*`, `storage` permission only |
| `src/page-hook.ts` | Page-world script: forwards JSON responses with `postMessage` |
| `src/content.ts` | Isolated script: extraction → storage, URL tracking, mounts the panel |
| `src/core/` | Pure logic: `extract` (shape matching), `classify` (waiting/working/…), `store` (merge rules), `url` |
| `src/ui/` | Panel in a shadow root (`sidebar.ts`), its pure helpers (`format.ts`) and styles |
