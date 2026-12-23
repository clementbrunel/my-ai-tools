# Changelog — cbl-log

Nouveautés visibles par l'utilisateur, une section par version publiée (la plus récente en haut).
La section `## [X.Y.Z]` est reprise telle quelle comme notes de la release GitHub `cbl-log-vX.Y.Z`
et affichée dans la fenêtre « Mise à jour disponible » de l'application : rédigez-la pour un
utilisateur (pas de noms de branches, de PR ni de tâches internes).

## [3.6.1] — 2026-12-23

- **Suivi de la fin du fichier** : le bouton « Suivre » (ou la touche Fin) ramène toujours en bas du log, même quand du texte est sélectionné. Sélectionner du texte met le suivi en pause, et le bouton l'indique au lieu de rester allumé sans effet.
- **Nom d'onglet conservé** : un onglet renommé garde son nom dans « Fichiers récents », avec le chemin à côté, et le retrouve quand vous rouvrez le fichier.
- **Changement de filtre plus net** : un indicateur de chargement s'affiche pendant l'application d'un filtre, d'un niveau ou d'une recherche, au lieu d'un affichage qui clignote.
- **Boutons de niveaux plus clairs** : l'infobulle de chaque niveau dit si ses lignes sont affichées ou masquées, et ce que fait un clic.

## [3.6.0] — 2026-12-03

- **Niveaux de log pour vos propres formats** : quand le format d'un log n'est pas reconnu, un point rouge sur le bouton des profils le signale et un clic sur un niveau grisé ouvre un assistant en 3 étapes : cliquez sur le niveau dans une ligne du fichier, associez chaque niveau trouvé à un niveau cbl-log, nommez le format. Le format est enregistré, lié au profil de l'onglet et pris en compte aussitôt, sans redémarrer.
- **Éditeur de règles réorganisé** : deux onglets « Profil » et « Surlignage ». L'onglet Profil sépare le choix du profil utilisé par l'onglet de ses propres réglages (nouveau, export, import) et présente les formats associés sous forme d'une grille de boutons à cocher.
- **Sélection de texte fiable sur de gros blocs** : en sélectionnant au-delà de l'écran, le début de la sélection n'est plus perdu. Glisser avec défilement automatique, double-clic pour un mot, triple-clic pour une ligne, Maj+clic pour étendre ; Ctrl+C copie, Ctrl+Maj+C copie avec les numéros de ligne.
- **Position de lecture conservée** : changer le filtre de niveaux ou replier les stack traces sur un gros fichier garde la ligne que vous lisiez au lieu de sauter en fin de fichier.

## [3.5.0] — 2026-11-30

- **Réorganiser les onglets** : glissez un onglet pour le déplacer dans la barre ; une barre bleue montre où il va se placer. L'ordre est conservé à la réouverture, et l'onglet « Tout » reste à droite.
- **Bouton « + »** : quand Docker est activé, il propose « Fichier local… » ou « Conteneur Docker… », comme l'écran d'accueil.

## [3.4.0] — 2026-11-25

- **Fichier sur un partage réseau** : suivi renforcé pour un log situé sur `\\serveur\...` : reprise après une mise en veille du PC et meilleure tenue quand le fichier tourne très souvent.
- **Interface en anglais** : nouveau réglage « Langue » (Système / Français / English) ; menus, fenêtres, notifications et messages suivent la langue choisie.
- **Configuration plus claire** : 6 sections avec une liste à gauche, une ligne d'explication par réglage, et des listes déroulantes pour la police et la taille du texte des logs.
- **Affichage des logs** : choix de la police et de la taille du texte, numéros de ligne affichables ou masqués.
- **Nouveaux onglets** : réglages par défaut (suivre la fin du fichier, replier les stack traces, niveaux affichés) et choix de rouvrir ou non les onglets au démarrage.
- **Onglets** : clic droit pour renommer, fermer les autres, fermer à droite ou tout fermer, avec une confirmation (« Ne plus demander »).
- **Historique des recherches** : flèche bas ou bouton horloge dans la barre de recherche pour retrouver les recherches précédentes, avec leurs options ; la taille de l'historique est réglable.
- **Notifications Windows** : une règle de surlignage « notifier » déclenche une notification quand une ligne correspondante arrive dans un fichier suivi (regroupées, et seulement si l'onglet n'est pas déjà sous les yeux) ; un clic montre la ligne.
- **Explorateur Windows** : « Ouvrir avec cbl-log » dans le menu contextuel des fichiers, réglable dans la Configuration.
- **Canal de mise à jour Bêta** : réglable dans la Configuration, pour essayer les versions de test avant tout le monde.

## [3.3.0] — 2026-11-23

- **Repères de recherche** : les occurrences de la recherche apparaissent sous forme de repères sur la barre de défilement (onglet fichier et onglet « Tout »), pour repérer d'un coup d'œil où elles se trouvent dans le log.
- **Fenêtre Configuration** (Fichier › Configuration…) : tous les réglages s'éditent dans l'application, soit via un formulaire documenté (explication, valeur par défaut, recherche, « Rétablir »), soit en JSON brut avec validation en direct. Ctrl+S enregistre ; un texte invalide n'est jamais écrit.
- **Recherche et filtre plus robustes** : si le fichier est momentanément illisible (par exemple au réveil du PC), la recherche et le filtre réessaient automatiquement au lieu de rester bloqués sur « Recherche impossible ».

## [3.2.0] — 2026-11-03

