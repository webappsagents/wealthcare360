package com.wealthcare360.app;

import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

/**
 * WealthCare 360 — MainActivity
 *
 * Extends Capacitor's BridgeActivity and applies the following hardening:
 *
 *  1. Cookie acceptance  — enables third-party cookies so that the session
 *     cookie set by the Express backend (SameSite=None; Secure) persists
 *     across the OAuth redirect flow inside the WebView.
 *
 *  2. WebView security   — disables file access, disables mixed content in
 *     production, and enables DOM storage for Capacitor plugin state.
 *
 *  3. Debug flag         — enables Chrome DevTools remote debugging only in
 *     debug builds (BuildConfig.DEBUG), never in release APKs.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // ── 1. Cookie acceptance ─────────────────────────────────────────────
        // Required so the Express session cookie (SameSite=None; Secure) is
        // preserved through Fitbit / Oura / Plaid OAuth redirects.
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);

        // Accept third-party cookies on the Capacitor WebView specifically.
        // This is safe because our CORS policy only allows known origins.
        WebView webView = getBridge().getWebView();
        cookieManager.setAcceptThirdPartyCookies(webView, true);

        // ── 2. WebView security hardening ────────────────────────────────────
        WebSettings settings = webView.getSettings();

        // Allow DOM storage (required by Capacitor plugins and localStorage)
        settings.setDomStorageEnabled(true);

        // Disable file system access — the app loads from the bundled assets,
        // not from arbitrary file:// paths.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);

        // Mixed content: block HTTP resources on HTTPS pages in production.
        // MIXED_CONTENT_NEVER_ALLOW = 1 (strictest)
        // MIXED_CONTENT_COMPATIBILITY_MODE = 2 (legacy, avoid)
        if (BuildConfig.DEBUG) {
            // Allow mixed content in dev so the live-reload server (HTTP) works
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        } else {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }

        // ── 3. Remote debugging (debug builds only) ──────────────────────────
        // Allows Chrome DevTools to inspect the WebView via chrome://inspect
        // This flag is automatically false in release builds.
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
    }
}
