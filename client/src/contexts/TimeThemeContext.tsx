/**
 * WealthCare 360 — TimeTheme Context
 * Reads the user's real local clock every minute and returns a sky gradient,
 * text palette, and isDark flag — exactly like Apple Weather.
 *
 * Sky phases (hour ranges):
 *  0–4   Deep Night      — near-black navy
 *  4–6   Pre-Dawn        — dark indigo → deep purple
 *  6–8   Sunrise         — warm amber/rose/peach
 *  8–11  Morning         — soft sky blue
 * 11–14  Midday          — bright cerulean
 * 14–17  Afternoon       — warm golden blue
 * 17–19  Golden Hour     — amber/orange/rose
 * 19–21  Dusk            — deep purple/magenta
 * 21–24  Night           — dark navy
 */
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export interface SkyTheme {
  /** CSS gradient string for the main background */
  gradient: string;
  /** Lighter version for cards/panels */
  cardBg: string;
  /** Border color for cards */
  cardBorder: string;
  /** Primary text color */
  textPrimary: string;
  /** Secondary/muted text color */
  textSecondary: string;
  /** Accent color (buttons, highlights) */
  accent: string;
  /** True when the sky is dark enough to use light text */
  isDark: boolean;
  /** Human-readable phase name */
  phase: string;
  /** 0–23 hour */
  hour: number;
  /** Whether user has manually overridden the theme */
  manualOverride: "light" | "dark" | null;
  /** Toggle manual override */
  setManualOverride: (v: "light" | "dark" | null) => void;
}

// ─── Sky phase definitions ────────────────────────────────────────────────────
interface Phase {
  name: string;
  gradient: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  isDark: boolean;
}

const PHASES: Phase[] = [
  // 0 — Deep Night (0–4)
  {
    name: "Deep Night",
    gradient: "linear-gradient(180deg, #020818 0%, #050C24 40%, #0A1035 100%)",
    cardBg: "rgba(255,255,255,0.06)",
    cardBorder: "rgba(255,255,255,0.08)",
    textPrimary: "#F0F4FF",
    textSecondary: "rgba(200,210,255,0.55)",
    accent: "#818CF8",
    isDark: true,
  },
  // 1 — Pre-Dawn (4–6)
  {
    name: "Pre-Dawn",
    gradient: "linear-gradient(180deg, #0D0B2B 0%, #1A1040 40%, #2D1B5E 100%)",
    cardBg: "rgba(255,255,255,0.07)",
    cardBorder: "rgba(180,160,255,0.12)",
    textPrimary: "#EDE8FF",
    textSecondary: "rgba(200,185,255,0.55)",
    accent: "#A78BFA",
    isDark: true,
  },
  // 2 — Sunrise (6–8)
  {
    name: "Sunrise",
    gradient: "linear-gradient(180deg, #1A1040 0%, #6B2D5E 25%, #C4562A 55%, #F4A261 80%, #FDDCB5 100%)",
    cardBg: "rgba(255,255,255,0.15)",
    cardBorder: "rgba(255,200,150,0.2)",
    textPrimary: "#1A0A00",
    textSecondary: "rgba(80,40,10,0.65)",
    accent: "#E07B39",
    isDark: false,
  },
  // 3 — Morning (8–11)
  {
    name: "Morning",
    gradient: "linear-gradient(180deg, #4A90D9 0%, #74B3E8 40%, #A8D4F5 70%, #D6EEFF 100%)",
    cardBg: "rgba(255,255,255,0.55)",
    cardBorder: "rgba(100,160,220,0.2)",
    textPrimary: "#0A2540",
    textSecondary: "rgba(20,60,100,0.6)",
    accent: "#2563EB",
    isDark: false,
  },
  // 4 — Midday (11–14)
  {
    name: "Midday",
    gradient: "linear-gradient(180deg, #1E6FBF 0%, #3B9EE8 30%, #6DBFF2 65%, #B8E0FA 100%)",
    cardBg: "rgba(255,255,255,0.6)",
    cardBorder: "rgba(80,150,220,0.18)",
    textPrimary: "#062040",
    textSecondary: "rgba(10,50,90,0.58)",
    accent: "#0EA5E9",
    isDark: false,
  },
  // 5 — Afternoon (14–17)
  {
    name: "Afternoon",
    gradient: "linear-gradient(180deg, #2B7EC9 0%, #5BA8E0 35%, #8ECBF0 65%, #C8E8FA 100%)",
    cardBg: "rgba(255,255,255,0.55)",
    cardBorder: "rgba(80,150,210,0.18)",
    textPrimary: "#082035",
    textSecondary: "rgba(15,55,90,0.58)",
    accent: "#0284C7",
    isDark: false,
  },
  // 6 — Golden Hour (17–19)
  {
    name: "Golden Hour",
    gradient: "linear-gradient(180deg, #2D4A8A 0%, #7B3F8C 25%, #C4562A 50%, #F4A261 75%, #FFD08A 100%)",
    cardBg: "rgba(255,255,255,0.18)",
    cardBorder: "rgba(255,180,80,0.2)",
    textPrimary: "#1A0800",
    textSecondary: "rgba(80,35,5,0.65)",
    accent: "#D97706",
    isDark: false,
  },
  // 7 — Dusk (19–21)
  {
    name: "Dusk",
    gradient: "linear-gradient(180deg, #0F0A2E 0%, #2D1B5E 30%, #6B2D5E 60%, #C4562A 85%, #F4A261 100%)",
    cardBg: "rgba(255,255,255,0.09)",
    cardBorder: "rgba(200,130,200,0.15)",
    textPrimary: "#F5EEFF",
    textSecondary: "rgba(220,190,255,0.55)",
    accent: "#C084FC",
    isDark: true,
  },
  // 8 — Night (21–24)
  {
    name: "Night",
    gradient: "linear-gradient(180deg, #020818 0%, #060D28 45%, #0D1840 100%)",
    cardBg: "rgba(255,255,255,0.06)",
    cardBorder: "rgba(100,120,200,0.1)",
    textPrimary: "#E8EEFF",
    textSecondary: "rgba(180,195,255,0.5)",
    accent: "#818CF8",
    isDark: true,
  },
];

