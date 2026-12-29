#!/usr/bin/env bash
# Drives the real APK with remote-control keys on an Android TV emulator, with a simulated USB drive.
# Usage: smoke.sh <apk> <screenshot folder> [all-files]. With all-files, access is given in the system settings.
# Expects a booted emulator as the only adb device.
set -euo pipefail

apk=$1
out=$2
access=${3:-dialog}
here=$(cd "$(dirname "$0")" && pwd)
app=fr.cbrunel.mediadroid
sdk=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
mkdir -p "$out"

shot() { timeout 30 adb exec-out screencap -p > "$out/api$sdk-$1.png"; }
key() { for k in "$@"; do adb shell input keyevent "KEYCODE_$k"; sleep 1; done; }
screen() { timeout 30 adb shell uiautomator dump /data/local/tmp/ui.xml > /dev/null 2>&1; adb shell cat /data/local/tmp/ui.xml; }

fail() {
    echo "FAILED (API $sdk): $1"
    shot failure || true
    screen || true
    adb logcat -d -s VideoPlayer NuPlayer NuPlayerDecoder MediaCodec CCodec GenericSource | tail -60 | cut -c1-300 || true
    adb logcat -d -t 400 '*:I' | grep -vE 'uiautomator|AndroidRuntime.*(START|VM)' | cut -c1-300 || true
    exit 1
}

# Waits until the text is on screen.
expect() {
    for _ in $(seq 15); do
        if screen | grep -qF "$1"; then echo "ok: $1"; return; fi
        sleep 1
    done
    fail "« $1 » is not on screen"
}

# The same with a regular expression.
expect_match() {
    for _ in $(seq 5); do
        if screen | grep -oE "$1"; then return; fi
        sleep 1
    done
    fail "« $1 » is not on screen"
}

# Taps the element whose text or id matches the expression.
tap() {
    local bounds
    bounds=$(screen | grep -oE "<node[^>]*($1)[^>]*>" | head -1 | grep -oE 'bounds="[^"]*"' | grep -oE '[0-9]+' | tr '\n' ' ')
    [ -n "$bounds" ] || return 1
    read -r x1 y1 x2 y2 <<< "$bounds"
    adb shell input tap $(((x1 + x2) / 2)) $(((y1 + y2) / 2))
}

adb root > /dev/null || true
sleep 3
adb wait-for-device
adb shell settings put global window_animation_scale 0

echo "--- Simulated USB drive"
# A freshly booted emulator may take a while to answer: ask again until the disk, then its volume, are there.
disk=
for _ in $(seq 20); do
    adb shell sm set-virtual-disk true || true
    sleep 3
    disk=$(adb shell sm list-disks | tr -d '\r' | head -1) || true
    [ -z "$disk" ] || break
done
[ -n "$disk" ] || fail "no virtual disk"
adb shell sm partition "$disk" public
volume=
for _ in $(seq 20); do
    sleep 3
    volume=$(adb shell sm list-volumes public | tr -d '\r' | awk '$2 == "mounted" {print $3}' | head -1) || true
    [ -z "$volume" ] || break
done
adb shell sm list-volumes all
[ -n "$volume" ] || fail "the virtual disk is not mounted"
adb shell ls -l /storage
# Without root (Android 11 image), only the path that apps use is open.
root=/mnt/media_rw/$volume
adb shell "test -w $root" || root=/storage/$volume
adb shell mkdir -p "$root/Vacances" "$root/Vide"
# adb cannot push straight to a FAT drive: it sets owners, which FAT does not have.
adb push "$here/fixtures" /data/local/tmp/ > /dev/null
adb shell "cp /data/local/tmp/fixtures/* $root/Vacances/ && cp '/data/local/tmp/fixtures/photo 1.jpg' $root/accueil.jpg"
adb push "$here/unplayable" /data/local/tmp/ > /dev/null
adb shell "mkdir -p '$root/Videos HS' && cp /data/local/tmp/unplayable/* '$root/Videos HS/'"
adb shell ls -lR "$root"

