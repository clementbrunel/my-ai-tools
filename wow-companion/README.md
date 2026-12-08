# wow-companion

Compagnon perso pour **WoW Forever**, pensé pour le téléphone : une PWA installable sur Android
(« Ajouter à l'écran d'accueil »), plus tard emballable en TWA pour le Play Store, et un petit
backend Spring Boot pour tout ce qui touche à Blizzard.

## Fonctionnalités

| Étape | Module | État |
|---|---|---|
| — | **Tier list donjons** (DPS / tanks / soigneurs, fiche détaillée par spé) | ✅ reprise de l'artefact « Tier list donjons » |
| 1 | **Calculateur de talents** par classe, build partageable par lien | 🟡 moteur et interface prêts, données d'exemple (guerrier) |
| 2 | **Carte du monde** : zones colorées par niveau, clic + zoom sur les donjons | ⏳ |
| 3 | **Mes personnages** : stuff, talents, stats via le backend | ⏳ |
| 4 | Recommandations d'objets et de quêtes | ⏳ |

## Structure

```
wow-companion/
├── frontend/   React + Vite + TypeScript, PWA (vite-plugin-pwa)
│   └── src/features/{tierlist,talents,map,characters}
└── backend/    Spring Boot 3.5 / Java 21 — /api/status, config Battle.net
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

## Aperçu dans un artefact claude.ai

Un artefact « WoW Forever Companion — aperçu » montre l'état courant de l'app :
https://claude.ai/artifact/DEzwBBEYfUWX66fNujzNsf (slug `6322093b-66bf-4201-9d08-7ed4d10584b6`).
Il est republié à chaque étape à partir de `npm run build:preview` (routage par hash, sans service
worker, sortie dans `dist-preview/`). Le cadre des artefacts bloque les images distantes : les icônes
Blizzard y sont remplacées par une icône de secours ; elles s'affichent normalement dans l'app.

## Données

- **Icônes** : CDN officiel `render.worldofwarcraft.com`, mises en cache par le service worker.
- **Tier list** : `frontend/src/features/tierlist/data.ts` (sources citées dans l'app).
- **Talents** : un fichier par classe dans `frontend/src/features/talents/data/`, chargé à la demande.
  Le guerrier actuel est un **exemple** (`placeholder: true`) : les arbres de Forever ont changé
  par rapport à Vanilla (talents ultimes, etc.) et restent à saisir à partir d'une source fiable.
- **Personnages** : l'armurerie officielle Forever existe
  (`worldofwarcraft.blizzard.com/…/forever/…/armory/character/prénom-nom`) et alimente les armureries
  tierces ; le backend l'interrogera côté serveur. OAuth Battle.net servira à lister ses propres persos.

Noms et icônes : propriété de Blizzard Entertainment. Projet de fan, non affilié.
