# cbl-media-droid

**CBL Media Droid**: a deliberately minimal Android TV app. Plug in a USB drive, browse its folders with the remote, look at the
photos and videos full screen. No account, no library, no settings, no network access.

**[Installer l'appli sur une télé ou une box (guide en français)](./INSTALLATION.md)**

## How it works

- Kotlin on the plain Android framework, without any other library. Android 5.0 (API 21) and later.
- `BrowserActivity` lists the drives, then folders as a grid. `ViewerActivity` shows photos and videos full screen.
- `Storage.kt` finds the drives, `MediaFiles.kt` lists and sorts files, `Images.kt` decodes them at display size.
- `VideoPlayer.kt` plays videos with the TV's own player, so the supported formats depend on the TV.

### Why targetSdk 29

Android TV 11 and 12 have no "all files access" screen, which apps targeting API 30+ need to read a USB drive by path.
Targeting 29 with `requestLegacyExternalStorage` works with the ordinary file permission on every version. The cost: the app
cannot be published on the Play Store as is, and Play Protect shows a warning at installation when the device runs an
Android more than two versions newer (12L and later).

Targeting 35 with the media permissions was tried (PR 664). Listing a folder by path then only returns the files that Android
has already indexed: photos can be missing, without any error.

## Build

GitHub Actions does it (`.github/workflows/cbl-media-droid.yml`), no local setup needed:

1. unit tests, lint and the signed release APK;
2. `smoke/smoke.sh`: the APK driven with remote-control keys on Android TV 9, 11, 14 and 16 emulators, and on Android 17
   (phone image, there is none for TV yet), with a simulated USB drive. Screenshots are kept as `screenshots-api*` artifacts;
3. the APK is published in the `cbl-media-droid-latest` pre-release, always at the same address. Pull request builds are published
   there too, so that a change can be tried on the TV before it is merged.

Locally, with the Android SDK: `./gradlew testReleaseUnitTest assembleRelease`.

### Signing key

Android only installs an update over an app signed with the same key. The key is in the `CBL_MEDIA_DROID_SIGNING` repository
secret: one line, `password:base64`, where the second part is a PKCS12 keystore (alias `cbl-media-droid`, same password for
the store and the key). Without the secret, the APK is signed with a debug key and is not published.