- **Écran d'accueil** : au démarrage, de grandes cartes « Fichier » et « Docker » (avec la vraie icône Docker) permettent d'ouvrir un log en un clic ; les icônes fichier / Docker se retrouvent aussi dans « Fichiers récents » et dans le menu.
- **Sélection de texte et clic droit** : on peut sélectionner du texte dans les lignes de log, puis, par clic droit, le rechercher, l'inclure au filtre ou l'exclure.
- **Raccourcis clavier** : une nouvelle fenêtre présente tous les raccourcis sous forme de cartes visuelles, avec un champ pour filtrer.
- **Affichage** : menu Affichage en français, indicateur de zoom, zoom avec Ctrl+molette ; les outils de développement sont accessibles depuis le menu Aide.

## [3.1.1] — 2026-11-03

- **Filtre** : une pastille de filtre très longue ne masque plus son bouton « × » ; le texte est tronqué avec « … » et la pastille reste supprimable.
- **Profils de logs** : nouveaux profils Log4j2, WebSphere Liberty (`messages.log`, JSON) et lignes JSON.

## [3.1.0] — 2026-11-02

- **Notes de version dans l'application** : le menu Aide propose « Notes de version… », qui s'ouvre sur la version installée ; les boutons Plus ancienne / Plus récente (ou les flèches ←/→) font défiler l'historique. Les notes sont embarquées : elles restent consultables hors-ligne et après chaque mise à jour.
- **Mise à jour dans l'application** : l'offre de mise à jour, la progression du téléchargement, les erreurs et le message « à jour » s'affichent dans une fenêtre aux couleurs de l'application, au lieu des boîtes de dialogue Windows.
- Fenêtres (mise à jour, notes de version, signalement d'un bug, éditeur de règles) et boutons harmonisés : même apparence en thème clair et sombre, fermeture par Échap ou clic à l'extérieur.
- **Suivi en direct** : fin du scintillement en bas de l'écran quand un log défile vite en mode tail (les nouvelles lignes n'apparaissent plus vides avant d'être remplies).

## [3.0.0] — 2026-11-02

- **Conteneurs Docker** : un nouveau panneau (Ctrl+Maj+D) liste les conteneurs de Docker Desktop ; un double-clic ouvre ses logs dans un onglet, suivis en direct. Le suivi reprend après l'arrêt ou le redémarrage du conteneur ou de Docker Desktop, et un conteneur recréé (`docker compose up`) reste dans le même onglet, avec un séparateur. « Charger plus d'historique » remonte plus loin. La copie locale des logs est plafonnée (256 Mo par défaut, réglable) et supprimée à la fermeture de l'onglet.
- **Onglet « Tout »** : les fichiers ouverts sont entrelacés par horodatage, chacun avec sa couleur et une case pour l'afficher ou le masquer ; recherche, filtre et navigation fonctionnent dedans, et il suit les fichiers en direct. Il s'ouvre immédiatement sur les dernières lignes (une fenêtre de temps commune à tous les fichiers) ; « Charger plus d'historique » remonte plus loin, jusqu'à tout l'historique. L'onglet est épinglé à droite de la barre d'onglets.
- **Aller à une heure** : Ctrl+G accepte désormais une heure (`10:02`, `2026-10-14 10:02:11`) en plus d'un numéro de ligne.
- Les fichiers archivés par la rotation du dossier sont chargés avant le fichier courant ; la recherche et le filtre couvrent tout le flux, archives comprises, et celles-ci restent lisibles même nombreuses.
- L'affichage suit les fichiers en cours d'écriture environ deux fois plus vite (≈ 60 ms au lieu de ≈ 150 ms en médiane).
- Un indicateur de chargement apparaît pour les opérations qui durent plus d'une demi-seconde (ouverture, fusion de l'onglet « Tout », recherche, filtre).
- Corrections : le suivi reprend après une mise en veille de Windows ; les couleurs de niveau sont conservées dans la vue filtrée avec un filtre texte seul.

## [2.1.0] — 2026-10-22

- Clic droit sur le chemin du fichier : ouvrir le dossier, afficher dans l'explorateur, copier le chemin.
- Les onglets peuvent être renommés ; les noms sont conservés d'une session à l'autre.
- Export / import d'un profil de surlignage pour le partager entre collègues.
- Nouveau panneau Aide > Signaler un bug / proposer une idée.
- Mise à jour : la fenêtre n'affiche plus que les nouveautés, et cbl-log re-vérifie les mises à jour toutes les heures (plus seulement au démarrage).
- Installeur plus léger (seules les langues fr / en-US sont conservées).

## [2.0.0] — 2026-10-20

- Nouvelle interface façon Windows 11 : barre d'onglets, barre de commandes et barre d'état redessinées.
- Les filtres passent à la ligne quand ils manquent de place ; l'encodage est affiché à côté du chemin ; Pause / Suivre restent en bas à droite.
- Les règles de surlignage se réordonnent par glisser-déposer.
- Écran de démarrage et fenêtre « À propos ».
- Nouvelle icône, claire ou sombre selon le thème de Windows.

## [1.1.0] — 2026-10-19

- Mise à jour intégrée : cbl-log signale les nouvelles versions et les installe lui-même (Aide > Rechercher une mise à jour).

## [1.0.1] — 2026-10-19

- Correction : les lignes vides n'apparaissent plus soulignées en bleu dans la vue filtrée.

## [1.0.0] — 2026-10-19

- Première version publique.
