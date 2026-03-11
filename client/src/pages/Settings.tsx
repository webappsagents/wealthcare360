/**
 * WealthCare 360 — Settings Screen
 * Design: Obsidian Premium + Time-based sky theme
 * Sections: Profile, Account, Privacy & Security, Notifications,
 *           Linked Accounts, App Preferences, Help & Support, Sign Out
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useTimeTheme } from "@/contexts/TimeThemeContext";
import AppShell from "@/components/AppShell";
import {
  User, Shield, Bell, CreditCard, Palette, HelpCircle,
  ChevronRight, LogOut, Moon, Sun, Fingerprint, Lock,
  Smartphone, Globe, Eye, EyeOff, ToggleLeft, ToggleRight,
  Star, MessageCircle, FileText, ExternalLink, Check, X,
  Wifi, Battery, Volume2, VolumeX, Mail, Phone
} from "lucide-react";
import { toast } from "sonner";

interface ToggleSetting {
  id: string;
  label: string;
  sub: string;
  value: boolean;
}

export default function Settings() {
  const [, setLocation] = useLocation();
  const theme = useTimeTheme();
  const ts = theme.textSecondary;
  const tp = theme.textPrimary;

  // Toggle states
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    biometrics: true,
    twoFactor: false,
    goalReminders: true,
    weeklyReport: true,
    marketAlerts: false,
    checkInReminder: true,
    pushNotifications: true,
    emailDigest: false,
    darkMode: true,
    haptics: true,
    soundEffects: false,
    dataSharing: false,
    locationServices: false,
    analyticsOptIn: true,
  });

  const [activeSection, setActiveSection] = useState<string | null>(null);

  const toggle = (key: string) => {
    setToggles(prev => ({ ...prev, [key]: !prev[key] }));
    toast.success(`${key.replace(/([A-Z])/g, ' $1').trim()} ${!toggles[key] ? 'enabled' : 'disabled'}`);
  };

  const ToggleRow = ({ id, label, sub }: { id: string; label: string; sub: string }) => (
    <div className="flex items-center justify-between py-3 px-4">
      <div className="flex-1">
        <p className="text-sm font-medium" style={{ color: tp }}>{label}</p>
        <p className="text-xs mt-0.5" style={{ color: ts }}>{sub}</p>
      </div>
      <button
        onClick={() => toggle(id)}
        className="relative w-12 h-6 rounded-full transition-all duration-300 flex-shrink-0"
        style={{
          background: toggles[id]
            ? 'linear-gradient(135deg, #3b82f6, #6366f1)'
            : 'rgba(255,255,255,0.15)'
        }}
      >
        <motion.div
          animate={{ x: toggles[id] ? 24 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-md"
        />
      </button>
    </div>
  );

  const NavRow = ({ icon: Icon, label, sub, color, onClick }: {
    icon: any; label: string; sub: string; color: string; onClick?: () => void
  }) => (
    <button
      onClick={onClick || (() => toast.info(`${label} — coming soon`))}
      className="w-full flex items-center gap-3 py-3 px-4 text-left transition-all active:scale-95"
      style={{ background: 'transparent' }}
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${color}22` }}>
        <Icon size={18} color={color} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium" style={{ color: tp }}>{label}</p>
        <p className="text-xs truncate mt-0.5" style={{ color: ts }}>{sub}</p>
      </div>
      <ChevronRight size={16} color={ts} />
    </button>
  );

  const SectionCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="mx-4 mb-3 rounded-2xl overflow-hidden"
      style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}>
      <p className="text-xs font-semibold uppercase tracking-widest px-4 pt-3 pb-1"
        style={{ color: ts }}>{title}</p>
      <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        {children}
      </div>
    </div>
  );

  return (
    <AppShell>
      <div className="flex flex-col h-full overflow-y-auto" style={{ paddingBottom: 80 }}>

        {/* Header */}
        <div className="px-4 pt-4 pb-3 flex items-center gap-3">
          <button
            onClick={() => setLocation("/profile")}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{ background: 'rgba(255,255,255,0.1)' }}
          >
            <ChevronRight size={18} color={tp} className="rotate-180" />
          </button>
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold" style={{ color: ts }}>ACCOUNT</p>
            <h1 className="text-xl font-bold" style={{ color: tp }}>Settings</h1>
          </div>
        </div>

        {/* Profile Summary Card */}
        <div className="mx-4 mb-4 p-4 rounded-2xl flex items-center gap-3"
          style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(59,130,246,0.15))', border: '1px solid rgba(99,102,241,0.3)' }}>
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-bold flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #3b82f6)' }}>
            JD
          </div>
          <div className="flex-1">
            <p className="font-bold text-base" style={{ color: tp }}>Jordan Davis</p>
            <p className="text-xs" style={{ color: ts }}>jordan.davis@email.com</p>
            <p className="text-xs mt-0.5" style={{ color: ts }}>Premium Member · Since Jan 2024</p>
          </div>
          <button
            onClick={() => toast.info("Edit profile coming soon")}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold"
            style={{ background: 'rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
            Edit
          </button>
        </div>

        {/* Account */}
        <SectionCard title="Account">
          <NavRow icon={User} label="Personal Information" sub="Name, email, phone" color="#6366f1" />
          <NavRow icon={CreditCard} label="Linked Accounts" sub="2 banks connected via Plaid" color="#10b981"
            onClick={() => setLocation("/bank-connect")} />
          <NavRow icon={Star} label="Subscription Plan" sub="Premium — $9.99/mo" color="#f59e0b" />
        </SectionCard>

        {/* Privacy & Security */}
        <SectionCard title="Privacy & Security">
          <ToggleRow id="biometrics" label="Face ID / Biometrics" sub="Use biometrics to unlock app" />
          <ToggleRow id="twoFactor" label="Two-Factor Authentication" sub="Extra layer of account security" />
          <ToggleRow id="dataSharing" label="Data Sharing" sub="Share anonymized wellness data" />
          <NavRow icon={Lock} label="Change Password" sub="Last changed 30 days ago" color="#ef4444" />
          <NavRow icon={Eye} label="Privacy Policy" sub="How we handle your data" color="#8b5cf6" />
        </SectionCard>

        {/* Notifications */}
        <SectionCard title="Notifications">
          <ToggleRow id="pushNotifications" label="Push Notifications" sub="Real-time alerts on your device" />
          <ToggleRow id="goalReminders" label="Goal Reminders" sub="Daily nudges for active goals" />
          <ToggleRow id="checkInReminder" label="Daily Check-In Reminder" sub="Morning wellness ritual prompt" />
          <ToggleRow id="weeklyReport" label="Weekly Wellness Report" sub="Sunday summary of your progress" />
          <ToggleRow id="marketAlerts" label="Market & Finance Alerts" sub="Spending limits, unusual activity" />
          <ToggleRow id="emailDigest" label="Email Digest" sub="Weekly summary to your inbox" />
        </SectionCard>

        {/* App Preferences */}
        <SectionCard title="App Preferences">
          <ToggleRow id="darkMode" label="Dark Mode" sub="Obsidian dark theme (recommended)" />
          <ToggleRow id="haptics" label="Haptic Feedback" sub="Vibration on interactions" />
          <ToggleRow id="soundEffects" label="Sound Effects" sub="Audio cues for achievements" />
          <NavRow icon={Globe} label="Language" sub="English (US)" color="#06b6d4" />
          <NavRow icon={Smartphone} label="App Version" sub="v1.0.0 — Up to date" color="#64748b" />
        </SectionCard>

        {/* Help & Support */}
        <SectionCard title="Help & Support">
          <NavRow icon={MessageCircle} label="Contact Support" sub="Chat with our wellness team" color="#10b981" />
          <NavRow icon={HelpCircle} label="FAQ & Help Center" sub="Answers to common questions" color="#3b82f6" />
          <NavRow icon={FileText} label="Terms of Service" sub="Legal agreements and policies" color="#64748b" />
          <NavRow icon={ExternalLink} label="Rate WealthCare 360" sub="Leave a review on the App Store" color="#f59e0b" />
        </SectionCard>

        {/* Sign Out */}
        <div className="mx-4 mb-4">
          <button
            onClick={() => {
              toast.success("Signed out successfully");
              setTimeout(() => setLocation("/"), 1000);
            }}
            className="w-full py-3.5 rounded-2xl flex items-center justify-center gap-2 font-semibold text-sm transition-all active:scale-95"
            style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171' }}
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>

        {/* Version footer */}
        <p className="text-center text-xs pb-4" style={{ color: ts }}>
          WealthCare 360 · v1.0.0 · Build 2026.03
        </p>
      </div>
    </AppShell>
  );
}
