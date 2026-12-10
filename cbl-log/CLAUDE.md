# cbl-log

Windows log viewer (Electron + TS + React), npm workspaces: `packages/shared`, `packages/engine`, `app/`.
Spec and design: `docs/cahier-des-charges-fonctionnel.md`, `docs/architecture.md`, `docs/recette/`. Read them before changing behaviour.

```bash
npm install
npm run dev          # builds shared + engine, then runs the app
npm run typecheck
npm test             # builds shared + engine first (order matters)
npm run recette      # scripted acceptance run
npm run package      # Windows installer (electron-builder)
```

- Rolling files must never lose a line; add a test when touching the tail/rolling logic in `engine`.
- Releases: `CHANGELOG.md` section per version, written by hand (see root release rules).