echo "--- First start: the permission is asked"
# Images with Play Protect would otherwise wait for an answer about an unknown app.
adb shell settings put global verifier_verify_adb_installs 0
adb shell settings put global package_verifier_enable 0
timeout 120 adb install -r "$apk" || fail "the APK does not install"
adb logcat -c
adb shell am start -W -a android.intent.action.MAIN -c android.intent.category.LEANBACK_LAUNCHER -n "$app/.BrowserActivity"
sleep 4
shot 1-permission
if [ "$access" = all-files ]; then
    expect "Autoriser"
    # A phone starts in touch mode, where the first key press is swallowed. On a TV, this one does nothing.
    key DPAD_LEFT DPAD_CENTER
    expect "Allow access to manage all files"
    shot 1-settings
    if screen | grep -q com.android.tv.settings; then
        # The TV lists all apps, in no fixed order: go down to this one.
        sleep 3
        for _ in $(seq 10); do
            selected=$(screen | sed 's/.*focused="true"//' | grep -oE 'text="[^"]+"' | head -1) || true
            [ "$selected" != 'text="CBL Media Droid"' ] || break
            key DPAD_DOWN
        done
        [ "$selected" = 'text="CBL Media Droid"' ] || fail "the app is not in the list"
        key DPAD_CENTER
    else
        tap 'text="Allow access to manage all files"'
    fi
    sleep 1
    shot 1-settings-after
    adb shell appops get "$app" MANAGE_EXTERNAL_STORAGE | grep -q allow || fail "the access is not given"
    key BACK
else
    tap 'permission_allow_button|permission_allow_all_button|text="(Allow|ALLOW|Allow all)"' || fail "no permission dialog"
fi
sleep 2
# After a tap, Android swallows the first key press: it only switches back to remote-control mode.
key DPAD_LEFT

echo "--- The only drive opens by itself"
expect "Vacances"
expect "accueil.jpg"
shot 2-drive

echo "--- Folder"
key DPAD_CENTER
expect "photo 1.jpg"
expect "video 12.mp4"
sleep 4
shot 3-folder
adb logcat -d -s Images | cut -c1-300
# Not "grep -q": it stops reading early, which pipefail takes for a failure.
if adb logcat -d -s Images:W | grep -F "video 12.mp4" > /dev/null; then fail "the video has no thumbnail"; fi

echo "--- Photos"
key DPAD_CENTER
sleep 2
shot 4-photo
key DPAD_RIGHT
expect "2 / 5"
sleep 1
shot 5-portrait
key DPAD_RIGHT DPAD_RIGHT
# photo 11.jpg is not a real picture.
expect "Impossible"

echo "--- Video"
key DPAD_RIGHT
expect "5 / 5"
shot 6-video
key DPAD_CENTER
sleep 4
shot 7-playing
key DPAD_CENTER
expect "/ 0:20"
# This video has key frames at 0 and 16 seconds only: 10 seconds forward must not fall back to the beginning.
key DPAD_RIGHT
sleep 2
shot 8-paused
key DPAD_LEFT
expect_match "0:0[1-9] / 0:20"
key BACK
expect "5 / 5"

echo "--- Back to the folder, the drive, the drive list"
key BACK
expect "photo 1.jpg"
shot 9-back
key BACK
expect "accueil.jpg"
key DPAD_RIGHT DPAD_CENTER
expect "Aucune photo"

echo "--- Videos that no player can show: the screen tells why"
key BACK DPAD_RIGHT DPAD_CENTER
expect "1 not a video.mp4"
key DPAD_CENTER DPAD_CENTER
expect "Type de fichier non reconnu : MP4"
shot 10-unknown-type
# The picture is in ProRes, which Android does not know: the player goes on with the sound alone.
key DPAD_RIGHT DPAD_CENTER
expect "Image : format inconnu"
expect "Son : AAC"
expect "Installez VLC"
shot 10-unknown-picture
# MPEG-2 is known, but only some images have a decoder for it: the video must then play.
mpeg2=$(adb shell dumpsys media.player | grep -oiE '[a-z0-9._]*mpeg2[a-z0-9._]*dec[a-z]*' | sort -u | tr '\n' ' ') || true
echo "MPEG-2 decoders: ${mpeg2:-none}"
key DPAD_RIGHT DPAD_CENTER
if [ -z "$mpeg2" ]; then
    expect "Image : MPEG-2, 160 × 96 (non géré)"
