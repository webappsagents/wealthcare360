/**
 * useBiometric — web stub (Capacitor not available in browser)
 * Returns isAvailable: false so BiometricLoginButton renders nothing on web.
 */
import { useState } from "react";

export type BiometricType = "touchId" | "faceId" | "fingerprint" | "face" | "none";

export interface BiometricState {
  isAvailable: boolean;
  biometricType: BiometricType;
  isEnabled: boolean;
  isChecking: boolean;
  prompt: (reason?: string) => Promise<boolean>;
  setEnabled: (enabled: boolean) => void;
}

export function useBiometric(): BiometricState {
  const [isEnabled] = useState(false);
  return {
    isAvailable: false,
    biometricType: "none",
    isEnabled,
    isChecking: false,
    prompt: async () => false,
    setEnabled: () => {},
  };
}
