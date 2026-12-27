# cbl-media-droid

Minimal Android TV photo/video browser for USB drives (Kotlin, no library). See `README.md`; installation guide in
French in `INSTALLATION.md`.

```bash
./gradlew testUniversalReleaseUnitTest lintUniversalRelease lintRecentRelease assembleRelease   # needs the Android SDK
```

- Claude Code cloud sessions cannot reach dl.google.com by default: push and let the `cbl-media-droid – CI` workflow build.
- Keep it minimal: no settings, no library, no network permission.
- Two builds: do not raise the `targetSdk` of `universal` above 29, Android TV 11 and 12 could no longer read USB drives.
  `recent` (Android 13+) targets a newer version to avoid the installation warning (see README).
- A video that the TV cannot play goes to VLC when it is installed. Do not bundle decoders.
- Every action must work with the remote alone: arrows, OK, Back.
- UI text is French, in `res/values/strings.xml`. When it changes, update `smoke/smoke.sh` and `INSTALLATION.md`.
- `preview/` is a web reproduction of the screens, shown in the « CBL Media Droid — aperçu » artifact (skill `main-preview`).
  Texts, colours, sizes and icons are read from `res/`; when the keys or screens change in the Kotlin code, change
  `preview/template.html` in the same PR.
- The signing key is the `CBL_MEDIA_DROID_SIGNING` repository secret (see README). Never commit or print it; if it changes,
  the app has to be uninstalled before the next update.
