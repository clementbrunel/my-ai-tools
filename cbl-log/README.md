# cbl-log

Visualiseur de logs temps réel pour Windows, portage moderne et personnalisable de [BareTail](https://www.baremetalsoft.com/baretail/) :
suivi instantané de fichiers de toute taille, **rolling géré sans perte de ligne**, surlignage regex,
filtres, parseurs de format, profils, vue fusionnée multi-fichiers.

> **Statut : version 3.6.1.**

- [Cahier des charges fonctionnel](./docs/cahier-des-charges-fonctionnel.md)
- [Dossier d'architecture](./docs/architecture.md)
- [Recette (fichier, Docker, onglet « Tout »)](./docs/recette/README.md)

Pile : Electron + TypeScript + React (Windows 10/11).

## Rolling : archives chargées avec le fichier

À l'ouverture de `SystemOut.log`, les archives laissées à côté par le rolling (`SystemOut_26.10.21_09.30.46.log`…)
modifiées depuis moins de **2 h** sont chargées avant lui : l'onglet se lit comme un seul fichier, avec un
séparateur à chaque archive. Quand des archives plus anciennes existent, un avertissement le signale.

- La durée se règle dans **Fichier › Configuration… › Durée d'historique** (`"historyHours": 6` ; 0 = le fichier seul).
- Noms reconnus d'office : `<nom>_<date>.log` (WebSphere, Liberty), `<nom>.<date>.<n>.log` (Logback), `<nom>.log.1`.
  Pour un autre nommage, clic droit sur le chemin du fichier › **Désigner une archive du rolling…** et choisir une
  archive : cbl-log en déduit le motif, le retient pour ce fichier et rouvre l'onglet.
- La recherche et le filtre portent sur tout le flux : archives chargées, fichiers roulés pendant le suivi, fichier courant.

## Sélectionner, copier, rebondir sur un terme

- Le texte des lignes se sélectionne à la souris (un mot au double-clic, une ligne au triple-clic, un morceau en
  glissant, `Maj+clic` pour étendre) ; `Ctrl+C` copie la sélection, sans le gutter (numéro, niveau),
  `Ctrl+Maj+C` avec les numéros de ligne. La sélection peut dépasser l'écran : glisser au-delà du bord fait
  défiler (d'autant plus vite que le pointeur est loin) et le début reste sélectionné (copie limitée à
  200 000 lignes). `Échap` l'efface.
- `Ctrl+A` puis `Ctrl+C` copie **toutes** les lignes de la vue (`Ctrl+Maj+C` avec les numéros de ligne).
- **Clic droit** sur un mot (il est surligné) ou sur la sélection : *Copier*, *Rechercher* (remplit la barre de
  recherche, en texte littéral), *Inclure dans le filtre*, *Exclure du filtre* (puces + / − de la barre de filtre).
  Un mot est une suite sans espace ni séparateur (`=`, guillemets, crochets, virgule…) : `com.acme.Service`,
  `10.0.0.1` ou `user-123` restent d'un bloc.
- Le suivi en direct ne fait pas défiler la vue tant qu'une sélection de texte existe.
- Le double-clic sur le **gutter** (ou l'entrée du menu) affiche la ligne dans son contexte.

## Partager un profil de surlignage

Dans **Profils et surlignage** (onglet Profil), `Exporter…` enregistre le profil affiché dans un fichier `.json` à envoyer
à vos collègues ; `Importer…` l'ajoute chez eux et l'applique à l'onglet affiché. Si un profil de même id
existe déjà (deux versions du même profil), cbl-log propose de le remplacer ou de garder les deux. Le fichier
exporté a le même format que ceux de `%APPDATA%\cbl-log\rules\` : il peut aussi y être déposé directement.

## Filtre par niveau et formats personnalisés

Les pastilles ERROR / WARN / INFO… lisent le niveau des lignes grâce au **format** du fichier (pas grâce aux règles
de surlignage). Quand il n'est pas reconnu (« brut » dans la barre d'état), elles restent grisées ; un clic dessus
ouvre **Profils et surlignage › Profil**, dont l'encadré « Format du fichier » propose un assistant en 3 étapes :
cliquer sur le niveau dans une ligne du fichier, dire ce que veut dire chaque niveau trouvé, nommer le format.
Le format est enregistré dans `%APPDATA%\cbl-log\formats\<id>.json` (modifiable à la main), associé au profil de
l'onglet, et pris en compte sans redémarrer.

## Configuration

**Fichier › Configuration…** (`Ctrl+,`) édite `%APPDATA%\cbl-log\settings.json` sans quitter l'application :

- **Interface** : les réglages par section (liste à gauche), une ligne d'explication chacun (ⓘ pour le détail),
  la clé JSON au survol du libellé, quand ils s'appliquent, et *Rétablir* sur ceux qui diffèrent du défaut (trait
  bleu). Un champ de recherche filtre les réglages.
- **JSON** : le fichier brut, avec numéros de ligne, validation en direct (ligne en erreur surlignée, message
  en français, clés inconnues signalées) et *Formater*. Le texte est enregistré tel quel.
- `Ctrl+S` enregistre ; un JSON invalide n'est jamais écrit. Une modification du fichier faite ailleurs pendant
  que la fenêtre est ouverte est rechargée (ou proposée si des modifications sont en cours).

| Section | Réglages |
|---|---|
| Général | Langue (`language` : Système / Français / English), Thème, Rouvrir les onglets au démarrage (`restoreSession`), Confirmer avant de fermer plusieurs onglets (`confirmCloseTabs`) |
| Affichage | Police et taille du texte, numéros de ligne (`viewer`) |
| Ouverture des fichiers | Suivre la fin du fichier, replier les stack traces, niveaux affichés par défaut (`tabs`), archives récentes chargées (`historyHours`), motifs d'archives appris |
| Recherche et alertes | Historique des recherches (`searchHistorySize`, 0 = désactivé), notifications des règles 🔔 (`ruleNotifications`) |
| Docker | Activer Docker, lignes chargées à l'ouverture ; *Avancé* : adresse, copie locale |
| Windows et mises à jour | Mises à jour automatiques, canal **Stable** / **Bêta** (`updateChannel`, versions de test `X.Y.Z-beta.N`), menu « Ouvrir avec cbl-log » de l'Explorateur (`explorerContextMenu`) |

Une règle de surlignage cochée 🔔 dans l'éditeur de règles affiche une notification Windows quand une nouvelle
ligne d'un fichier suivi lui correspond (regroupées 30 s, rien si l'onglet est déjà affiché ; un clic montre la
ligne). « Ouvrir avec cbl-log » est écrit dans le registre de l'utilisateur et retiré à la désinstallation ; le
fichier arrive dans un onglet de la fenêtre déjà ouverte.

## Raccourcis clavier

`?` ou `F1` (menu **Aide › Raccourcis clavier**, ou le bouton clavier de la barre d'état) ouvre un récapitulatif
filtrable des raccourcis, en cartes par thème. La liste vient d'un registre unique,
`app/src/renderer/shortcuts/shortcuts.ts` : à mettre à jour en même temps que les gestionnaires de touches.

## Développement

Monorepo npm workspaces : `packages/shared` (types + schémas zod), `packages/engine` (moteur TS pur Node, testé avec vitest), `app` (Electron + electron-vite + React 18).

```bash
cd cbl-log
npm install        # installe les dépendances (npm ci en CI)
npm run dev        # reconstruit shared + engine puis lance l'app Electron en mode dev (electron-vite)
npm run typecheck  # tsc --noEmit sur tous les workspaces
npm test           # vitest (moteur + app)
npm run build      # build shared, engine puis app (sortie app/out)
npm run package    # installeur NSIS + exe portable dans release/ (Windows x64)
npm run package:dir  # idem sans installeur : release/win-unpacked/cbl-log.exe
```

## Packaging et release

`electron-builder.yml` produit `cbl-log-Setup-<version>.exe` (NSIS, installation par utilisateur) et `cbl-log-<version>-portable.exe`. Pour alléger les binaires, seules les locales Chromium `fr` et `en-US` sont embarquées et la compression est au maximum (`compression: maximum`).
Pas de télémétrie (NF-07). Les exécutables ne sont pas signés : Windows SmartScreen peut afficher un avertissement
au premier téléchargement depuis le navigateur.

### Mise à jour depuis l'application

Une fois installé, cbl-log se met à jour seul à partir des releases GitHub, sans retourner sur le dépôt :

- **Au démarrage** (5 s après l'ouverture), l'app interroge l'API GitHub des releases `cbl-log-v*`. Si une version
  plus récente existe, une fenêtre propose **Installer maintenant / Voir les notes / Plus tard**.
- **Aide › Rechercher une mise à jour…** lance la même vérification à la demande (et dit si l'app est à jour).
- *Installer maintenant* télécharge l'exécutable de la release (taille et SHA-256 vérifiés), puis :
  - version installée : installeur NSIS en silencieux dans le même dossier, cbl-log redémarre et rouvre les onglets ;
  - version portable : le nouveau `cbl-log-<version>-portable.exe` est posé à côté de l'actuel et lancé (l'ancien
    peut être supprimé).
- **Fichier › Configuration… › Rechercher les mises à jour** (`"checkForUpdates": false`) désactive la vérification au démarrage et toutes les heures (le menu
  reste disponible). C'est le seul accès réseau de l'application : une requête GET vers `api.github.com`, rien n'est
  envoyé.

### Téléchargements

Nombre de téléchargements des 5 dernières versions stables, tel que compté par GitHub pour chaque exécutable de
la release. Ça inclut les téléchargements manuels et les mises à jour faites depuis l'application (aucune
télémétrie : c'est le compteur public de GitHub). Tableau rafraîchi à chaque release par
`node scripts/download-stats.mjs --write`. La version en cours de publication n'apparaît qu'à la release suivante.

<!-- download-stats:start -->
_Relevé du 2026-12-23._

| Version | Publiée le | Installeur | Portable | Total |
|---|---|---:|---:|---:|
| 3.6.0 | 2026-12-03 | 8 | 3 | 11 |
| 3.5.0 | 2026-11-30 | 6 | 3 | 9 |
| 3.4.0 | 2026-11-25 | 6 | 2 | 8 |
| 3.3.0 | 2026-11-23 | 5 | 1 | 6 |
| 3.2.0 | 2026-11-03 | 7 | 1 | 8 |
<!-- download-stats:end -->

### Conteneurs Docker (Docker Desktop)

Le bouton baleine de la barre d'onglets (ou `Ctrl+Maj+D`) ouvre le panneau **Docker** : conteneurs groupés par projet
compose, pastille d'état (running / exited), filtre texte, double-clic pour ouvrir, `Ctrl` / `Maj` + clic puis
*Ouvrir* pour plusieurs à la fois. L'en-tête indique la connexion (« Connecté à Docker Desktop 4.x, API 1.xx ») ou
ce qu'il faut faire (Docker non lancé, compte hors groupe `docker-users`, version trop ancienne). Lecture seule.

- Un onglet par conteneur (icône baleine + nom). Il est identifié par le **nom** : si `docker compose up` recrée le
  conteneur, l'onglet continue et un séparateur « conteneur recréé » apparaît.
- Barre d'état : « Docker · running depuis 10:02 », « arrêté » ou « en attente de Docker ». *Charger plus
  d'historique* remonte ×10 plus loin (la copie locale des logs est reconstruite, la position est conservée).
- Session et fichiers récents retiennent `docker://<contexte>/<nom>` et se raccrochent au conteneur du même nom.
- Réglages (**Fichier › Configuration…**, section Docker ; pris en compte au prochain lancement sauf `enabled` et `initialTail`) :
  `"docker": { "enabled": true, "host": "tcp://127.0.0.1:2375", "initialTail": 5000, "spoolMaxMb": 256, "keepSpoolOnClose": false }`
  (`host` absent : `DOCKER_HOST`, puis le contexte Docker courant, puis le pipe de Docker Desktop).

### Signaler un bug / proposer une idée

**Aide › Signaler un bug / proposer une idée…** ouvre un panneau (type Bug ou Idée, titre, description, case
« Joindre la version et le système »). Le bouton **Ouvrir sur GitHub…** ouvre dans le navigateur la page
« New issue » du dépôt, pré-remplie (titre préfixé `[cbl-log]`, labels `cbl-log` + `bug`/`enhancement`) :
l'utilisateur relit et envoie l'issue avec son propre compte GitHub. L'application n'envoie rien elle-même et
n'embarque aucun jeton (NF-07) ; aucun chemin de fichier ni contenu de log n'est ajouté.

Anti-flood, en plus de celui de GitHub (compte et clic obligatoires) : 5 min minimum entre deux signalements,
3 par 24 h glissantes, et un même titre (casse et accents ignorés) refusé pendant 30 jours. L'historique est
dans `%APPDATA%\cbl-log\feedback.json`. Les labels passés dans l'URL ne s'appliquent que pour les comptes ayant
le droit de trier les issues du dépôt ; pour les autres, le préfixe `[cbl-log]` du titre permet de les retrouver.

Publier une version : poser un tag `cbl-log-vX.Y.Z` sur `main` et le pousser. Le job `release` du workflow
`cbl-log – CI` construit les deux exécutables (version issue du tag) et les attache à une release GitHub.
