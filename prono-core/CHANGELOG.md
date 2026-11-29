# Changelog — prono-core

Historique des fonctionnalités et correctifs notables, ordonné par date décroissante et groupé par mois.

---

## [1.1.1] — 2026-11-29

### Correctifs
- **Grille de départ F1** : les temps des qualifs apparaissent désormais dans la grille importée automatiquement, même quand jolpica les publie après l'ordre de la grille.
- **Sélecteur de GP (admin F1)** : la coche ✓ des courses terminées est placée en tête et ne passe plus à la ligne sur mobile.
- **Accueil sur mobile** : les bannières de la page d'accueil retrouvent leurs marges intérieures.

## [1.1.0] — 2026-11-28

### Fonctionnalités
- **Grille de départ F1 à valider** : comme le classement de course, la grille importée de jolpica n'est plus qu'un brouillon que l'admin relit, corrige ou saisit entièrement à la main, puis valide ; seulement alors elle est visible des joueurs. Une grille validée n'est plus écrasée par la synchronisation de la saison.
- **Import automatique de la grille après les qualifs** : toutes les 30 min entre la fin des qualifs et le départ, la grille est récupérée et les admins reçoivent l'email « grille à valider ». Si elle n'est toujours pas disponible 6 h après les qualifs, un email unique leur demande de la saisir à la main.
- **Saisie admin F1 en onglets Course / Qualifs** : résultats de course et grille de départ se saisissent et se valident chacun dans leur onglet ; les brouillons restent invisibles des joueurs, admins compris.
- **Application installable (PWA)** : ajoutée à l'écran d'accueil, prono-core s'ouvre en plein écran sans barre de navigateur, avec sa propre icône.

### Correctifs
- **Prono F1 sur mobile** : les pilotes déjà placés peuvent être déplacés au doigt sur écran tactile.
- **Prono F1** : les couleurs d'écurie restent justes après avoir échangé deux pilotes entre les places du podium.

## [1.0.0] — 2026-10-26

Première version étiquetée, déployée en production le 26/10/2026.

### Fonctionnalités
- **Résultats F1 à valider avant règlement** : l'import jolpica n'enregistre plus qu'un brouillon du classement ; l'admin le relit dans l'onglet 🏎 F1, le corrige au besoin (lanterne rouge, pole…) puis le valide — seulement alors les paris sont réglés et l'email du jour part.
- **Import automatique après le GP** : toutes les 30 min, les résultats des courses terminées sont récupérés (jusqu'à 48 h) et les admins reçoivent l'email « résultats à valider ». Activé par défaut ; `F1_AUTO_IMPORT_ENABLED=false` le désactive.
- **Forme des équipes** : les pages équipe et match affichent les derniers résultats de chaque équipe (badges).

### Correctifs
- **Calendrier F1** : la synchronisation supporte les décalages de manches (course ajoutée ou annulée) sans erreur de doublon de numéro de manche.
- **Synchronisation F1 plus légère** : les courses à venir ne sont plus interrogées inutilement, ce qui évite les erreurs « 429 » de jolpica.
- Filtre « Terminés » des courses F1 : tri par date dans chaque mois.

### Avant cette release
Tout ce qui précède, jusqu'au correctif des deadlines de paris du 20/09/2026 (dernière version déployée avant la 1.0.0), est dans l'historique mensuel ci-dessous.

## Août 2026 (18)

### Fonctionnalités
- **Import jolpica automatique après le GP + notif admin** : toutes les 30 min, `F1ResultsImportSchedulerService` tente d'importer le classement des courses démarrées depuis ≥ 2 h (jusqu'à 48 h) et sans brouillon. Dès qu'un brouillon est enregistré (la grille de qualifs est d'abord récupérée si absente, pour la pole), les PLATFORM_ADMIN reçoivent l'email « résultats à valider » (`ADMIN_RESULTS_READY`, prévisualisable dans l'onglet Emails). Les retries s'arrêtent d'eux-mêmes ; réglages `app.f1-auto-import.*` (enabled, race-duration-minutes, give-up-hours).
- **Validation des résultats F1 avant règlement** : l'import jolpica (sync saison ou « Resync résultats ») n'enregistre plus qu'un *brouillon* du classement — course toujours non réglée, aucun point, aucun email, classements inchangés. L'admin le relit dans l'onglet 🏎 F1 (bandeau « pas encore validé », pastille « importés — à valider »), corrige au besoin (lanterne rouge, pole…) puis clique « Valider » : seulement alors les paris sont réglés et l'email du jour part. Le brouillon n'est visible que des admins (`RaceResponse.resultsDraft`). Un resync sur une course déjà réglée reste une correction directe (email opt-in inchangé).
- **Désactivation des gages par groupe** : nouveau réglage admin `gagesEnabled` — quand il est désactivé, plus de proposition/vote/sélection ni d'attribution de gage quotidien ; l'email de fin de journée bascule sur un récap "scores uniquement" (nouveau template `DailyScoresEmailTemplate`) sans mentionner de perdant. Les badges "gages manquants" et le panneau "Gages du jour" du groupe sont masqués/neutralisés quand le réglage est désactivé.

