/**
 * useBiometric — WealthCare 360
 * ─────────────────────────────────────────────────────────────────────────────
 * Custom hook that wraps @aparajita/capacitor-biometric-auth.
 *
 * Responsibilities:
 *  1. Detect whether biometric authentication is available on the device.
 *  2. Expose a `prompt()` function that triggers the native Face ID / Touch ID
 *     / fingerprint dialog.
 *  3. Manage the "biometric enabled" preference in localStorage so the UI can
 *     show/hide the biometric login button appropriately.
 *
 * The hook is safe to call in a web browser — it gracefully degrades when the
 * Capacitor plugin is not available (i.e., running in a desktop browser).
 */

import { useState, useEffect, useCallback } from "react";
import { Capacitor } from "@capacitor/core";

// ── Types ────────────────────────────────────────────────────────────────────

export type BiometricType = "touchId" | "faceId" | "fingerprint" | "face" | "none";

export interface BiometricState {
  /** True when the device has enrolled biometrics and the plugin is available */
  isAvailable: boolean;
  /** The type of biometric available on this device */
  biometricType: BiometricType;
  /** Whether the user has opted in to biometric login for this app */
  isEnabled: boolean;
  /** True while the availability check is running on mount */
  isChecking: boolean;
  /** Trigger the native biometric prompt; resolves true on success */
  prompt: (reason?: string) => Promise<boolean>;
  /** Enable or disable biometric login preference */
  setEnabled: (enabled: boolean) => void;
}

const STORAGE_KEY = "wc360_biometric_enabled";

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useBiometric(): BiometricState {
  const [isAvailable, setIsAvailable] = useState(false);
  const [biometricType, setBiometricType] = useState<BiometricType>("none");
  const [isEnabled, setIsEnabledState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [isChecking, setIsChecking] = useState(true);

  // ── Check availability on mount ──────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function checkAvailability() {
      // Only attempt biometric on native Capacitor platforms
      if (!Capacitor.isNativePlatform()) {
        setIsChecking(false);
        return;
      }

      try {
        const { BiometricAuth } = await import("@aparajita/capacitor-biometric-auth");
        const result = await BiometricAuth.checkBiometry();

        if (cancelled) return;

        if (result.isAvailable) {
          setIsAvailable(true);

          // Map the plugin's biometry type to our simplified enum
          const type = result.biometryType;
          // BiometryType: 1 = touchId, 2 = faceId, 3 = fingerprintAuthentication, 4 = faceAuthentication
          if (type === 1) setBiometricType("touchId");
          else if (type === 2) setBiometricType("faceId");
          else if (type === 3) setBiometricType("fingerprint");
          else if (type === 4) setBiometricType("face");
          else setBiometricType("none");
        }
      } catch {
        // Plugin not available or permission denied — degrade silently
      } finally {
        if (!cancelled) setIsChecking(false);
      }
    }

    checkAvailability();
    return () => { cancelled = true; };
  }, []);

  // ── Prompt ───────────────────────────────────────────────────────────────
  const prompt = useCallback(async (reason = "Verify your identity to access WealthCare 360"): Promise<boolean> => {
    if (!Capacitor.isNativePlatform()) {
      // In browser dev mode, simulate success after a short delay
      if (import.meta.env.DEV) {
        await new Promise(r => setTimeout(r, 800));
        return true;
      }
      return false;
    }

    try {
      const { BiometricAuth } = await import("@aparajita/capacitor-biometric-auth");
      await BiometricAuth.authenticate({
        reason,
        cancelTitle: "Use Password Instead",
        allowDeviceCredential: true,
        iosFallbackTitle: "Use Passcode",
        androidTitle: "WealthCare 360",
        androidSubtitle: reason,
        androidConfirmationRequired: false,
      });
      return true;
    } catch {
      // User cancelled or biometric failed
      return false;
    }
  }, []);

  // ── Persist enabled preference ───────────────────────────────────────────
  const setEnabled = useCallback((enabled: boolean) => {
    try {
      if (enabled) {
        localStorage.setItem(STORAGE_KEY, "true");
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch { /* ignore */ }
    setIsEnabledState(enabled);
  }, []);

  return { isAvailable, biometricType, isEnabled, isChecking, prompt, setEnabled };
}
