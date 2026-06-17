/**
 * WealthCare 360 — Mobile App Shell
 * Wraps all mobile screens with a desktop-friendly layout
 * Shows the phone frame centered on desktop, full screen on mobile
 */
export function MobileAppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#050810" }}>
      {children}
    </div>
  );
}
