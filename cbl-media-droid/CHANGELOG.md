# Changelog — cbl-media-droid

Nouveautés visibles par l'utilisateur, une section par version publiée (la plus récente en haut).
La section `## [X.Y.Z]` est reprise telle quelle comme notes de la release GitHub `cbl-media-droid-vX.Y.Z` :
rédigez-la pour un utilisateur (pas de noms de branches, de PR ni de tâches internes).

## [1.0.1] — 2026-12-29

Corrections après une relecture complète de l'appli.

- **Avancer dans un film** : le saut de 10 secondes arrive au bon endroit. Il pouvait rester sur place ou revenir en arrière. (Android 8 et plus.)
- **Photos en miroir** : certains selfies s'affichaient à l'envers ou couchés, ils sont maintenant dans le bon sens.
- **Touches lecture et pause séparées** : un deuxième appui sur pause ne relance plus la vidéo.
- **Écran tactile** : en revenant d'un sous-dossier, on retrouve sa place dans la liste.
- **Vidéos de plus d'une heure** : la durée s'affiche en heures, par exemple 1:04:05.
- **Noms de fichiers plus clairs** : `cbl-media-droid-android-5-et-plus.apk` marche partout, `cbl-media-droid-android-13-et-plus.apk` évite l'avertissement d'installation sur les appareils récents.

## [1.0.0] — 2026-12-29

Première version.

- **Dossiers de la clé USB** : parcourez les photos et vidéos d'une clé ou d'un disque USB à la télécommande, avec des vignettes.
- **Photos en plein écran** : affichées dans le bon sens, gauche et droite pour passer de l'une à l'autre, OK pour afficher le nom.
- **Vidéos** : lecture, pause et sauts de 10 secondes.
- **VLC en secours** : une vidéo que la télé ne sait pas lire s'ouvre toute seule dans VLC, s'il est installé. Sinon, l'écran explique ce qui bloque.
- **Deux fichiers au choix** : `cbl-media-droid.apk` marche partout, à partir d'Android 5.0. `cbl-media-droid-android13.apk` est prévu pour Android 13 et plus, afin d'éviter l'avertissement « conçue pour une ancienne version d'Android ».
- **Rien de superflu** : pas de compte, pas de réglages, pas d'accès à Internet.
