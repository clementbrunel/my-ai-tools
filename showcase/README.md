# showcase

Page catalogue statique (FR/EN) qui présente mes apps : **BienvenueBébé**, **prono-core**, **cbl-log**, **ai-env-manager**, **Forever Companion**, **CBL Scores**, **CBL Media Droid**.
Inspirée de polymorph.club. Servie par GitHub Pages sur https://clementbrunel.github.io (le build reste agnostique : `base: './'`).

## Ajouter / modifier une app

Éditer le tableau `apps` dans [`src/apps.ts`](./src/apps.ts) (textes FR/EN, tags, liens, barre de progression « en cours »).
L'ordre du tableau est celui des scènes, des icônes de l'accueil et du dock. Le titre de la dernière page (« Sept projets.
Un développeur. ») suit automatiquement le nombre d'apps (`aboutTitle` dans `src/lib/ui.ts`).
Sur l'accueil, chaque icône a un emplacement de largeur fixe : un nom long passe sur deux lignes (aux espaces, aux tirets,
ou entre deux mots collés en camelCase grâce à une césure invisible, ex. « Bienvenue-Bébé » sur mobile). Chaque app a un thème de scène et, pour BienvenueBébé et prono-core,
une affiche générée par IA (`scene`) ; cbl-log (fenêtre de log en direct), ai-env-manager (terminal), Forever Companion (carte de niveau en parchemin), CBL Scores (feuille de scores) et CBL Media Droid (télé et télécommande) gardent une illustration dessinée.
Pour changer une affiche : déposer l'image dans `public/scenes/`, renseigner `scene` (et `sceneRatio` si du texte est posé dessus) dans `src/apps.ts`.

## Structure

CSS : chaque composant importe sa feuille voisine (`Foo.tsx` → `import './Foo.css'`), avec ses propres règles mobiles (`@media (max-width:820px)`, et `and (max-height:700px)` pour les petits téléphones). Les retouches d'une app sur le bloc texte commun (`.appname`, `h2`) sont dans `scenes/<App>Scene.css`. `styles.css` est importé en premier dans `main.tsx` pour que les feuilles des composants passent après.

```
src/
  apps.ts              catalogue (données) + liens du profil
  legal.ts             infos éditeur des mentions légales
  App.tsx              routage (#/, #/legal, #/<app>), langue, section active
  scenes/              une scène par app : PronoCoreScene, BienvenueBebeScene, CblLogScene, AiEnvManagerScene, ForeverScene, CblScoresScene, CblMediaDroidScene
    index.ts           registre `stage` → composant
    prono-core/        roue des gages : ForfeitWheel.tsx + WheelResult ; data.ts (gages, calcul du segment, textes)
    bienvenue-bebe/    carte posée sur l'affiche : RegistryOnCard.tsx + RegistryItem ; data.ts (cadeaux, textes)
    cbl-log/           démo cbl-log, un fichier par composant comme dans l'app :
      LiveTail.tsx     fenêtre (état, flux, Suivre / Pause) qui assemble les suivants
      TabBar, FilterField, LevelPills, LogLine, StatusBar
      view.ts          logique d'affichage sans React (filtres, repli des traces)
      data.ts          faux logs, onglets et textes (ajouter un onglet = une ligne dans `TABS`)
    forever/           carte « mon niveau » des Royaumes de l'Est (Forever Companion) : LevelMap.tsx (curseur, zones et donjons
                       à ta portée) ; data.ts (zones, niveaux WoW Forever, donjons, côte, textes) ; voronoi.ts (régions
                       calculées depuis les pastilles, découpées par la côte). Dessin maison : aucune image du jeu.
    cbl-media-droid/   télé pilotée par sa télécommande : Television.tsx (état, clavier) + Screen, Remote, Picture (photos dessinées) ;
                       browser.ts (touches, sans React) ; data.ts (fichiers fictifs, textes)
    cbl-scores/        aperçu de feuille de scores (une partie d'exemple, un bouton) : ScoreSheet.tsx ; data.ts (partie, joueurs, textes,
                       jeux pris en charge : une ligne dans `GAMES` + la vignette `public/scenes/cbl-scores/<id>.webp`) ;
                       art.tsx (dessins repris de board-scores)
    ai-env-manager/    démo terminal : Terminal.tsx (état, défilement) + TermOutput, CommandButtons ; data.ts (scan, commandes, textes)
  fonts.ts             polices auto-hébergées (@fontsource, latin, graisses utilisées) — aucun appel à Google Fonts
  components/          SceneFrame (cadre commun) + SceneCopy (bloc texte), Hero, About, Dock (barre de nav), Legal, AppIcon, ProgressBar
  lib/                 scroll.ts (progression + fondu), nav.ts (hash, scène active), ui.ts (textes, langue, scroll doux)
  styles.css           socle commun seulement : tokens (couleurs, polices), reset, sections de scroll (.scene / .sticky), reduced-motion
```

