# Installer CBL Media Droid sur une télé ou une box Android

Pas besoin de PC. L'appli n'est pas sur le Play Store : on installe directement son fichier APK.

**Lien de téléchargement (toujours la dernière version) :**

```
https://github.com/clementbrunel/my-ai-tools/releases/download/cbl-media-droid-latest/cbl-media-droid-android-5-et-plus.apk
```

**Android 13 ou plus récent :** cette autre version devrait éviter l'avertissement « conçue pour une ancienne version
d'Android ». En échange, il faut [autoriser l'accès à tous les fichiers](#premier-lancement) dans les réglages.

```
https://github.com/clementbrunel/my-ai-tools/releases/download/cbl-media-droid-latest/cbl-media-droid-android-13-et-plus.apk
```

En cas de doute, prenez le premier lien : il marche partout. Les deux versions se remplacent l'une l'autre.

Il faut Android 5.0 ou plus récent, sur Android TV, Google TV ou une box Android. Les télés Samsung (Tizen) et LG (webOS)
ne sont pas des télés Android.

Choisissez l'une des trois méthodes. Les noms des menus varient un peu selon la marque.

## Méthode 1 : avec une clé USB

La plus simple si votre téléphone accepte une clé USB (USB-C ou adaptateur).

1. Sur le téléphone, ouvrez le lien ci-dessus et téléchargez `cbl-media-droid-android-5-et-plus.apk`.
2. Branchez la clé sur le téléphone et copiez-y le fichier avec l'appli Fichiers.
3. Branchez la clé sur la télé.
4. Sur la télé, ouvrez un gestionnaire de fichiers. S'il n'y en a pas, installez-en un depuis le Play Store.
5. Ouvrez `cbl-media-droid-android-5-et-plus.apk` sur la clé, [autorisez l'installation](#autoriser-linstallation) si la télé le demande,
   puis choisissez **Installer**.

## Méthode 2 : directement depuis la télé

1. Sur la télé, installez **Downloader** (par AFTVnews) depuis le Play Store.
2. Ouvrez-le et saisissez le lien ci-dessus. La télécommande de l'appli Google TV sur téléphone permet
   d'écrire avec le clavier du téléphone, et donc de coller le lien.
3. À la fin du téléchargement, choisissez **Install**, puis
   [autorisez l'installation](#autoriser-linstallation) si la télé le demande.

## Méthode 3 : envoyer le fichier du téléphone à la télé

1. Installez **Send files to TV** sur le téléphone **et** sur la télé, tous deux sur le même Wi-Fi.
2. Sur le téléphone, téléchargez l'APK avec le lien ci-dessus.
3. Ouvrez l'appli sur la télé (**Receive**), puis sur le téléphone (**Send**) et choisissez `cbl-media-droid-android-5-et-plus.apk`.
4. Sur la télé, ouvrez le fichier reçu et installez-le. Un gestionnaire de fichiers peut être nécessaire.

## Autoriser l'installation

La première fois, Android bloque les applis qui ne viennent pas du Play Store. Il faut donner l'autorisation à l'appli
qui ouvre l'APK (Downloader ou le gestionnaire de fichiers) :

- en général, la télé propose elle-même d'ouvrir le bon réglage ;
- sinon : **Paramètres > Applications > Sécurité et restrictions > Sources inconnues**,
  ou **Paramètres > Applications > Accès spécial > Installer des applis inconnues** ;
- si ce réglage n'apparaît pas : **Paramètres > Système > À propos**, puis 7 appuis sur OK sur
  **Build de l'OS Android TV**, et revenez au réglage.

Play Protect peut avertir que l'appli est inconnue ou prévue pour une ancienne version d'Android. C'est attendu : la version du
premier lien vise exprès une ancienne version pour pouvoir lire les clés USB sur toutes les télés. Ouvrez les détails du message pour
l'installer quand même.
Google durcit progressivement ces installations : une télé récente peut demander des étapes en plus.

## Premier lancement

1. Branchez la clé ou le disque, puis ouvrez **CBL Media Droid**.
2. Acceptez l'accès aux fichiers. Les versions récentes d'Android posent la question en plusieurs fois.
   Avec la version Android 13 et plus, choisissez **Autoriser**, activez l'accès pour **CBL Media Droid**, puis
   faites **Retour**.
3. S'il n'y a qu'un disque, il s'ouvre tout seul.

| Touche | Dans les dossiers | Sur une photo | Sur une vidéo |
|---|---|---|---|
| Flèches | se déplacer | gauche/droite : précédente/suivante | précédente/suivante, ou ±10 s pendant la lecture |
| OK | ouvrir | afficher le nom | lire, mettre en pause |
| Retour | dossier parent | revenir au dossier | arrêter, puis revenir au dossier |

## Mettre à jour

Refaites l'installation avec le même lien : la nouvelle version remplace l'ancienne.

## En cas de problème

- **« Aucune clé ni disque USB détecté »** : débranchez et rebranchez la clé. Si rien ne change, choisissez
  **Ma clé n'apparaît pas** (proposé à partir d'Android 11) et autorisez l'accès à tous les fichiers.
- **« La télé ne sait pas lire son format »** : le disque est probablement en NTFS ou dans un format Mac. Copiez vos photos
  sur un disque en exFAT ou FAT32. Attention, reformater un disque efface son contenu.
- **« Cette télé ne sait pas lire cette vidéo »** : l'appli utilise le lecteur de la télé, qui ne connaît pas tous les formats.
  Installez **VLC** sur la télé depuis le Play Store : l'appli l'ouvrira toute seule pour ces vidéos. **Retour** ramène à
  l'appli.
  Les lignes en dessous indiquent les formats de l'image et du son, et celui que la télé ne gère pas. Pour signaler un
  problème, une photo de cet écran suffit.
- **« La télé n'arrive pas à lire ce fichier sur le disque »** : ce n'est pas une question de format. Rebranchez le disque,
  ou recopiez la vidéo.
- **Une photo HEIC ne s'affiche pas** : il faut Android 9 ou plus récent.
