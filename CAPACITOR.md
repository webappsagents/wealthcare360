# WealthCare 360 — Capacitor Mobile Build Guide

This document covers everything needed to wrap the WealthCare 360 web app into a native iOS and Android application using [Capacitor](https://capacitorjs.com/).

---

## Biometric Authentication

WealthCare 360 includes built-in biometric authentication using `@aparajita/capacitor-biometric-auth`. No additional setup is required — the plugin is already installed and configured.

| Platform | Supported Methods | Setup Required |
|----------|------------------|----------------|
| iOS | Face ID, Touch ID | None — `NSFaceIDUsageDescription` already in `Info.plist` |
| Android | Fingerprint, Face Unlock | None — uses Android BiometricPrompt API |
| Web browser | Dev mode simulation only | N/A |

**User flow:**
1. User opens the app and navigates to **Profile → Quick Access**
2. They toggle on "Face ID Login" / "Touch ID Login" / "Fingerprint Login"
3. A native biometric prompt verifies their identity before enabling
4. On subsequent app opens, the biometric icon appears on the splash screen
5. Tapping it triggers the native prompt — success navigates directly to the Dashboard
6. If biometric fails or is cancelled, the standard OAuth login flow is used as fallback

**Xcode Simulator Testing:**
```bash
# Build and sync
pnpm build && npx cap sync ios

# Open in Xcode
npx cap open ios

# In Xcode:
# 1. Select an iPhone 15 simulator (iOS 17+)
# 2. Press ⌘R to build and run
# 3. To simulate Face ID: Features → Face ID → Enrolled
# 4. To trigger a successful scan: Features → Face ID → Matching Face
# 5. To simulate Touch ID: Features → Touch ID → Enrolled
```

**Android Emulator Testing:**
```bash
pnpm build && npx cap sync android
npx cap open android

# In Android Studio:
# 1. Create an AVD with API 30+ (Pixel 6 recommended)
# 2. In AVD settings, enable fingerprint under Security
# 3. Run the app, then use: adb -e emu finger touch 1
```

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| pnpm | 8+ | `npm i -g pnpm` |
| Xcode | 15+ | Mac App Store (iOS only) |
| Android Studio | Hedgehog+ | [developer.android.com](https://developer.android.com/studio) |
| CocoaPods | 1.14+ | `sudo gem install cocoapods` (iOS only) |
| Java JDK | 17+ | `brew install openjdk@17` (Android only) |

---

## 1. Install Capacitor

```bash
pnpm add @capacitor/core @capacitor/cli
pnpm add @capacitor/ios @capacitor/android

# Recommended plugins (already configured in capacitor.config.ts)
pnpm add @capacitor/splash-screen @capacitor/status-bar @capacitor/keyboard
pnpm add @capacitor/browser @capacitor/local-notifications @capacitor/push-notifications
```

---

## 2. Initialise Native Projects

Run once after installing Capacitor:

```bash
# Build the web app first
pnpm build

# Add native platforms
npx cap add ios
npx cap add android
```

---

## 3. Configure Deep Links (OAuth Callbacks)

The app uses the `wealthcare360://` URL scheme for OAuth callbacks (Fitbit, Oura, Plaid).

### iOS — Info.plist

Add inside `ios/App/App/Info.plist`:

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLName</key>
    <string>com.wealthcare360.app</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>wealthcare360</string>
    </array>
  </dict>
</array>
```

### Android — AndroidManifest.xml

Add inside `android/app/src/main/AndroidManifest.xml` within the `<activity>` block:

```xml
<intent-filter android:autoVerify="true">
  <action android:name="android.intent.action.VIEW" />
  <category android:name="android.intent.category.DEFAULT" />
  <category android:name="android.intent.category.BROWSABLE" />
  <data android:scheme="wealthcare360" />
</intent-filter>
```

---

## 4. Network Security (Android)

Create `android/app/src/main/res/xml/network_security_config.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <!-- Production: HTTPS only -->
  <domain-config cleartextTrafficPermitted="false">
    <domain includeSubdomains="true">wealthcare360.live</domain>
    <domain includeSubdomains="true">manus.space</domain>
  </domain-config>

  <!-- Development: allow localhost cleartext -->
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="true">localhost</domain>
    <domain includeSubdomains="true">10.0.2.2</domain>
  </domain-config>
</network-security-config>
```

Reference it in `AndroidManifest.xml`:

```xml
<application
  android:networkSecurityConfig="@xml/network_security_config"
  ...>
```

---

## 5. Environment Variables for Mobile Builds

Set these before running `pnpm build`:

```bash
# Point the app to your production API
export VITE_API_BASE_URL=https://wealthcare360.live

# Build
pnpm build

# Sync native projects
npx cap sync
```

For local development against the dev server:

```bash
export VITE_API_BASE_URL=http://localhost:3000
pnpm build && npx cap sync
```

---

## 6. Cookie Handling in Capacitor WebView

The backend uses `SameSite=None; Secure` cookies which work correctly in:

- **iOS WKWebView** — cookies are shared across the WebView session automatically.
- **Android WebView** — requires `CookieManager.setAcceptThirdPartyCookies(true)` (set in `MainActivity.java`).

Add to `android/app/src/main/java/com/wealthcare360/app/MainActivity.java`:

```java
import android.webkit.CookieManager;
import android.webkit.WebView;

@Override
protected void onCreate(Bundle savedInstanceState) {
  super.onCreate(savedInstanceState);
  CookieManager.getInstance().setAcceptThirdPartyCookies(
    new WebView(this), true
  );
}
```

---

## 7. Build & Run

### iOS

```bash
pnpm build && npx cap sync ios
npx cap open ios
# In Xcode: select your device/simulator → Run (⌘R)
```

### Android

```bash
pnpm build && npx cap sync android
npx cap open android
# In Android Studio: Run → Run 'app'
```

---

## 8. Live Reload (Development)

```bash
# Start dev server
pnpm dev

# In a second terminal, run with live reload
npx cap run ios --livereload --external
# or
npx cap run android --livereload --external
```

---

## 9. Push Notifications Setup

### iOS (APNs)
1. In Xcode: Signing & Capabilities → Add Capability → Push Notifications
2. Upload APNs certificate or key to your notification service

### Android (FCM)
1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Download `google-services.json` → place in `android/app/`
3. Add to `android/build.gradle`:
   ```groovy
   classpath 'com.google.gms:google-services:4.4.0'
   ```
4. Add to `android/app/build.gradle`:
   ```groovy
   apply plugin: 'com.google.gms.google-services'
   ```

---

## 10. App Store Submission Checklist

- [ ] Set production `VITE_API_BASE_URL`
- [ ] Remove `webContentsDebuggingEnabled: true` from `capacitor.config.ts`
- [ ] Set `allowMixedContent: false` in Android config
- [ ] Configure APNs certificate (iOS)
- [ ] Configure `google-services.json` (Android)
- [ ] Add Privacy Manifest (`PrivacyInfo.xcprivacy`) for iOS 17+
- [ ] Set `NSHealthShareUsageDescription` if using HealthKit (Fitbit/Oura data)
- [ ] Set `NSMotionUsageDescription` if using motion data
- [ ] Test OAuth deep link callbacks on physical device
- [ ] Test Plaid Link flow in WebView
- [ ] Verify session cookies persist across app restarts

---

## Security Notes

The backend hardening applied to this platform includes:

| Layer | Implementation |
|-------|---------------|
| HTTP headers | Helmet (CSP, HSTS, X-Frame-Options, noSniff) |
| CORS | Allowlist includes `capacitor://localhost`, `ionic://localhost` |
| Rate limiting | 200 req/15min (API), 10 req/15min (auth) |
| Session cookies | `httpOnly: true`, `SameSite=None`, `Secure` |
| Session lifetime | 30 days (auto-expiry) |
| Error responses | Stack traces stripped in production |
| Request logging | PII-scrubbed Morgan logger |
| Body size | 10 MB maximum |

---

## Troubleshooting

**CORS errors in Capacitor WebView**
- Ensure `capacitor://localhost` is in the server CORS allowlist (already configured in `server/_core/security.ts`)
- Check that cookies have `SameSite=None; Secure` (already set in `server/_core/cookies.ts`)

**OAuth callback not working**
- Verify the URL scheme `wealthcare360://` is registered in `Info.plist` / `AndroidManifest.xml`
- Test with: `xcrun simctl openurl booted "wealthcare360://oauth/callback?code=test"`

**White screen on launch**
- Ensure `pnpm build` ran successfully before `npx cap sync`
- Check `webDir: "dist"` in `capacitor.config.ts` matches your Vite output directory

**Session lost after app restart (Android)**
- Add `CookieManager.setAcceptThirdPartyCookies(true)` in `MainActivity.java` (see Step 6)
