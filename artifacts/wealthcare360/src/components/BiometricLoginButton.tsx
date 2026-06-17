/**
 * BiometricLoginButton — WealthCare 360
 * ─────────────────────────────────────────────────────────────────────────────
 * Renders a Face ID / Touch ID / fingerprint login button on the splash screen.
 * Only visible when:
 *   1. The device has enrolled biometrics (isAvailable)
 *   2. The user has previously opted in (isEnabled)
 *
 * On success, calls onSuccess() so the parent can redirect to the dashboard.
 * On failure, falls back gracefully — the standard login button remains visible.
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Fingerprint, ScanFace, Shield, Loader2 } from "lucide-react";
import { useBiometric, type BiometricType } from "@/hooks/useBiometric";
import { Button } from "@/components/ui/button";

// ── Helpers ──────────────────────────────────────────────────────────────────

function BiometricIcon({ type, className }: { type: BiometricType; className?: string }) {
  if (type === "faceId" || type === "face") {
    return <ScanFace className={className} />;
  }
  if (type === "touchId" || type === "fingerprint") {
    return <Fingerprint className={className} />;
  }
  return <Shield className={className} />;
}

function biometricLabel(type: BiometricType): string {
  if (type === "faceId") return "Sign in with Face ID";
  if (type === "face") return "Sign in with Face Unlock";
  if (type === "touchId") return "Sign in with Touch ID";
  if (type === "fingerprint") return "Sign in with Fingerprint";
  return "Sign in with Biometrics";
}

// ── Component ─────────────────────────────────────────────────────────────────

interface BiometricLoginButtonProps {
  onSuccess: () => void;
  onError?: (err: string) => void;
  /** Visual variant — "full" shows a full-width button, "icon" shows just the icon */
  variant?: "full" | "icon";
  className?: string;
}

export function BiometricLoginButton({
  onSuccess,
  onError,
  variant = "full",
  className = "",
}: BiometricLoginButtonProps) {
  const { isAvailable, isEnabled, isChecking, biometricType, prompt } = useBiometric();
  const [isPending, setIsPending] = useState(false);
  const [didFail, setDidFail] = useState(false);

  // Don't render anything while checking or if not available/enabled
  if (isChecking || !isAvailable || !isEnabled) return null;

  async function handlePress() {
    if (isPending) return;
    setIsPending(true);
    setDidFail(false);

    try {
      const success = await prompt("Verify your identity to access WealthCare 360");
      if (success) {
        onSuccess();
      } else {
        setDidFail(true);
        onError?.("Biometric authentication was cancelled or failed.");
      }
    } catch (err) {
      setDidFail(true);
      onError?.("Biometric authentication failed. Please use your password.");
    } finally {
      setIsPending(false);
    }
  }

  // ── Icon-only variant (compact, for use inside forms) ─────────────────────
  if (variant === "icon") {
    return (
      <motion.button
        onClick={handlePress}
        disabled={isPending}
        whileTap={{ scale: 0.92 }}
        className={`flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-sm transition-all hover:bg-white/15 disabled:opacity-50 ${className}`}
        aria-label={biometricLabel(biometricType)}
      >
        <AnimatePresence mode="wait">
          {isPending ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            </motion.div>
          ) : (
            <motion.div key="icon" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <BiometricIcon type={biometricType} className={`w-6 h-6 ${didFail ? "text-red-400" : "text-white"}`} />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    );
  }

  // ── Full-width variant (for splash / login screen) ────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className={className}
    >
      <Button
        onClick={handlePress}
        disabled={isPending}
        variant="outline"
        className="w-full h-14 rounded-2xl border-white/20 bg-white/10 text-white hover:bg-white/15 backdrop-blur-sm gap-3 text-base font-medium"
      >
        <AnimatePresence mode="wait">
          {isPending ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Loader2 className="w-5 h-5 animate-spin" />
            </motion.div>
          ) : (
            <motion.div key="icon" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <BiometricIcon type={biometricType} className={`w-5 h-5 ${didFail ? "text-red-400" : "text-white"}`} />
            </motion.div>
          )}
        </AnimatePresence>
        {isPending ? "Authenticating…" : biometricLabel(biometricType)}
      </Button>

      {didFail && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center text-xs text-red-400 mt-2"
        >
          Authentication failed — please use your password to sign in.
        </motion.p>
      )}
    </motion.div>
  );
}
