# cbl-media-droid

Minimal Android TV photo/video browser for USB drives (Kotlin, no library). See `README.md`; installation guide in
French in `INSTALLATION.md`.

```bash
./gradlew testReleaseUnitTest lintRelease assembleRelease   # needs the Android SDK
```

- Claude Code cloud sessions cannot reach dl.google.com by default: push and let the `cbl-media-droid – CI` workflow build.
- Keep it minimal: no settings, no library, no network permission.
- Do not raise `targetSdk` above 29: Android TV 11 and 12 could no longer read USB drives (see README).
- Every action must work with the remote alone: arrows, OK, Back.
- UI text is French, in `res/values/strings.xml`. When it changes, update `smoke/smoke.sh` and `INSTALLATION.md`.
- Do not replace `sideload.keystore`: installed copies could no longer be updated.
