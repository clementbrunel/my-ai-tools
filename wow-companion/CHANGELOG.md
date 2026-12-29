# Changelog

## [Unreleased]

### Added
- Déploiement Docker : images frontend (nginx) et backend, docker-compose de prod pour le NAS, script `build-and-push.sh`.
- PWA installable avec navigation par onglets en bas d'écran.
- Tier list donjons (DPS, tanks, soigneurs) avec fiche détaillée par spécialisation.
- Tier list : date de la dernière revue, liste de ce qui a bougé depuis la revue précédente et badges ▲ ▼ sur les spés concernées.
- Calculateur de talents des 9 classes avec les arbres WoW Forever en français (import wowhead) : règles des arbres, niveau requis, rang suivant, partage du build par lien.
- Carte du monde : vraies cartes des Royaumes de l'Est et de Kalimdor avec les zones colorées par niveau, carte de chaque zone et de chaque donjon, liste des donjons et raids par niveau, filtre « Mon niveau ».
- Carte : les nouveautés de WoW Forever, soit 4 zones (Rives Claires, Shen’dralas, Mont Hyjal, Île de Zéphras dans son propre onglet), 9 donjons et 2 raids, sur des fonds de continents à jour.
- Onglet Persos : recherche dans l'armurerie officielle WoW Forever, liste de personnages mémorisée, fiche avec équipement (détail des objets), talents ouvrables dans le calculateur, caractéristiques et métiers.
- Backend Spring Boot : lecture de l'armurerie Forever (`/api/characters`), avec cache.
