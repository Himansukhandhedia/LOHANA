# Publishing the Android and iOS apps

The app is already a Capacitor project — `android/` and `ios/` exist and the
web build runs inside them unchanged. What follows is everything still needed
to put it in the Play Store and the App Store, in the order it has to happen.

Nothing here needs new code. It is accounts, keys, artwork and one setting.

---

## 1. The one setting that must be right first

Inside the packaged apps the page is served from `https://localhost`, so
`window.location.origin` is *not* the community's web address. Anything built
from the origin — the ID card QR code, e-mail confirmation links — would point
at nothing.

Set this before building for mobile, in `.env`:

```
VITE_PUBLIC_APP_URL=https://lohana.expertadvice.co.in
```

`src/lib/publicUrl.js` reads it and refuses to fall back to a loopback address,
so if this is missing the QR code is left blank rather than printed wrong. A
blank card is a bug somebody reports; a wrong card is one nobody notices.

The same variable belongs in the Vercel project settings for the website.

---

## 2. Icon and splash screen

Capacitor's default icon is still in place. Generate the real ones from the
Jalaram Bapa artwork:

```
mkdir resources
# icon.png    — 1024×1024, no transparency, no rounded corners (the stores round it)
# splash.png  — 2732×2732, artwork centred inside the middle 1200×1200
npm run mobile:assets
```

`public/images/jalaram_bapa.png` is 191 KB and large enough to start from, but
it should be re-exported square at 1024×1024 rather than scaled up.

The generator writes every Android density and every iOS size, and updates
`android/app/src/main/res` and `ios/App/App/Assets.xcassets` in place.

---

## 3. Build and open

```
npm run mobile:sync        # web build + copy into both native projects
npm run mobile:android     # …then open Android Studio
npm run mobile:ios         # …then open Xcode (macOS only)
```

`mobile:sync` runs the full web build first, so it always ships the current
code. There is no separate mobile bundle to keep in step.

---

## 4. Android release

**Version.** `android/app/build.gradle` — `versionCode` must increase by 1 for
every upload; `versionName` is what people see.

```gradle
versionCode 2
versionName "1.1"
```

**Signing key.** Generate once and keep it safe — losing it means the app can
never be updated, only republished under a new listing.

```
keytool -genkey -v -keystore lohana-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias lohana
```

Keep `lohana-release.jks` and its passwords out of the repository. Put them in
`android/keystore.properties` (already ignored by git if you add it to
`.gitignore`) and reference it from `build.gradle`.

**Build the bundle.** In Android Studio: *Build → Generate Signed Bundle / APK
→ Android App Bundle*. The Play Store takes `.aab`, not `.apk`.

**Play Console.** A one-off US$25 registration. The listing needs:

- App name, short description (80 chars), full description
- 512×512 icon, 1024×500 feature graphic
- At least two phone screenshots
- A privacy policy at a public URL — required even for a closed community app,
  because the app collects names, photographs and phone numbers
- Data safety form: declare personal information, photos, and that data is not
  shared with third parties
- Content rating questionnaire

Because membership is closed, submit it as a **private/unlisted** app, or add
the committee as testers on a closed track first.

---

## 5. iOS release

Requires a Mac with Xcode, and an Apple Developer Program membership
(US$99/year).

- Bundle identifier `org.lohanacommunity.app` — already set in
  `capacitor.config.json`, must match the App ID in the developer portal
- Signing team and provisioning profile in Xcode → *Signing & Capabilities*
- Version and build number in the target's *General* tab
- *Product → Archive*, then *Distribute App → App Store Connect*

App Store Connect wants the same descriptions and screenshots, plus a demo
account for the reviewer — the app shows nothing until a login is approved,
and a reviewer who cannot get in will reject it. Create one approved test
family and give those credentials in the review notes.

---

## 6. Push notifications (not yet live)

`src/lib/pushNotifications.js` is wired and deliberately inert: it registers a
device token when the platform provides one and does nothing otherwise. To
switch it on:

- **Android** — create a Firebase project, add an Android app with the same
  package name, download `google-services.json` into `android/app/`
- **iOS** — an APNs authentication key (.p8) from the developer portal, and
  Push Notifications enabled under *Signing & Capabilities*

Until both exist the apps work normally; members simply see notices when they
open the app rather than being alerted.

---

## 7. What to check before each release

- `npm run build` is clean and `npx oxlint` reports no errors
- `VITE_PUBLIC_APP_URL` is set — scan an ID card QR from a device to confirm
- Sign in, reply to an event, and open a report on a real phone
- All three languages render — Gujarati is the one that reveals layout breaks
- `versionCode` / build number increased
