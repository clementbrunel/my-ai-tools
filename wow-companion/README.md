# wow-companion

Compagnon perso pour **WoW Forever**, pensé pour le téléphone : une PWA installable sur Android
(« Ajouter à l'écran d'accueil »), plus tard emballable en TWA pour le Play Store, et un petit
backend Spring Boot pour tout ce qui touche à Blizzard.

## Fonctionnalités

| Étape | Module | État |
|---|---|---|
| — | **Tier list donjons** (DPS / tanks / soigneurs, fiche détaillée par spé) | ✅ reprise de l'artefact « Tier list donjons » |
| 1 | **Calculateur de talents** des 9 classes, arbres WoW Forever en français, build partageable par lien | ✅ |
| 2 | **Carte du monde** : vraies cartes du jeu, pastilles de zones colorées par niveau, zoom zone → carte de la zone → carte du donjon, filtre « Mon niveau » | ✅ |
| 3 | **Mes personnages** : recherche dans l'armurerie officielle, liste perso, fiche (équipement, talents → calculateur, caractéristiques, métiers) | 🟡 première version |
| 4 | Recommandations d'objets et de quêtes | ⏳ |

## Structure

```
wow-companion/
├── frontend/   React + Vite + TypeScript, PWA (vite-plugin-pwa)
│   └── src/features/{tierlist,talents,map,characters}
└── backend/    Spring Boot 3.5 / Java 21 — /api/status, /api/characters (armurerie Forever)
```

## Lancer en local

```bash
cd wow-companion/backend && mvn spring-boot:run          # :8080
cd wow-companion/frontend && npm install && npm run dev  # :5173, /api proxifié vers :8080
```

Pour tester sur le téléphone : `npm run build && npm run preview -- --host`, puis ouvrir l'IP du PC
depuis Chrome Android et « Installer l'application ».

Variables du backend : `BLIZZARD_REGION` (défaut `eu`), `BLIZZARD_CLIENT_ID`, `BLIZZARD_CLIENT_SECRET`
(client créé sur https://develop.battle.net/access/clients). Le secret ne quitte jamais le serveur.

## Tests

```bash
cd wow-companion/frontend && npm test   # Vitest + Testing Library (jsdom)
cd wow-companion/backend && mvn verify  # JUnit 5, Mockito, MockMvc
```

- **Frontend** : moteur du calculateur (budget, lignes, flèches, retrait, lien de partage), cohérence des
  données importées (talents des 9 classes, zones/instances/pastilles de la carte, tier list), filtres de
  niveau, stockage local, réécriture des images de l'aperçu, rendu de la page tier list.
- **Backend** : extraction du JSON des pages d'armurerie, normalisation d'une fiche (en-tête, ordre et détail
  des objets, talents, stats, métiers), cache, validation et codes HTTP de `/api/characters`.
  Pages d'armurerie réduites dans `backend/src/test/resources/armory/` (noms tiers anonymisés).
- La CI GitHub (`wow-companion – Frontend CI` / `Backend CI`) lance ces tests à chaque push.

## Aperçu dans un artefact claude.ai

Un artefact « WoW Forever Companion — aperçu » montre l'état courant de l'app :
https://claude.ai/artifact/DEzwBBEYfUWX66fNujzNsf (slug `6322093b-66bf-4201-9d08-7ed4d10584b6`).
Il est republié à chaque étape à partir de `npm run build:preview` (routage par hash, sans service
worker, sortie dans `dist-preview/`). Le cadre des artefacts bloque les images distantes : le build
d'aperçu embarque donc les icônes utilisées en data URI dans `dist-preview/icons/*.json`
(`scripts/fetch-preview-icons.sh`, cache local dans `.icon-cache/`) et copie les cartes dans
`dist-preview/maps/` (`scripts/fetch-preview-maps.sh`, cache `.map-cache/`). L'aperçu n'a pas de backend : l'onglet Persos y
sert une fiche figée (`features/characters/preview-fixture.json`, images via `scripts/fetch-preview-persos.sh`).

## Données

- **Icônes** : CDN officiel `render.worldofwarcraft.com`, mises en cache par le service worker.
- **Tier list** : `frontend/src/features/tierlist/data.ts` (sources citées dans l'app).
- **Talents** : un JSON par classe dans `frontend/src/features/talents/data/`, chargé à la demande,
  généré depuis les données du calculateur wowhead Forever (en français) :
  ```bash
  cd frontend && node scripts/import-talents.mjs
  # derrière un proxy que Node n'utilise pas :
  curl -o /tmp/talents.js 'https://nether.wowhead.com/forever/data/talents-classic?locale=2' \
    && node scripts/import-talents.mjs /tmp/talents.js
  ```
  Relancer après un patch qui touche aux talents : les builds partagés restent valides tant que la
  disposition des arbres ne change pas (un chiffre par talent, dans l'ordre ligne/colonne).
- **Zones et instances** : `frontend/src/features/map/zones.json`, généré par
  `NODE_USE_ENV_PROXY=1 node scripts/import-zones.mjs` (tooltips wowhead Forever en français : nom,
  niveaux, territoire, zone parente ; corrections manuelles commentées dans le script).
- **Cartes** : images du CDN wowhead (`wow.zamimg.com/images/wow/classicplus/maps/frfr/original/<id>.jpg`),
  mises en cache hors-ligne. Kalimdor n'existe pas en version Forever : carte TBC Classic (même géographie).
  Pastilles de zones placées à la main dans `features/map/layout.ts`. Images © Blizzard.
- **Personnages** : le backend lit l'armurerie officielle Forever
  (`worldofwarcraft.blizzard.com/fr-fr/forever/eu/armory`) : la recherche (`?q=`) et chaque fiche
  (`/character/prénom-nom`) embarquent leurs données en JSON dans la page, sans clé API.
  - `GET /api/characters/search?q=hasto[&region=eu]` → liste de personnages
  - `GET /api/characters/eu/hasto-forever` → fiche normalisée (équipement, talents, stats, métiers)
  - cache mémoire de 10 min ; un personnage n'apparaît qu'à partir du niveau 10, après une déconnexion.

  **Pourquoi un backend** : l'armurerie n'envoie pas d'en-têtes CORS, le navigateur ne peut donc pas la
  lire directement. Tout le reste de l'app (talents, tier list, carte) fonctionne sans serveur.
  Les talents renvoyés par l'armurerie ont pour id le champ `definition` des données wowhead, ce qui
  permet d'ouvrir le build d'un personnage dans le calculateur.

Noms et icônes : propriété de Blizzard Entertainment. Projet de fan, non affilié.
