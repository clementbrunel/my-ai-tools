# board-scores

« CBL Scores »: PWA to note the scores of board and card games, one graphic theme per game: Odin (Helvetiq), Sea Salt & Paper
(Bombyx), Flip 7 (Catch Up Games), 7 Wonders (Repos Production) and Pili Pili (ATM Gaming). The « Autre jeu » sheet covers any other game. UI in French.

React + TypeScript, built with Vite. The same build serves two places:

- **PWA** (installable, offline): deployed by `showcase-deploy.yml` to https://clementbrunel.github.io/scores/ on every push to
  `main` that touches it. Games stay in the browser's `localStorage`.
- **claude.ai artifact**: `npm run build:artifact` inlines the build into `dist-artifact/index.html`; games are also saved in the
  artifact's database (`window.claude`). It cannot be installed as a PWA because the artifact frame forbids service workers.

The PWA and the artifact do not share their data: « Copier les parties vers un autre appareil », on the home screen, moves games across.
A game edited on two devices is merged round by round (`src/core/merge.ts`); when that is impossible, both versions are kept.

```bash
npm install
npm run dev              # http://localhost:4180
npm test                 # rules, merge, saved games of the previous versions
npm run build            # → dist/, with its service worker
npm run build:artifact   # → dist-artifact/index.html
```

Someone forgotten can join a game until its first round is noted (« Ajouter un joueur », on the page of the game).

## Structure

| Folder            | Content                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| `src/core/`       | No component: saved data (`types.ts`), storage (`store.ts`), sync, scoring, open page, half-typed round |
| `src/shared/`     | Components used by several screens or games: scene, keypad, score fields, choices, lists of games    |
| `src/pages/`      | One folder per screen: `home/`, `game/` (`#nouveau-<game>`), `play/` (`#p-<id>`)                      |
| `src/games/<id>/` | Everything about one game: rules, drawings, theme, fonts, its own way to enter a round               |

## Adding a game

1. Create `src/games/<id>/` with an `index.tsx` exporting a `GameDef` (`src/core/types.ts` documents each field) and a `theme.css`
   holding a `.t-<id>` set of variables (`--lead` and `--lead-line` restyle the leading total). `libre/` is the smallest example, `seasalt/` the most complete.
2. Add it to `GAMES` in `src/games/index.ts`. The home poster, its page and the offline cache follow by themselves.
3. A round that is more than one number per player needs its own `Fields`, `toRound` and `fromRound`; put the scoring in a `rules.ts`, with tests.
4. A game scored once, at the end, category by category, spreads `finalCount(categories)` in its `GameDef` (`src/shared/final-count/`):
   the entry of each player, the details and the correction follow. `sevenwonders/` is the example, its `categories.ts` is all it takes.

Never rename the fields of a saved game, nor the id of a game. Expansions and variants are optional per game: `options` lists them.
Sea Salt & Paper keeps the event card of a round (`ev`, `garde`); Flip 7, with or without its standalone sequel Soif de vengeance, keeps the cards (`c`)
and who lost the 15 points of a Flip 7 (`p`). Fonts are self-hosted from `@fontsource` (SIL Open Font License).