// Manual overrides
const LIGHT_THEME: Phase = {
  name: "Light",
  gradient: "linear-gradient(180deg, #EBF4FF 0%, #DBEAFE 40%, #F0F9FF 100%)",
  cardBg: "rgba(255,255,255,0.85)",
  cardBorder: "rgba(100,160,220,0.18)",
  textPrimary: "#0A2540",
  textSecondary: "rgba(20,60,100,0.6)",
  accent: "#2563EB",
  isDark: false,
};

const DARK_THEME: Phase = {
  name: "Dark",
  gradient: "linear-gradient(180deg, #020818 0%, #050C24 50%, #0A1035 100%)",
  cardBg: "rgba(255,255,255,0.06)",
  cardBorder: "rgba(255,255,255,0.08)",
  textPrimary: "#F0F4FF",
  textSecondary: "rgba(200,210,255,0.55)",
  accent: "#818CF8",
  isDark: true,
};

function getPhaseForHour(h: number): Phase {
  if (h < 4)  return PHASES[0]; // Deep Night
  if (h < 6)  return PHASES[1]; // Pre-Dawn
  if (h < 8)  return PHASES[2]; // Sunrise
  if (h < 11) return PHASES[3]; // Morning
  if (h < 14) return PHASES[4]; // Midday
  if (h < 17) return PHASES[5]; // Afternoon
  if (h < 19) return PHASES[6]; // Golden Hour
  if (h < 21) return PHASES[7]; // Dusk
  return PHASES[8];              // Night
}

// ─── Context ─────────────────────────────────────────────────────────────────
const TimeThemeContext = createContext<SkyTheme | null>(null);

export function TimeThemeProvider({ children }: { children: ReactNode }) {
  const [hour, setHour] = useState(() => new Date().getHours());
  const [manualOverride, setManualOverride] = useState<"light" | "dark" | null>(null);

  // Update every minute
  useEffect(() => {
    const tick = () => setHour(new Date().getHours());
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  const basePhase =
    manualOverride === "light" ? LIGHT_THEME :
    manualOverride === "dark"  ? DARK_THEME  :
    getPhaseForHour(hour);

  const value: SkyTheme = {
    ...basePhase,
    phase: basePhase.name,
    hour,
    manualOverride,
    setManualOverride,
  };

  return (
    <TimeThemeContext.Provider value={value}>
      {children}
    </TimeThemeContext.Provider>
  );
}

export function useTimeTheme(): SkyTheme {
  const ctx = useContext(TimeThemeContext);
  if (!ctx) throw new Error("useTimeTheme must be used inside TimeThemeProvider");
  return ctx;
}
