export type Lang = 'fr' | 'en'
export type L10n = Record<Lang, string>

export interface AppEntry {
  id: string
  name: string
  stage: 'prono' | 'bbb' | 'cli' | 'tail' | 'forever' | 'scores' | 'tv'
  /** Generated poster (public/scenes/<id>.jpg) shown full-bleed behind the scene. Apps without one need an `art` in their scene component. */
  scene?: string
  /** width / height of `scene`. When set, scene overlays are anchored to the image (they stay on the same spot whatever the crop). */
  sceneRatio?: number
  /** Full-bleed scene theme. */
  theme: { bg: string; ink: string; punch: string; punchInk: string; font: string; dark: boolean }
  kind: L10n
  headline: Record<Lang, [string, string]> // [plain text (\n = extra smaller line), highlighted line]
  description: L10n
  tags: string[]
  links: { label: L10n; url: string }[]
  /** Work in progress: shows a labelled progress bar (value 0..1) instead of / next to the links. */
  progress?: { label: L10n; value: number }
}

// Single source of truth: add an entry here to add a scene.
export const apps: AppEntry[] = [
  {
    id: 'bienvenuebebe',
    name: 'BienvenueBébé',
    stage: 'bbb',
    scene: './scenes/bienvenuebebe.jpg',
    sceneRatio: 1488 / 716,
    theme: {
      bg: 'linear-gradient(160deg, #fde9ef 0%, #fbdde8 40%, #e9e4f8 100%)',
      ink: '#4a2b3a', punch: '#e193b3', punchInk: '#ffffff', dark: false,
      font: 'Fraunces,"Playfair Display",Georgia,serif',
    },
    kind: { fr: 'Web app · en ligne', en: 'Web app · live' },
    headline: { fr: ['Un bébé arrive.', 'La liste suit.'], en: ['A baby is coming.', 'The list follows.'] },
    description: {
      fr: 'Crée gratuitement ta liste de naissance et partage-la. Tes proches réservent les cadeaux en un clic, sans doublon, sans se marcher dessus.',
      en: 'Create your birth registry for free and share it. Family and friends reserve gifts in one click, no duplicates, no overlap.',
    },
    tags: ['React', 'TypeScript', 'FR · EN · DE'],
    links: [{ label: { fr: 'Créer ma liste', en: 'Create my list' }, url: 'https://bienvenuebebe.com' }],
  },
  {
    id: 'prono-core',
    name: 'Prono-core',
    stage: 'prono',
    scene: './scenes/prono-core.jpg',
    theme: {
      bg: 'radial-gradient(ellipse at 70% 30%, #1f7a4d 0%, #0d3b28 45%, #06170f 100%)',
      ink: '#ffffff', punch: '#FFD700', punchInk: '#0a1628', dark: true,
      font: '"Bebas Neue","Anton",Impact,"Arial Narrow",sans-serif',
    },
    kind: { fr: 'Web app · en ligne', en: 'Web app · live' },
    headline: { fr: ['Foot ou F1 entre potes :\nPas d’argent, pas de prise de tête…', 'Juste quelques gages !'], en: ['Football or F1 with friends:\nNo money, no hassle…', 'Just a few forfeits!'] },
    description: {
      fr: 'Crée ton groupe, devine les scores, grimpe au classement.',
      en: 'Create your group, guess the scores, climb the leaderboard.',
    },
    tags: ['React', 'Spring Boot', 'PostgreSQL'],
    links: [{ label: { fr: 'Jouer', en: 'Play' }, url: 'https://prono-core.top' }],
  },
  {
    id: 'cbl-scores',
    name: 'CBL Scores',
    stage: 'scores',
    theme: {
      bg: 'radial-gradient(ellipse at 70% 40%, #ffdf6b 0%, #ffce34 55%, #f7bb1c 100%)',
      ink: '#1b1a14', punch: '#0f6478', punchInk: '#ffffff', dark: false,
      font: '"Lilita One",Inter,system-ui,sans-serif',
    },
    kind: { fr: 'PWA · en ligne', en: 'PWA · live' },
    headline: { fr: ['Joue la partie.', 'L’appli compte les points.'], en: ['Play the game.', 'The app keeps score.'] },
    description: {
      fr: 'La feuille de scores de tes soirées jeux. Choisis ton jeu, note chaque manche : totaux et classement se font tout seuls, dans un décor propre à chaque jeu. Sans compte, même hors ligne.',
      en: 'The score sheet for your board game nights. Pick your game, note each round: totals and ranking take care of themselves, in a setting unique to each game. No account, works offline. Interface in French.',
    },
    tags: ['React', 'TypeScript', 'PWA'],
    links: [{ label: { fr: 'Noter une partie', en: 'Score a game' }, url: 'https://clementbrunel.github.io/scores/' }],
  },
  {
    id: 'cbl-log',
    name: 'cbl-log',
    stage: 'tail',
    theme: {
      bg: 'radial-gradient(ellipse at 25% 40%, #1e2b4a 0%, #0f172a 55%, #070b16 100%)',
      ink: '#e2e8f0', punch: '#22d3ee', punchInk: '#04222a', dark: true,
      font: 'Inter,"Segoe UI",system-ui,sans-serif',
    },
    kind: { fr: 'App Windows · v3.7', en: 'Windows app · v3.7' },
    headline: { fr: ['Tes logs en direct.', 'Sans perdre une ligne.'], en: ['Your logs, live.', 'Not a single line lost.'] },
    description: {
      fr: 'Le successeur moderne de BareTail : suit en temps réel des fichiers de toute taille et les logs de tes conteneurs Docker, encaisse les rolling sans trou, surligne par regex, filtre par niveau (même sur tes propres formats de log), et fusionne plusieurs fichiers dans une seule vue. Interface en français ou en anglais.',
      en: 'A modern successor to BareTail: tails files of any size and the logs of your Docker containers in real time, survives log rollovers without a gap, highlights with regex, filters by level (even on your own log formats), and merges several files into one view. Interface in English or French.',
    },
    tags: ['Electron', 'TypeScript', 'React'],
    links: [{ label: { fr: 'Télécharger pour Windows', en: 'Download for Windows' }, url: 'https://github.com/clementbrunel/my-ai-tools/releases?q=cbl-log&expanded=true' }],
  },
  {
    id: 'forever-companion',
    name: 'Forever Companion',
    stage: 'forever',
    theme: {
      bg: 'radial-gradient(ellipse at 70% 35%, #3b2a1a 0%, #1c140d 55%, #0b0806 100%)',
      ink: '#f3e6c8', punch: '#e2b857', punchInk: '#1b1610', dark: true,
      font: 'Cinzel,"Trajan Pro",Georgia,serif',
    },
    kind: { fr: 'PWA · compagnon de jeu', en: 'PWA · game companion' },
    headline: { fr: ['Ton carnet d’aventurier,', 'toujours dans ta poche.'], en: ['Your adventurer’s journal,', 'always in your pocket.'] },
    description: {
      fr: 'Le compagnon de WoW Forever : tier list des spés en donjon, calculateur de talents, carte des zones et des donjons selon ton niveau, et la fiche de tes personnages tirée de l’armurerie officielle.',
      en: 'The WoW Forever companion: dungeon tier list, talent calculator, zone and dungeon map for your level, and your characters’ sheets straight from the official armory.',
    },
    tags: ['React', 'PWA', 'Spring Boot'],
    links: [],
    progress: { label: { fr: 'Mise en ligne en préparation', en: 'Going live soon' }, value: 0.8 },
  },
  {
    id: 'cbl-media-droid',
    name: 'CBL Media Droid',
    stage: 'tv',
    theme: {
      bg: 'radial-gradient(ellipse at 70% 40%, #a4513a 0%, #6b2f22 50%, #351610 100%)',
      ink: '#fff1e4', punch: '#ffc857', punchInk: '#14171c', dark: true,
      font: 'Inter,"Segoe UI",system-ui,sans-serif',
    },
    kind: { fr: 'App Android TV · v1.0', en: 'Android TV app · v1.0' },
    headline: { fr: ['Branche ta clé USB.', 'Regarde tes photos.'], en: ['Plug in your USB drive.', 'Enjoy your photos.'] },
    description: {
      fr: 'Parcours ta clé à la télécommande, photos et vidéos en plein écran. Sans pub, sans compte, sans réglages, sans accès à Internet. Ta télé ne lit pas une vidéo ? VLC prend le relais, s’il est installé.',
      en: 'Browse your drive with the remote, photos and videos full screen. No ads, no account, no settings, no internet access. Your TV can’t play a video? VLC takes over, if installed. Interface in French.',
    },
    // minSdk 21 in cbl-media-droid/app/build.gradle.kts
    tags: ['Android TV 5.0+', 'Kotlin'],
    // numbered releases only: the cbl-media-droid-latest pre-release also serves unmerged PR builds
    links: [{ label: { fr: 'Télécharger pour Android TV', en: 'Download for Android TV' }, url: 'https://github.com/clementbrunel/my-ai-tools/releases?q=cbl-media-droid+prerelease%3Afalse&expanded=true' }],
  },
  {
    id: 'ai-env-manager',
    name: 'ai-env-manager',
    stage: 'cli',
    theme: {
      bg: 'linear-gradient(180deg, #0b0f0c 0%, #101a13 100%)',
      ink: '#d6f5df', punch: '#7dff9b', punchInk: '#06210f', dark: true,
      font: '"JetBrains Mono","Space Mono",ui-monospace,Menlo,monospace',
    },
    kind: { fr: 'CLI · bientôt open source', en: 'CLI · open source soon' },
    headline: { fr: ['Ton setup IA,', 'sous contrôle.'], en: ['Your AI setup,', 'under control.'] },
    description: {
      fr: 'Scanne, diagnostique et gère un projet Claude Code : serveurs MCP, contexte, hooks, mises à jour, catalogue d’outils, migration vers Mistral.',
      en: 'Scans, diagnoses and manages a Claude Code project: MCP servers, context, hooks, updates, tool catalogue, migration to Mistral.',
    },
    tags: ['TypeScript', 'Node', 'CLI'],
    // code will be published in a dedicated public repo (issue #352): no link to the monorepo until then
    links: [],
    progress: { label: { fr: 'Projet retardé', en: 'Project delayed' }, value: 0.6 },
  },
]

/** Optional dark poster behind the home title (public/scenes/hero.jpg). Keep it dark: the title is light on top of it. */
export const heroScene: string | undefined = './scenes/hero.jpg'
/** width / height of `heroScene`. */
export const heroSceneRatio = 1360 / 768

// Public profile links (from github.com/clementbrunel/clementbrunel).
export const profile = {
  name: 'Clément Brunel',
  linkedin: 'https://www.linkedin.com/in/c-brunel/',
  github: 'https://github.com/clementbrunel',
}
