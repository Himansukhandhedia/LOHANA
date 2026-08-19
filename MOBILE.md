# Android and iOS — what is done, and what you have to do

The app is a Capacitor project: `android/` and `ios/` already exist and run the
same web build, so there is no separate mobile codebase to keep in step.

---

## Already done — nothing for you here

- **App icon and splash screen**, generated for every Android density, every
  iOS size and the web app — 156 files. Source artwork is in `resources/`.
- **The artwork itself was broken and is now fixed.** `jalaram_bapa.png` was a
  screenshot of a transparent image with the editor's grey checkerboard baked
  into the pixels — 93% of the file was checkerboard. It has been removed, the
  figure cropped, and the clean version now serves both the app header and the
  icon.
- **Android adaptive icon** as two layers, sized inside the circular mask so
  the turban is never clipped.
- **Privacy policy** at `public/privacy.html` — the Play Store will not accept
  a listing without one, and this app collects names, photographs and phone
  numbers. Read it and correct anything that is wrong before you submit it.
- **Build scripts** — `npm run mobile:sync`, `mobile:android`, `mobile:ios`,
  `mobile:assets`.

---

## Step 0 — install Android Studio

This machine has the Android SDK and **JDK 17**. Capacitor 8 compiles against
**Java 21**, so a build here stops with:

```
error: invalid source release: 21
```

I confirmed this by running the build — everything else worked, 47 Gradle tasks
executed, and it failed only on the Java version.

Install **Android Studio** (<https://developer.android.com/studio>). It bundles
its own Java 21 and uses it automatically, so nothing else needs configuring.
`android/local.properties` already points Gradle at your existing SDK.

If you would rather not install Android Studio, a standalone **JDK 21** works
too — set `org.gradle.java.home` in `android/gradle.properties` to point at it.
But you will want Android Studio anyway for generating the signed bundle.

---

## Step 1 — one setting, before anything else

Inside the packaged apps the page is served from `https://localhost`, so
`window.location.origin` is **not** the community's web address. Every ID card
QR code would point at nothing.

In `.env`:

```
VITE_PUBLIC_APP_URL=https://lohana.expertadvice.co.in
```

The same variable belongs in the Vercel project settings for the website.

`src/lib/publicUrl.js` refuses to fall back to a loopback address, so if this
is missing the QR is left blank rather than printed wrong — a blank card gets
reported, a wrong one does not.

**Check it worked:** build, install, open a member's ID card, scan the QR with
another phone. It must open the community site.

---

## Step 2 — Android

### 2a. Google Play Console account

- **US $25, paid once**, at <https://play.google.com/console>
- Choose **personal** or **organisation** when you sign up. An organisation
  account needs a **D-U-N-S number** for the samaj — free, but takes up to two
  weeks to obtain. A personal account under one committee member's name needs
  only their ID and is far quicker.
- Identity verification takes a few days. **Start this first** — it is the
  longest pole and everything else can be done while it runs.

### 2b. Signing key

Generate once, then guard it. If it is lost the app can never be updated —
only republished as a new listing, and every member would have to reinstall.

```
keytool -genkey -v -keystore lohana-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias lohana
```

Keep `lohana-release.jks` and its two passwords somewhere safe and shared with
more than one committee member. **Never commit it.**

Also switch on **Play App Signing** when you upload — Google then keeps a copy,
which is your insurance against losing it.

### 2c. Version numbers

`android/app/build.gradle`. `versionCode` must increase by one for every
upload; `versionName` is what members see.

```gradle
versionCode 1
versionName "1.0"
```

### 2d. Build the bundle

```
npm run mobile:android
```

That builds the web app, syncs it into the Android project and opens Android
Studio. Then **Build → Generate Signed Bundle / APK → Android App Bundle**.
The Play Store takes `.aab`, not `.apk`.

### 2e. The listing

Prepare these before you start filling the form:

| What | Size / limit |
| --- | --- |
| App name | 30 characters |
| Short description | 80 characters |
| Full description | 4000 characters |
| App icon | 512×512 PNG |
| Feature graphic | 1024×500 PNG |
| Phone screenshots | at least 2, up to 8 |
| Privacy policy | the public URL of `privacy.html` |

Screenshots: take them on a real phone. Home page, an event with the reply
form open, the directory, and a report reads well.

You will also complete two questionnaires: **Data safety** (declare name,
e-mail, phone, photos and address; say the data is not shared with third
parties and not used for advertising) and **Content rating**.

### 2f. Because membership is closed

Do **not** publish openly. Either:

- **Closed testing** — add the committee's e-mail addresses as testers first,
  then widen to the whole samaj; or
- **Unlisted** — anyone with the link can install, but it never appears in
  search.

Either way, the app itself shows nothing until an administrator approves the
login, so an accidental install exposes no data.

---

## Step 3 — iOS

**This is the one you cannot do on this machine.** Building and submitting an
iOS app requires macOS and Xcode; there is no Windows path. Your options:

| Option | Cost | Notes |
| --- | --- | --- |
| Borrow or buy a Mac | Mac mini from about ₹60,000 | Simplest if anyone in the samaj has one |
| Rented cloud Mac | about ₹2,500/month | MacinCloud and similar; enough for a build day |
| Cloud CI (Codemagic) | free tier covers small projects | Builds and uploads without you touching a Mac |

Plus the **Apple Developer Program — US $99 every year**, not once. An
organisation membership also needs a D-U-N-S number for the samaj.

Once you have a Mac:

- Bundle identifier `org.lohanacommunity.app` is already set and must match the
  App ID in the developer portal
- Signing team and provisioning profile in Xcode → *Signing & Capabilities*
- *Product → Archive* → *Distribute App → App Store Connect*
- **Give the reviewer a working login in the review notes.** The app shows
  nothing until an administrator approves the account, and a reviewer who
  cannot get in will reject it. Create one approved test family for this.

### Worth considering first

An iPhone can already install this app from Safari — *Share → Add to Home
Screen*. It gets the icon, opens without browser chrome, and runs the same
code. For 250 families, that may be enough, and it costs nothing and needs no
Mac. The only thing it cannot do is push notifications.

I would ship Android first and see whether anyone actually asks for the App
Store version.

---

## Step 4 — push notifications (optional, later)

`src/lib/pushNotifications.js` is wired and deliberately inert: it registers a
device token when the platform offers one and does nothing otherwise. To switch
it on:

- **Android** — a Firebase project, an Android app registered with the same
  package name, and `google-services.json` placed in `android/app/`
- **iOS** — an APNs authentication key (.p8) from the developer portal, and
  Push Notifications enabled in *Signing & Capabilities*

Until then the apps work normally; members see notices when they open the app
rather than being alerted.

---

## Before every release

- `npm run build` clean, `npx oxlint` reports no errors
- `VITE_PUBLIC_APP_URL` set — scan an ID card QR on a device to confirm
- Sign in, reply to an event and open a report on a real phone
- Check all three languages — Gujarati is what reveals layout breaks
- `versionCode` / build number increased

---

## Realistic order and cost

| | Cost | Time |
| --- | --- | --- |
| 1. Play Console account and ID check | US $25 once | start now, a few days |
| 2. Keystore, listing text, screenshots | — | an evening |
| 3. Build, upload, closed testing | — | a day |
| 4. Apple Developer, if you decide to | US $99/year | 1–2 weeks with D-U-N-S |
| 5. A Mac or cloud Mac, if you decide to | ₹0–60,000 | — |

Android alone: **US $25 and about two days of your time.**