else
    # Past the moment when the app checks that there is a picture.
    sleep 4
    key DPAD_CENTER
    expect "/ 0:12"
    key BACK
fi
shot 10-mpeg2

echo "--- With VLC installed, the video opens in it"
# The real one, from the mirrors listed on https://get.videolan.org/vlc-android/3.7.0/ with the checksum given there.
# This part is only skipped when no mirror answers.
if [ "$(adb shell getprop ro.product.cpu.abi | tr -d '\r')" = x86_64 ]; then
    vlc=x86_64 sum=9a7bc6d6d2ea80fed207af48fa57c4ec820038eab7436432b47d94a642294d69
else
    vlc=x86 sum=7d17e13b0a17f4f855d8b0139caf1dcaf582a2fa23c7016ddb2269628e544dc1
fi
# No grep -q: it stops reading early, which pipefail takes for a failure.
in_front() { adb shell dumpsys activity activities | grep -E 'ResumedActivity' | grep -F "$1" > /dev/null; }
rm -f vlc.apk
for mirror in https://mirror.lstn.net/videolan https://mirrors.middlendian.com/videolan https://irltoolkit.mm.fcix.net/videolan-ftp; do
    if curl -fsSL --max-time 60 -o vlc.apk "$mirror/vlc-android/3.7.0/VLC-Android-3.7.0-$vlc.apk"; then break; fi
    rm -f vlc.apk
done
if [ -f vlc.apk ]; then
    echo "$sum  vlc.apk" | sha256sum -c - || { sha256sum vlc.apk; head -c 300 vlc.apk | strings; fail "this is not the expected VLC"; }
    timeout 120 adb install vlc.apk
    key DPAD_LEFT DPAD_CENTER
    for _ in $(seq 20); do
        if in_front org.videolan.vlc; then break; fi
        sleep 1
    done
    in_front org.videolan.vlc || fail "VLC does not open"
    # Its log tells that it read the file and decoded the picture, which the TV's player cannot do.
    picture=
    for _ in $(seq 10); do
        picture=$(adb logcat -d -s VLC | grep 'original format sz 160x96') || true
        [ -z "$picture" ] || break
        sleep 1
    done
    shot 10-vlc
    if [ -z "$picture" ]; then
        # Who closed it, and does it work the second time, or without this app?
        adb logcat -d -b events | grep -E 'wm_|am_' | grep -E 'videolan|mediadroid' | cut -c1-250 | tail -60 || true
        pid=$(adb shell pidof org.videolan.vlc | tr -d '\r') || true
        adb logcat -d --pid="${pid:-0}" | grep -vE ' D VLC  ' | cut -c1-300 | tail -150 || true
        in_front "$app" && key DPAD_CENTER
        sleep 6
        echo "second try: $(adb logcat -d -s VLC | grep -c 'original format sz 160x96')"
        adb shell am start -W -a android.intent.action.VIEW -t 'video/*' -p org.videolan.vlc \
            -d "file:///storage/$volume/Videos%20HS/2%20sound%20only.mov" || true
        sleep 6
        echo "without the app: $(adb logcat -d -s VLC | grep -c 'original format sz 160x96')"
        fail "VLC does not show the video"
    fi
    echo "ok: VLC shows the video"
    for _ in $(seq 5); do
        if in_front "$app"; then break; fi
        key BACK
    done
    expect "Image : format inconnu"
else
    echo "::warning::VLC could not be downloaded: opening a video in it is not tested."
fi
key BACK BACK BACK
expect "Choisir un disque"
shot 10-drives
key DPAD_CENTER
expect "accueil.jpg"

echo "--- Drive unplugged, then plugged back"
id=$(adb shell sm list-volumes public | tr -d '\r' | awk '{print $1}' | head -1)
adb shell sm unmount "$id"
expect "Aucune cl"
shot 11-unplugged
adb shell sm mount "$id"
expect "accueil.jpg"

if adb logcat -d -s AndroidRuntime:E | grep -q "$app"; then fail "the app crashed"; fi
echo "PASSED (API $sdk)"