Nouvelle app : entrée dans `apps.ts` + un composant dans `scenes/` (basé sur `SceneFrame`, son widget dans un dossier `scenes/<app>/` : `data.ts` + un fichier par composant ; `art` pour une illustration dessinée, `overlay` pour du texte posé sur une affiche) + une ligne dans `scenes/index.ts`.

## Liens directs vers une scène

Chaque scène a une URL partageable : `https://clementbrunel.github.io/#/<id>` avec `<id>` = `id` de l'app dans `apps.ts`
(`#/bienvenuebebe`, `#/prono-core`, `#/cbl-log`, `#/ai-env-manager`, `#/forever-companion`, `#/cbl-scores`, `#/cbl-media-droid`). L'ancien format `#<id>` reste accepté.
L'adresse suit le scroll (sans polluer l'historique) : copier l'URL du navigateur partage donc toujours la scène affichée.
Le titre de l'onglet suit aussi. Limite : le fragment `#` n'est pas lu par les robots, l'aperçu (Open Graph) reste celui de l'accueil.
Logique dans `src/lib/nav.ts` (`useSceneLinks`). Une nouvelle app dans `apps.ts` a son lien automatiquement.

## Page d'accueil

Thème sombre (titre « CLÉMENT / BRUNEL » en majuscules, contour sur le nom). Pour ajouter une image sombre en fond,
déposer `public/scenes/hero.jpg` et renseigner `heroScene` dans `src/apps.ts`.

## Commandes

```bash
npm install
npm run dev     # dev server
npm run build   # → dist/ (statique, à déposer n'importe où)
```

## Déploiement (GitHub Pages)

Les sources restent ici ; le workflow [`showcase-deploy.yml`](../.github/workflows/showcase-deploy.yml) build le site
(`npm ci && npm run build`) et pousse **uniquement `showcase/dist`** vers le dépôt public
`clementbrunel/clementbrunel.github.io`, servi à la racine par GitHub Pages.
Déclenchement : push sur `main` touchant `showcase/**`, ou manuellement (`workflow_dispatch`).

Mise en place (une seule fois) :

1. Créer le dépôt public `clementbrunel/clementbrunel.github.io`, avec un premier commit sur `main`,
   puis *Settings → Pages → Deploy from a branch → `main` / `(root)`*.
2. Générer une clé : `ssh-keygen -t ed25519 -N "" -C showcase-deploy -f deploy_key`.
3. Ajouter `deploy_key.pub` en *Deploy key* (avec accès en écriture) du dépôt Pages.
4. Ajouter le contenu de `deploy_key` comme secret `PAGES_DEPLOY_KEY` de `my-ai-tools`, puis supprimer les deux fichiers locaux.

Domaine personnalisé plus tard : ajouter un fichier `CNAME` dans `public/` (il sera copié dans `dist/`).
