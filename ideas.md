# WealthCare 360 — Design Ideas

## Vision: "The Apple of Life Coaching. The Robinhood of Health."

---

<response>
<text>
## Idea A — "Obsidian Premium" (Selected)

**Design Movement:** Apple Human Interface Guidelines meets Bloomberg Terminal — premium dark-mode-first with surgical precision.

**Core Principles:**
1. One idea per screen — zero cognitive overload, every screen has a single hero action
2. Depth through darkness — layered dark surfaces (not flat black) create tactile hierarchy
3. Motion as language — every transition tells a story: slide, spring, fade-in-up
4. Color as signal — electric indigo (#5B5FEF) for primary, emerald (#00C896) for positive/health, gold (#F5A623) for milestones, coral (#FF6B6B) for alerts

**Color Philosophy:**
- Background: #0A0E1A (deepest navy, not pure black — feels premium, not harsh)
- Surface 1: #111827 (card backgrounds)
- Surface 2: #1C2333 (elevated cards)
- Primary: #5B5FEF (electric indigo — trustworthy, modern, unique)
- Accent: #00C896 (emerald — health, growth, positive momentum)
- Gold: #F5A623 (milestones, achievements, wealth)
- Text Primary: #F8FAFC (near-white, warm)
- Text Secondary: #94A3B8 (muted slate)

**Layout Paradigm:**
- Mobile-first 390px viewport (iPhone 14 Pro standard)
- Full-bleed hero images on onboarding (no padding, edge-to-edge)
- Cards with 16px border-radius, subtle inner glow borders
- Bottom sheet navigation (iOS-style)
- Asymmetric content blocks — text left-aligned, never centered on data screens

**Signature Elements:**
1. Glowing ring motif — the "360" orbital circle appears as a subtle glow on key screens
2. Gradient pill badges — status indicators use gradient fills (not solid colors)
3. Frosted glass cards — backdrop-blur surfaces on dark backgrounds

**Interaction Philosophy:**
- Spring physics on all transitions (framer-motion spring)
- Swipe-forward onboarding (no "Next" button needed — swipe or tap)
- Haptic-style visual feedback: brief scale pulse on button press
- Progress dots that morph (not just change color) between onboarding steps

**Animation:**
- Onboarding: slide-in-from-right with spring easing, image scales up slightly as text fades in
- Dashboard: staggered card entrance (each card delays 60ms)
- Numbers: count-up animation on financial figures
- Charts: draw-on animation (SVG stroke-dashoffset)
- Buttons: scale(0.97) on press, spring back

**Typography System:**
- Display: SF Pro Display (system font on iOS) / "Plus Jakarta Sans" (web fallback) — Bold 700/800
- Body: "DM Sans" — clean, modern, highly legible at small sizes
- Numbers/Data: "DM Mono" — monospaced for financial figures, feels precise
- Hierarchy: 32px hero → 22px section → 17px body → 13px caption
</text>
<probability>0.08</probability>
</response>

<response>
<text>
## Idea B — "Clean Slate" (Not Selected)

**Design Movement:** Swiss International Typographic Style meets health app minimalism.
Pure white backgrounds, black typography, single accent color (vivid green).
Grid-based, clinical precision. Feels like a medical device UI.
</text>
<probability>0.05</probability>
</response>

<response>
<text>
## Idea C — "Aurora" (Not Selected)

**Design Movement:** Glassmorphism with aurora borealis color palette.
Translucent cards over colorful gradient backgrounds.
Feels playful and consumer-friendly but less premium/trustworthy for financial data.
</text>
<probability>0.07</probability>
</response>

---

## Selected: **Idea A — "Obsidian Premium"**

This is the design that will be built. Every file will reference these principles.
