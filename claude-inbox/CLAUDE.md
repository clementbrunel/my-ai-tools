# claude-inbox

Chrome MV3 extension (TypeScript, esbuild, no framework). See `README.md` for how it works and how to load it.

```bash
npm install
npm run build       # → dist/, load it unpacked in chrome://extensions
npm run typecheck
npm test            # vitest, pure logic only (src/core, src/ui/format.ts, src/ui/memory.ts)
```

- claude.ai's internal API is undocumented: match on shape (`src/core/extract.ts`), never on one endpoint,
  and never send a request of our own, except the project list replayed at the interval chosen in the settings (`src/core/refresh.ts`), agreed
  with the user. `page-hook.ts` must only read clones of responses and never throw.
- Nothing leaves the browser: storage is `chrome.storage.local`, the diagnostic export holds key names, never values
  (sole exception: project icons and colours, without the project, see `projectLooks`).
- UI text is French, code and comments English. The sidebar lives in a shadow root; build DOM with `h()`, never `innerHTML`.
- When real payloads show new field names, add them to `extract.ts` with a test built from the diagnostic export.