---

## Juin 2026 (15)

### Fonctionnalités
- **Recherche plein texte** sur l'écran des matchs
- **Vue grille / liste** sur la liste des matchs (toggle)
- **Classement — drill-down** : clic sur une ligne pour voir les paris du joueur dans le groupe
- **Gages en attente** visibles dans la vue groupe du classement
- **Annotation AOP `@LoggedAt`** : journalisation automatique des entrées de contrôleur (utilisateur + endpoint)
- **Refactor frontend** : `Admin`, `GroupPage`, `Profile`, `MatchDetail` découpés en sous-composants ; hook `useFormMessages` extrait

### Correctifs
- Classement : seuls les paris sur des matchs passés comptent dans le score affiché
- Onglet "À venir" sélectionné par défaut ; "Tous" déplacé en dernier

---

## Juin 2026 (8–14)

### Fonctionnalités
- **Rappels email** : un seul mail par utilisateur par jour, envoyé 4 h avant le coup d'envoi
- **Réinitialisation de mot de passe** : flow complet frontend + backend avec email dédié (Resend)
- **Vérification d'email** : colonne `emailVerified` + modal de déblocage dans la liste admin des utilisateurs
- **Force-settle global** : bouton "Recalculer" en admin pour recalculer tous les paris d'un match
- **Force-settle gage du jour** : possibilité de forcer le règlement après coup
- **Édition de gage** dans la vue admin
- **Endpoint `/api/admin/counts`** : badges d'alerte centralisés dans la navbar admin
- **Déploiement NAS** : workflow GitHub Actions + scripts build/push vers le registre local

### Correctifs
- Participations manquantes backfillées lors du force-settle
- `ForfeitService` : upsert atomique pour éviter les doublons sous concurrence
- `BetService` : déduplication des participations par utilisateur dans `getParticipationsByMatch`
- `MatchDetail` : suppression des doubles appels API au montage (race condition auth)
- Rappels : exclusion des matchs déjà commencés
- Emails : domaine expéditeur corrigé vers `app.prono-core.top` (domaine vérifié Resend)
- Erreur 401 sur `/error` corrigée (Spring Security)
- Score par défaut 0-0 sur la page de saisie de pronostic

---

## Juin 2026 (1–7)

### Fonctionnalités
- **Gages scopés au groupe** : chaque groupe a ses propres gages (partagés + privés), le `bettorBonus` global est supprimé
- **Gage du jour par groupe** : chaque groupe configure son propre forfeit du jour
- **Délégation aux admins de groupe** : ouverture des paris par compétition, gestion des gages
- **Découverte de groupes** : recherche, bascule public/privé, candidatures avec badge d'attente dans la navbar
- **Modales natives remplacées** : `alert`/`confirm` remplacés par des modales React propres (`ConfirmModal`)
- **Sélecteur d'emoji** sur le formulaire de proposition de gage
- **Colonne Compétition** dans le tableau des matchs en admin
- **Badges de notification** sur les boutons admin des groupes (candidatures, gages à valider)
- **Classement et points par groupe** affichés sur le dashboard
- **Mise à jour avatar et mot de passe** depuis le profil utilisateur
- **Suppression automatique du groupe** quand le dernier membre part (au lieu d'une erreur 409)

### Correctifs
- Sérialisation JSON de `isPrivate` corrigée pour le toggle public/privé
- Filtre matchs : seuls les matchs avec paris ouverts dans les groupes de l'utilisateur
- Badge navbar groupe : route corrigée (`/group` → `/groups`)
- Admin gage du jour : affichage de tous les groupes, pas uniquement ceux administrés
- Comptage des matchs à venir sur le dashboard (déduplication)

---

## Mai 2026

### Fonctionnalités
- **1 pronostic par match** : auto-création du pari au premier pronostic, upsert à chaque modification
- **Système de gages du jour** (`DailyGage`) : forfeit configurable par journée, avec mode vote ou direct
- **Système de score +5 / +3 / +0** (score exact / bonne tendance / raté)
- **Groupes de jeu** : page groupe avec code d'invitation, classement par groupe, rôle `PLATFORM_ADMIN` pour créer des groupes
- **Panel d'aide sur les règles** sur la page de création de pronostic
- **Profil** : historique des paris (participés)
- **Drapeaux** : images via `flagcdn.com` pour tous les 48 pays de la Coupe du Monde 2026 (remplacement des emojis, incompatibles multi-plateforme)
- **Deadline automatique** = heure de coup d'envoi du match (plus de saisie manuelle)
- **Regroupement des matchs par journée** sur la liste principale

### Correctifs
- Boucle de redirection login (401 sur les endpoints `daily-gage` GET) corrigée
- Rang affiché en double pour les positions ≥ 4 dans le classement
- Format de date DD/MM/YYYY appliqué partout
- Sérialisation enum JPQL (`@Param`) corrigée pour éviter un bug Hibernate
