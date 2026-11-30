# Fiscora → Android App (Free Build, $25 to Publish)

This guide turns the Fiscora PWA into a real native Android app you can install on your phone, share with friends, and eventually publish to the Play Store.

---

## Prerequisites (one-time)

| Tool | Purpose | Cost |
|------|---------|------|
| **Android Studio** | Build `.apk` / `.aab`, emulator, sign releases | Free |
| **Java 17+** | Required by Android Studio | Free |
| **Node.js 18+** | Already have it | Free |

**Download Android Studio** → https://developer.android.com/studio  
Install with default settings (includes SDK, emulator, Gradle).

---

## 1. Install Capacitor (run once)

```bash
cd C:\Omni Routee AI\VS
npm install
```

This pulls:
- `@capacitor/core` — runtime bridge
- `@capacitor/cli` — `cap` commands
- `@capacitor/android` — Android native layer

---

## 2. Add the Android project (run once)

```bash
npm run cap:add:android
# or: npx cap add android
```

This creates `android/` — a full Gradle project with your web app embedded.

---

## 3. Build the web + sync to Android

```bash
npm run cap:sync
# or: npx cap sync
```

This runs `vite build`, copies `dist/` → `android/app/src/main/assets/public`, and syncs plugins.

---

## 4. Open in Android Studio

```bash
npm run cap:open:android
# or: npx cap open android
```

Android Studio opens the `android/` folder. Wait for Gradle sync (first time takes 2–5 min).

---

## 5. Run on device / emulator

**Option A — Physical phone (recommended):**
1. Enable **Developer Options** → **USB Debugging** on phone
2. Connect via USB
3. In Android Studio toolbar: select your device → **Run ��**

**Option B — Emulator:**
1. In Android Studio: **Device Manager** → **Create Device** → Pixel 7 (or any) → **Next** → **Download** an API 34/35 system image → **Finish**
2. Press **Run ��**

The app launches. You’ll see Fiscora — fully offline, with PWA service worker, localStorage persistence, and the Quick-Log + Weekly Nudge features.

---

## 6. Build a shareable `.apk` (Debug)

In Android Studio:
**Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**

When done, click **locate** → `android/app/build/outputs/apk/debug/app-debug.apk`

Share this file with friends — they can install it directly (enable "Install unknown apps" for Chrome/Files).

---

## 7. Build a release `.aab` for Play Store (when ready)

**You only need this when you want to publish.**

1. **Generate a keystore** (do this ONCE, keep it safe):
   ```bash
   keytool -genkey -v -keystore fiscora-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias fiscora
   ```
   - Save `fiscora-release-key.jks` **outside** the repo (never commit it).
   - Remember the store password, key password, and alias.

2. **Configure signing** in `android/app/build.gradle.kts` (or `.gradle`):
   ```kotlin
   android {
     ...
     signingConfigs {
       create("release") {
         storeFile = file("../../fiscora-release-key.jks") // path to your keystore
         storePassword = "YOUR_STORE_PASSWORD"
         keyAlias = "fiscora"
         keyPassword = "YOUR_KEY_PASSWORD"
       }
     }
     buildTypes {
       release {
         signingConfig = signingConfigs.getByName("release")
         isMinifyEnabled = true
         proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
       }
     }
   }
   ```

3. **Build the bundle**:
   **Build** → **Generate Signed Bundle / APK** → **Android App Bundle** → Next → select keystore → **Release** → **Finish**

   Output: `android/app/build/outputs/bundle/release/app-release.aab`

---

## 8. Publish to Google Play ($25 one-time)

1. Go to https://play.google.com/console → **Create app** → $25 registration fee (one-time, ever)
2. Upload `app-release.aab`
3. Fill store listing (title, screenshots, privacy policy URL — your Firebase hosting URL works)
4. Submit for review (usually < 24h)

**After approval**, your app is live on the Play Store. Students search "Fiscora" → install → track money.

---

## What you get for free (before $25)

| Feature | Works? |
|---------|--------|
| Install on your phone | �� |
| Share `.apk` with friends | �� |
| Offline logging (localStorage) | �� |
| Quick-Log one-tap buttons | �� |
| Weekly progress nudge | �� |
| Firebase sync when online | �� |
| PWA service worker cache | �� |
| Push notifications (local) | �� (via `Notification` API) |
| Real server push (FCM) | ��� later (`@capacitor/push-notifications`) |

---

## Cost Summary

| Step | Cost |
|------|------|
| Build & run on device | **$0** |
| Share APK with 100 friends | **$0** |
| Publish to Play Store | **$25 one-time** |
| Keep app on Play Store forever | **$0/year** (unlike Apple's $99/yr) |

---

## TL;DR Commands

```bash
# Once:
npm install
npm run cap:add:android

# Every time you change web code:
npm run cap:sync
npm run cap:open:android
# In Android Studio: Run �� on your phone
```

That's it. You now have a real Android app built from your existing web code — zero money until you decide to publish.