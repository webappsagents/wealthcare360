import type { CapacitorConfig } from "@capacitor/cli";

/**
 * capacitor.config.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * WealthCare 360 — Capacitor Mobile Configuration
 *
 * This file configures the Capacitor bridge between the React web app and the
 * native iOS / Android shells.
 *
 * IMPORTANT: Before building, set VITE_API_BASE_URL to your production server:
 *   export VITE_API_BASE_URL=https://wealthcare360.live
 *
 * Build steps (see CAPACITOR.md for full instructions):
 *   pnpm build
 *   npx cap sync
 *   npx cap open ios     # Opens Xcode
 *   npx cap open android # Opens Android Studio
 */

const config: CapacitorConfig = {
  // ── App identity ─────────────────────────────────────────────────────────
  appId: "com.wealthcare360.app",
  appName: "WealthCare 360",

  // ── Web assets ────────────────────────────────────────────────────────────
  // Vite outputs the client bundle to dist/public (server bundle goes to dist/)
  webDir: "dist/public",

  // ── Server configuration ──────────────────────────────────────────────────
  server: {
    /**
     * In development: point to your local dev server so hot-reload works.
     * In production builds: remove this block so Capacitor loads from webDir.
     *
     * Uncomment for local dev:
     * url: "http://localhost:3000",
     * cleartext: true,
     */

    // Allow navigation to these external domains (OAuth, Plaid, device APIs)
    allowNavigation: [
      "*.manus.space",
      "*.manus.computer",
      "wealthcare360.live",
      "www.wealthcare360.live",
      // OAuth providers
      "*.fitbit.com",
      "*.ouraring.com",
      // Plaid Link
      "cdn.plaid.com",
      "*.plaid.com",
      // Manus OAuth
      "*.manus.im",
    ],

    // Deep link URL scheme for OAuth callbacks
    // Registered in Info.plist (iOS) and AndroidManifest.xml (Android)
    // Usage: wealthcare360://oauth/callback
    androidScheme: "https",
  },

  // ── iOS configuration ─────────────────────────────────────────────────────
  ios: {
    // App scheme for deep links: wealthcare360://
    scheme: "wealthcare360",

    // Content mode for WKWebView
    contentInset: "automatic",

    // Allow mixed content in development (remove in production)
    allowsLinkPreview: false,

    // Scroll behaviour
    scrollEnabled: true,

    // Background colour (matches Obsidian dark theme)
    backgroundColor: "#0A0F1E",

    // Keyboard scroll behaviour
    keyboardResize: "body",
  },

  // ── Android configuration ─────────────────────────────────────────────────
  android: {
    // App scheme for deep links: wealthcare360://
    scheme: "wealthcare360",

    // Background colour (matches Obsidian dark theme)
    backgroundColor: "#0A0F1E",

    // Allow cleartext HTTP in development builds only
    // Set to false in production (enforced by network_security_config.xml)
    allowMixedContent: false,

    // Keyboard resize mode
    keyboardResize: "body",

    // Capture input
    captureInput: true,

    // WebView settings
    webContentsDebuggingEnabled: process.env.NODE_ENV !== "production",
  },

  // ── Plugins ───────────────────────────────────────────────────────────────
  plugins: {
    // SplashScreen: shown on app launch
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: "#0A0F1E",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },

    // StatusBar: match dark theme
    StatusBar: {
      style: "dark",
      backgroundColor: "#0A0F1E",
    },

    // Keyboard: smooth resize behaviour
    Keyboard: {
      resize: "body",
      style: "dark",
      resizeOnFullScreen: true,
    },

    // Browser plugin: used for OAuth flows (Fitbit, Oura, Plaid)
    // Opens in-app browser so session cookies are preserved
    Browser: {
      presentationStyle: "popover",
    },

    // Local notifications: daily wellness check-in reminders
    LocalNotifications: {
      smallIcon: "ic_stat_icon_config_sample",
      iconColor: "#3B82F6",
      sound: "beep.wav",
    },

    // Push notifications (configure APNs / FCM credentials separately)
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
