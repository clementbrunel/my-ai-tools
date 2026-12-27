# board-scores

React + Vite PWA, also published as a claude.ai artifact: see `README.md` (structure, hosting, adding a game). `npm test && npm run build`
before committing. Code of one game stays in `src/games/<id>/`; `src/core/` and `src/shared/` never name a game.
Persisted field names (`jeu`, `joueurs`, `manches`…), the `feuille-scores-*` storage keys, the manifest id `/scores/` and the
`board-scores-` cache prefix must not change: installed apps and saved games depend on them.
