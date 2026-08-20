# The mobile app — private distribution

No Play Store, no App Store. The app file is hosted on the samaj's own site and
shared with members by link.

That decision removes a great deal: no $25 account, no $99 a year, no listing
copy, no data-safety questionnaire, no review, no waiting. It also means two
things become your job that a store would otherwise have done — **signing** and
**updates** — and both are handled below.

---

## What is already built

| | |
| --- | --- |
| **Install page** | `public/install.html` — the link you share. Trilingual, detects the phone, shows the right instructions. |
| **APK hosting** | `public/app/` — served by Vercel at `/app/…` on the next deploy. |
| **Update checking** | The installed app reads `/app/version.json` on launch and shows a banner when it has fallen behind. |
| **Release signing** | Wired to `android/keystore.properties`. |
| **Version management** | One number in `package.json`; scripts copy it everywhere. |
| **Icons and splash** | Every Android density, every iOS size, and the web app. |
| **Privacy policy** | `public/privacy.html`, linked from the login screen. |

---

## Android — the whole path

### Once, ever: make the signing key

Android identifies an app by its signature. An update signed with a different
key is **refused** — the member must uninstall and reinstall. So this key is
made once and then guarded forever.

```
keytool -genkey -v -keystore lohana-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias lohana
```

Put it at the repository root and create `android/keystore.properties`:

```
storeFile=../../lohana-release.jks
storePassword=your-store-password
keyAlias=lohana
keyPassword=your-key-password
```

Both files are git-ignored. **Back the keystore up somewhere the committee will
still have it in five years**, and make sure more than one person holds the
passwords. There is no recovery: no store is keeping a copy for you.

### Once: install Android Studio

Capacitor 8 compiles against **Java 21**; this machine has JDK 17, and the
build stops with `error: invalid source release: 21`. Android Studio bundles
its own Java 21 and uses it automatically.

`android/local.properties` already points Gradle at your existing SDK.

### Once: set the public address

In `.env`, and in the Vercel project settings:

```
VITE_PUBLIC_APP_URL=https://lohana.expertadvice.co.in
```

Inside the app the page is served from `https://localhost`, so without this
every ID card QR code points nowhere — and the update check has no site to ask.

### Every release: three commands

```
npm version patch --no-git-tag-version      # 1.0.0 -> 1.0.1
npm run mobile:apk                          # sync version, build web, build APK
npm run mobile:publish -- --notes "What changed"
```

Then commit and deploy. That is the whole release.

`mobile:apk` bumps the Android build number, rebuilds the web app, syncs it
into the native project and produces the signed APK. `mobile:publish` copies it
into `public/app/`, deletes the previous one, and writes `version.json` with
the version, size, date, release notes and a SHA-256 of the file.

Every phone running the app sees the update banner the next time it opens.

### What a member does

Send them `https://lohana.expertadvice.co.in/install.html`.

1. Tap **Download the app**
2. Open the downloaded file
3. Android warns that it is not from the Play Store — tap **Settings**, allow
   the browser to install apps, tap the file again
4. Install

The install page explains all of this in English, Gujarati and Hindi, and
switches to the phone's language automatically.

The link is safe to forward. Anyone can download the app; nobody sees anything
inside it until an administrator approves their login.

---

## iPhone — the honest position

**Apple does not allow this.** There is no way to hand an iPhone user an app
file outside the App Store. The alternatives all fail for a samaj:

| | Why not |
| --- | --- |
| Ad Hoc distribution | $99/year, and **each phone's UDID must be registered**, maximum 100 devices. You have ~250 families. |
| Enterprise programme | $299/year, needs a D-U-N-S number and a real trading company, and Apple revokes certificates used to distribute outside a workforce. A samaj does not qualify. |
| AltStore and similar | Needs a computer, and the app stops working every 7 days until re-signed. |

### What actually works, today, free

iPhone members add the site to their home screen from Safari:

**Share → Add to Home Screen → Add**

They get the icon, it opens full-screen with no browser bar, and it is the same
app — the same code the Android build runs. The one thing it cannot do is push
notifications, which are not switched on yet anyway.

`install.html` gives these steps with the Safari share button described, and
puts them first when it detects an iPhone.

This is not a workaround; for a closed community it is the correct answer.

---

## Push notifications (optional, later)

`src/lib/pushNotifications.js` is wired and inert. Android needs a Firebase
project and `google-services.json` in `android/app/`. iOS cannot have them at
all without an Apple Developer account, which is another reason the home-screen
route is the sensible one there.

---

## Before you share a build

- `npm run build` clean, `npx oxlint` no errors
- The APK is the **signed** one — `mobile:apk` says which it made. A debug APK
  circulated now means every member uninstalling later
- `VITE_PUBLIC_APP_URL` set; scan a member's ID card QR from another phone
- Sign in, reply to an event, open a report on a real phone
- Check Gujarati — it is what reveals layout breaks
- Open `/install.html` on both an Android phone and an iPhone

---

## If you ever change your mind about the stores

Nothing here blocks it. The same project produces an `.aab` for Play
(`Build → Generate Signed Bundle`) and the same keystore signs it. The privacy
policy already exists. You would be adding a distribution channel, not
rebuilding anything.
