# cbl-media-droid

**CBL Media Droid**: a deliberately minimal Android TV app. Plug in a USB drive, browse its folders with the remote, look at the
photos and videos full screen. No account, no library, no settings, no network access.

**[Installer l'appli sur une télé ou une box (guide en français)](./INSTALLATION.md)**

## How it works

- Kotlin on the plain Android framework, without any other library. Android 5.0 (API 21) and later.
- `BrowserActivity` lists the drives, then folders as a grid. `ViewerActivity` shows photos and videos full screen.
- `Storage.kt` finds the drives, `MediaFiles.kt` lists and sorts files, `Images.kt` decodes them at display size.
- `VideoPlayer.kt` plays videos with the TV's own player, so the supported formats depend on the TV.
- `VideoReport.kt` explains why a video does not play: formats of the picture and sound, and which one the TV cannot decode.
- `Vlc.kt` then opens the video in VLC when it is installed, through a content provider that only VLC can read.

### Two builds

| Build | APK | Android | targetSdk | Reads the drives with |
|---|---|---|---|---|
| `universal` | `cbl-media-droid.apk` | 5.0 and later | 29 | the ordinary file permission |
| `recent` | `cbl-media-droid-android13.apk` | 13 and later | 35 | the "all files access" setting |

They are the same app (package, key and version code): one installs over the other.

- Android TV 11 and 12 have no "all files access" screen, which apps targeting API 30+ need to read a USB drive by path.
  Targeting 29 with `requestLegacyExternalStorage` works with the ordinary file permission on every version. The cost: no
  Play Store as is, and a Play Protect warning at installation on an Android more than two versions newer than the target.
- `recent` exists to avoid that warning. Raise its `targetSdk` when Android moves on. Going above 35 also requires handling
  edge-to-edge display and the new Back key callback.
- The media permissions (`READ_MEDIA_*`) are not enough: listing a folder by path then only returns the files that Android
  has already indexed, so photos can be missing without any error (tried in PR 664).

## Build

GitHub Actions does it (`.github/workflows/cbl-media-droid.yml`), no local setup needed:

1. unit tests, lint and the two signed release APKs;
2. `smoke/smoke.sh`: the APKs driven with remote-control keys, with a simulated USB drive: `universal` on Android TV 9, 11,
   14 and 16, `recent` on Android TV 13 and 16, both on Android 17 (phone image, there is none for TV yet). Screenshots are kept as `screenshots-*` artifacts;
3. the APKs are published in the `cbl-media-droid-latest` pre-release, always at the same addresses. Pull request builds are published
   there too, so that a change can be tried on the TV before it is merged.

### Numbered versions

A `cbl-media-droid-vX.Y.Z` tag (skill `release-tool`) goes through the same build and tests, then publishes the two APKs in
their own release, with the matching section of `CHANGELOG.md` as notes. The build fails when that section is missing or when
`versionName` differs from the tag. The same APKs also replace the rolling ones: the version code is the build number, and
Android refuses to install an older one.

Locally, with the Android SDK: `./gradlew testUniversalReleaseUnitTest assembleRelease`.

### Signing key

Android only installs an update over an app signed with the same key. The key is in the `CBL_MEDIA_DROID_SIGNING` repository
secret: one line, `password:base64`, where the second part is a PKCS12 keystore (alias `cbl-media-droid`, same password for
the store and the key). Without the secret, the APK is signed with a debug key and is not published.
