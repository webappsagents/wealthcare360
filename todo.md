# WealthCare 360 — Coach Dashboard TODO

## Database & Backend
- [x] Extend schema: coachProfiles, coachClientAccess, goals, checkIns, coachSessions, messages, coachNotes
- [x] Run db:push migration
- [x] Server routers: coach auth, client management, goals CRUD, check-ins, sessions, messages, notes
- [x] validateInviteToken and denyCoachAccess procedures added

## Coach Authentication
- [x] Coach login page (/coach-portal)
- [x] Coach role enforcement (protectedProcedure + role check)
- [x] Redirect non-coaches away from portal pages

## Coach Dashboard Layout
- [x] CoachLayout sidebar with nav (Overview, Clients, Sessions, Messages, Access, Settings)
- [x] Coach profile header with avatar and name
- [x] Obsidian dark theme matching app design system

## Client Roster
- [x] Client list page with search/filter
- [x] Client card: avatar, name, wellness score, active goals, last check-in
- [x] Client profile detail page with tabs

## Goal Management (per client)
- [x] View all client goals grouped by status (active/completed/other)
- [x] Add new goal for client (dimension, title, description, target date, coach notes)
- [x] Edit goal (progress slider, status, coach notes)
- [x] Remove/cancel goal with confirmation
- [x] Private coach notes per goal

## Wellness Tracking
- [x] Client wellness scores grid (8 dimensions with color bars)
- [x] Check-in history timeline with per-dimension scores
- [x] Latest check-in overview on profile page

## Sessions & Scheduling
- [x] Upcoming and past sessions list
- [x] Schedule new session (client, date/time, type, duration, topic)
- [x] Mark complete / cancel session actions

## Messaging
- [x] Message thread per client (split-panel layout)
- [x] Send/receive messages with Enter key support
- [x] Client selector sidebar

## Access Control
- [x] Coach invite link generation (copies to clipboard)
- [x] Access status management (pending/active/revoke)
- [x] Client grant-access page (/coach-access/accept?token=...)
- [x] Client deny/accept flow with privacy info
- [x] How-it-works explainer on Access page

## Polish
- [x] Empty states for all sections
- [x] Loading skeletons
- [x] Toast notifications throughout
- [x] Responsive grid layouts
- [x] Unit tests (9 passing)

## Coach Access in Settings
- [x] Add Coach Access section to Settings page
- [x] Show list of coaches with active/pending/revoked status
- [x] Revoke coach access button with confirmation
- [x] Privacy explainer card
- [x] Empty state when no coaches connected

## Direct Message to Coach from Settings
- [x] Message button on each active coach card in Coach Access section
- [x] Slide-up message sheet with full conversation thread
- [x] Send message input with submit (Enter key + button)
- [x] Load message history between user and coach
- [x] Real-time optimistic message updates
- [x] Unread message count badge on coach card

## Secure Document Portal
- [x] DB schema: documents table (id, ownerId, coachId, fileName, fileKey, fileUrl, mimeType, sizeBytes, category, isSharedWithCoach, uploadedAt)
- [x] Server: uploadDocument procedure (presigned S3 put + DB record)
- [x] Server: listDocuments procedure (client sees own docs, coach sees shared docs)
- [x] Server: deleteDocument procedure (owner only)
- [x] Server: getDocumentDownloadUrl procedure (presigned GET, access-controlled)
- [x] Client: Documents page with upload button, file list, category filter, share toggle
- [x] Client: Secure upload flow with progress indicator and file type validation
- [x] Coach Portal: Documents tab on client profile page
- [x] Route: /documents added to app navigation

## Transaction Viewer (120 Days)
- [x] DB schema: transactions table (id, userId, accountId, date, description, amount, currency, category, customCategory, merchantName, pending)
- [x] Server: getTransactions procedure (120-day filter, pagination)
- [x] Server: categorizeTransaction procedure (update custom category)
- [x] Server: getTransactionSummary procedure (totals by category)
- [x] Client: Transactions page with 120-day range, search, category filter, sort
- [x] Client: Category editor (tap transaction to reassign category)
- [x] Client: Spending summary chart (Recharts bar/donut by category)
- [x] Coach Portal: Transactions tab on client profile (read-only + categorize)
- [x] Route: /transactions added to app navigation

## Plaid Webhook Integration
- [ ] Extend transactions schema: add plaidTransactionId unique field, accountId, plaidAccountId
- [ ] Server: POST /api/plaid/webhook Express route (outside tRPC) to receive Plaid events
- [ ] Server: syncPlaidTransactions procedure — fetch 120-day transactions from Plaid API and upsert
- [ ] Server: Plaid webhook signature verification (x-plaid-verification header)
- [ ] Server: Handle TRANSACTIONS_SYNC, DEFAULT_UPDATE, HISTORICAL_UPDATE event types
- [ ] Client: "Sync Now" button on Transactions page to trigger manual sync
- [ ] Client: Last synced timestamp display on Transactions page

## Document Sharing Toggle
- [ ] Server: toggleDocumentShare procedure (sets/clears sharedWithCoachId)
- [ ] Client: Share toggle on each document card in Documents page
- [ ] Client: Visual indicator showing which coach the doc is shared with
- [ ] Client: Only show toggle when user has an active coach connection

## Spending Alert System
- [ ] DB schema: spendingAlerts table (id, coachId, clientId, category, thresholdAmount, period, isActive)
- [ ] Server: createAlert, updateAlert, deleteAlert, listAlerts procedures (coach only)
- [ ] Server: checkAndFireAlerts — called after transaction sync, compares spend vs thresholds
- [ ] Server: notifyOwner integration — fires notification to coach when threshold breached
- [ ] Coach Portal: Spending Alerts tab on client profile (set category + amount + period)
- [ ] Client: Alert badge on Transactions page when a threshold is near/exceeded

## Follow-Up Features (Round 3)
- [ ] Plaid API secrets integration (PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ENV) — deferred by client
- [x] Wellness trend chart in Coach Portal client profile (Recharts line chart per dimension)
- [x] Unread message badge on Coach Hub bottom nav tab (red dot / count)
- [x] Poll getMessagesWithCoach every 30s for unread count

## Follow-Up Features (Round 4)
- [x] Mark messages as read when thread is opened in Settings Coach Access
- [x] Wellness Score Over Time chart on client Dashboard (Recharts line chart, 30-day history, dimension filter pills)
- [ ] Plaid API secrets integration (PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ENV) — deferred, client setting up account

## Personalized User Profile (Live Auth Data)
- [x] Replace hardcoded "Jordan Davis" in Dashboard with real user name from auth
- [x] Replace hardcoded avatar initials in Dashboard header with real user initials
- [x] Replace hardcoded name/email in Profile page with live auth data
- [x] Replace hardcoded name/email in Settings page with live auth data
- [x] Add user avatar initials circle wherever profile photo would appear
- [x] Add profile completion nudge if name/email is missing
- [x] Extend users table with avatarUrl, bio, phone fields (optional)
- [x] Add updateProfile tRPC procedure so users can edit their name/bio

## UI Update — Circular Progress Wheels
- [x] Replace horizontal progress bars in Wellness Dimensions with circular SVG ring wheels
- [x] Show all 8 dimensions (not just 4)
- [x] Each wheel shows: dimension icon, name, percentage inside the ring

## AI Activity Prompt Cards (Dimensions Below 70%)
- [x] Add getActivitySuggestions tRPC procedure to server/routers/wellness.ts
- [x] Procedure accepts array of {dimension, score} objects below 70% threshold
- [x] Call invokeLLM server-side with JSON schema response_format for structured suggestions
- [x] Return {dimension, icon, color, activity, description, tip} per low-scoring dimension
- [x] Add AI activity prompt cards section to Dashboard.tsx below wellness dimension wheels
- [x] Cards styled to match Obsidian Premium dark theme with dimension-specific accent colors
- [x] Show dimension name, icon, AI-suggested activity title, brief description, and action tip
- [x] Loading skeleton while AI suggestions are fetching
- [x] Empty state when all dimensions are above 70%
- [x] Vitest tests remain passing (9/9)

## Live Check-In Scores + Mark as Done on AI Prompt Cards
- [x] Wire WELLNESS_DIMS scores on Dashboard to live getLatestCheckIn data (scale 1-10 → 0-100)
- [x] Fall back to static scores when no check-in exists yet
- [x] Overall wellness score card also reflects live check-in average
- [x] AI prompt query re-evaluates low-scoring dims from live data
- [x] Add "Mark as Done" checkmark button to each AI prompt card
- [x] Dismissed cards stored in localStorage keyed by dimension + today's date
- [x] Dismissed cards hidden from the list; section header shows remaining count
- [x] Section disappears entirely when all low-scoring dims are marked done for the day
- [x] Vitest tests remain passing (9/9)

## Fitbit & Oura Ring Device Integration
- [x] Add device_connections table (userId, provider, accessToken, refreshToken, tokenExpiry, providerUserId, connectedAt)
- [x] Add device_data table (userId, provider, date, steps, heartRate, hrv, sleepScore, sleepDuration, readinessScore, calories, activeMinutes, spo2, rawJson)
- [x] Push DB schema migration (pnpm db:push)
- [x] Build devices tRPC router: getConnections, getAuthUrl, handleCallback, disconnect, syncData
- [x] Fitbit OAuth2 PKCE flow: redirect to Fitbit auth, handle callback, store tokens
- [x] Oura Ring OAuth2 flow: redirect to Oura auth, handle callback, store tokens
- [x] Token refresh logic for both providers
- [x] Data sync: fetch Fitbit activity + sleep + heart rate data and store in device_data
- [x] Data sync: fetch Oura readiness + sleep + activity data and store in device_data
- [x] Build /devices page: list connected devices, connect/disconnect buttons, last sync time
- [x] Device setup cards with provider branding (Fitbit teal, Oura dark)
- [x] User Profile page: device data section showing latest metrics per connected device
- [x] Physical wellness dimension score updated from device data (steps, sleep, heart rate)
- [x] Admin panel /admin/devices: table of all users + connected devices + last sync + key metrics
- [x] Admin can view per-user device data history
- [x] Vitest tests for device router procedures (9 tests, 18 total passing)

## Auto-Sync + Physical Score + Admin Nav (Round 5)
- [x] Add adminSyncAllDevices tRPC procedure to devices router (iterates all active connections, refreshes tokens, syncs data)
- [x] Add POST /api/heartbeat/device-sync Express route (secret-key protected) that calls adminSyncAllDevices
- [x] Set up daily 6 AM heartbeat schedule via node-cron (in-process, 06:00 UTC)
- [x] Wire Physical dimension score on Dashboard to live device data (steps, sleep, resting HR formula)
- [x] Add getPhysicalScore tRPC query to devices router (returns computed 0-100 score for current user)
- [x] Add "Device Health" nav item to CoachLayout sidebar (admin-only, links to /admin/devices)
- [x] Vitest tests remain passing (18 total)

## HEARTBEAT_SECRET + Physical Label + Sparklines (Round 6)
- [ ] Add HEARTBEAT_SECRET env var via webdev_request_secrets
- [ ] Add Physical score source sub-label ("via Fitbit" / "via Oura") beneath Physical ring on Dashboard
- [ ] Add devices.getHistory tRPC query returning 7 days of data per provider
- [ ] Build 7-day sparkline chart on Profile device cards (steps for Fitbit, readiness for Oura)
- [x] Vitest tests remain passing (18 total)

## Physical Badge + Sparklines + Last Synced (Round 7)
- [x] Add "via Fitbit" / "via Oura" source badge beneath Physical dimension ring on Dashboard
- [x] Add getDeviceHistory tRPC query returning 7 days of data per provider
- [x] Build 7-day sparkline chart on Profile device cards (steps for Fitbit, readiness score for Oura)
- [x] Add "Last synced X ago" timestamp to each device card on the Devices page
- [x] Vitest tests remain passing (18 total)

## Round 8: Notifications + Trends + Plaid

### Daily Check-in Reminder Notifications
- [ ] Add daily 8 PM UTC cron job in scheduler.ts to check users who haven't checked in today
- [ ] Call notifyOwner (and per-user notification API) for each user missing today's check-in
- [ ] Add wellness.getTodayCheckInStatus tRPC query (returns boolean hasCheckedInToday)
- [ ] Show in-app reminder banner on Dashboard when user hasn't checked in by evening

### 30-Day Wellness Trend Chart
- [ ] Add wellness.getTrend tRPC query returning last 30 days of check-in scores per dimension
- [ ] Build /trends page with multi-line recharts LineChart (one line per dimension)
- [ ] Add Trends nav item to AppShell bottom navigation
- [ ] Add dimension filter toggles to show/hide individual dimension lines
- [ ] Add overall score trend line in accent color

### Plaid Bank Account Linking
- [ ] Add plaid_connections and plaid_accounts tables to drizzle/schema.ts
- [ ] Push DB schema migration (pnpm db:push)
- [ ] Build plaid tRPC router: createLinkToken, exchangePublicToken, getAccounts, syncTransactions, disconnect
- [ ] Implement Plaid Link token creation (server-side, sandbox mode)
- [ ] Implement public token exchange and access token storage
- [ ] Sync accounts and recent transactions (last 30 days) into plaid_accounts table
- [ ] Calculate Financial wellness score from account balances, spending ratio, savings rate
- [ ] Wire Financial dimension score on Dashboard to live Plaid-derived score
- [ ] Build Plaid connect UI on /profile or /devices page
- [ ] Show account balances and spending summary on Profile
- [ ] Vitest tests remain passing (18 total)

## Round 9: Plaid on Devices + Trend Charts on Wellness Detail

- [ ] Add Plaid bank account connect card to Devices page (createLinkToken + exchangePublicToken)
- [ ] Show linked bank accounts on Devices page with last-synced timestamp and unlink button
- [ ] Wire 30-day trend chart into Wellness dimension detail pages
- [ ] Add Trends nav item to bottom navigation
- [ ] Vitest tests remain passing (18 total)


## Round 11: App Links + Biometric Auth + CAPACITOR.md

- [ ] Add /.well-known/assetlinks.json Express endpoint for Android App Links
- [ ] Add assetlinks.json content with SHA-256 certificate fingerprint placeholder
- [ ] Implement biometric authentication with @capacitor-community/biometric-auth
- [ ] Add server-side biometric token tRPC procedure (issue short-lived token on re-auth)
- [ ] Add useBiometric custom hook for biometric availability check and prompt
- [ ] Add biometric login button to the app login/splash screen
- [ ] Add biometric toggle in Profile settings (enable/disable)
- [ ] Update CAPACITOR.md with Xcode simulator steps
- [ ] Update CAPACITOR.md with biometric setup instructions for iOS and Android
- [ ] Vitest tests remain passing (18 total)

## Profile Page DB Persistence

- [x] Add user_profiles table to drizzle/schema.ts (displayName, bio, phone, location, birthday, pronouns, occupation, avatarUrl, goals, wellness preferences)
- [x] Push DB schema migration (pnpm db:push)
- [x] Build server/routers/profile.ts with getProfile, updateProfile, uploadAvatar procedures
- [x] Register profileRouter in server/routers.ts
- [x] Rewrite Profile.tsx to load all fields from DB via trpc.profile.getProfile on mount
- [x] Edit Profile bottom sheet modal with all 7 editable fields (displayName, bio, phone, location, birthday, pronouns, occupation)
- [x] Save changes via trpc.profile.updateProfile mutation with success/error toast
- [x] Avatar upload via file picker → base64 → trpc.profile.uploadAvatar → S3 → DB
- [x] Display profile detail pills (location, occupation, pronouns) and bio under avatar
- [x] Wellness radar chart wired to live getLatestCheckIn data with static fallback
- [x] Logout button wired to auth.logout()
- [x] Fix TypeScript errors: sonner toast import, checkIn cast via unknown
- [x] 18/18 vitest tests passing

## Notifications Page Design Fix

- [x] Unified card backgrounds — all cards use the same glass-morphism surface (no mixed light/dark)
- [x] Fixed text contrast — title, body, timestamp, and action label all use correct theme tokens
- [x] Filter pill row now scrolls horizontally without clipping (negative margin bleed technique)
- [x] Unread dot has a glow effect matching the category accent color
- [x] Consistent border radius (rounded-2xl) across all cards and buttons
- [x] Customize banner upgraded with gradient shadow and white CTA button
- [x] 0 TypeScript errors, 18/18 tests passing

## Personalization + Webhook System (5 Layers)

### Layer 0: Schema
- [ ] Add `user_events` table (id, userId, type, metadata JSON, createdAt)
- [ ] Add `smart_nudges` table (id, userId, type, message, triggeredAt, readAt)
- [ ] Extend `user_profiles` with onboarding fields: primaryGoal, biggestChallenge, wantsBank, wantsFitness (already has reminderTime)
- [ ] Run pnpm db:push

### Layer 1: Onboarding Flow
- [ ] Build Onboarding.tsx — 5-step full-screen wizard (primaryGoal, biggestChallenge, reminderTime, wantsBank, wantsFitness)
- [ ] Apple-style card-swipe transitions between steps, progress dots, skip option
- [ ] On complete: call trpc.profile.updateProfile with answers + set onboardingCompleted=true
- [ ] Redirect to Dashboard after completion
- [ ] Gate: if user is logged in and onboardingCompleted=false, redirect to /onboarding before any other page
- [ ] Register /onboarding route in App.tsx

### Layer 2: Dynamic AI Dashboard Greeting
- [ ] Add trpc.insights.getDashboardGreeting procedure (protectedProcedure)
- [ ] Procedure fetches: user name, time of day, streak, lowest dimension from latest check-in, primaryGoal from profile
- [ ] Calls invokeLLM server-side to generate a 1-2 sentence personalized greeting
- [ ] Replace static "Good morning" header on Dashboard with live AI greeting
- [ ] Show skeleton while loading, fall back to static greeting on error

### Layer 3: Plaid Webhooks
- [ ] Add POST /api/webhooks/plaid Express route (outside tRPC)
- [ ] Verify Plaid webhook signature using x-plaid-verification header
- [ ] Handle TRANSACTIONS_SYNC, DEFAULT_UPDATE, HISTORICAL_UPDATE event types
- [ ] On valid event: call syncPlaidTransactions for the affected userId
- [ ] Recalculate Financial wellness score after sync
- [ ] Push in-app smart nudge: "Your financial data was just updated"
- [ ] Log webhook event to user_events table

### Layer 4: Smart Nudges Cron Job
- [ ] Add daily 7 AM UTC cron job in scheduler.ts
- [ ] For each user: check Physical score drop >10pts vs last week
- [ ] For each user: check spending category exceeding 30-day average by 20%
- [ ] For each user: check if no check-in in last 3 days
- [ ] For triggered conditions: call invokeLLM to generate personalized 1-sentence nudge
- [ ] Insert nudge into smart_nudges table
- [ ] Surface smart_nudges on Notifications page (merged with existing notifications)
- [ ] Add trpc.nudges.getUnread and trpc.nudges.markRead procedures

### Layer 5: Profile Insights Section
- [ ] Add trpc.insights.getProfileInsights procedure
- [ ] Returns: currentStreak, mostImprovedDimension, totalCheckIns, daysAsMember, wellnessPersonalityLabel (AI-generated)
- [ ] AI personality label uses top 2 dimensions + engagement pattern (e.g. "Consistent Achiever", "Financial Optimizer")
- [ ] Add Profile Insights card to Profile page above the settings sections
- [ ] Show streak flame, check-in count, most-improved badge, personality label chip
- [ ] Log user_events when check-in completed, goal created, document uploaded

## OAuth Sign-Up Fix — User Data Persistence

- [x] Root cause identified: SignUp.tsx and SignIn.tsx were not wired to real Manus OAuth — they used fake setTimeout redirects
- [x] Updated const.ts with saveSignupDraft / loadSignupDraft / clearSignupDraft helpers using sessionStorage
- [x] Updated getLoginUrl to support returnPath parameter encoded in OAuth state
- [x] Fixed sdk.ts decodeState to handle both old (plain base64 URL) and new (JSON) state formats
- [x] Fixed oauth.ts to call db.seedProfileOnFirstLogin after upsertUser on every OAuth callback
- [x] Added seedProfileOnFirstLogin to db.ts — uses INSERT IGNORE so it only seeds once per user
- [x] Wired SignUp.tsx to save draft to sessionStorage then redirect to real Manus OAuth
- [x] Wired SignIn.tsx to redirect to real Manus OAuth
- [x] OnboardingSetup.tsx loads signup draft on mount, pre-fills answers, persists displayName/phone/birthday immediately
- [x] 0 TypeScript errors, 18/18 tests passing

## Profile Settings Page

- [x] Build /profile-settings page with sections for Personal Info (phone, DOB) and Wellness Goals (primaryGoal, biggestChallenge, reminderTime)
- [x] Inline edit fields with tap-to-edit UX — no modal required
- [x] Phone field: formatted input with country code prefix
- [x] Date of birth: native date picker with formatted display
- [x] Primary goal: visual card selector matching OnboardingSetup options
- [x] Biggest challenge: visual chip selector
- [x] Reminder time: time picker with preset options
- [x] Save button per section with optimistic update and success toast
- [x] Load current values from trpc.profile.getProfile on mount
- [x] Register /profile-settings route in App.tsx
- [x] Add "Edit Profile Settings" entry point from Profile page (Personal Information row)
- [x] 0 TypeScript errors, 18/18 tests passing

## User Data Flow Audit Fixes

- [x] Fix 1: Goals are stored in localStorage with a shared key — not user-scoped. Rewrote GoalsContext to use tRPC DB calls (goals table). All goal pages (Goals, GoalDetail, NewGoal, EditGoal) now use DB-backed data.
- [x] Fix 2: Notifications use localStorage with seed data — not user-scoped. Rewrote Notifications page to use trpc.nudges router for real per-user smart nudges.
- [x] Fix 3: Profile stats (Streak "12d", Check-ins "47", Goals Met "89%") were hardcoded. Added getWellnessStats procedure to wellness router; Profile page now shows real streak, check-in count, and goals-met % from DB.
- [x] Fix 4: WellnessDimension goals section used currentValue/targetValue/unit fields that no longer exist. Updated to use progress field.
- [x] Fix 5: GoalsContext SEED_GOALS replaced with empty state + "Create your first goal" CTA for new users.
- [x] Added goalsRouter to server/routers.ts with getGoals, createGoal, updateGoal, deleteGoal procedures wired to the goals DB table.
- [x] Added nudgesRouter to server/routers.ts with getNudges, getUnreadCount, markRead, markAllRead procedures.
- [x] Added getWellnessStats procedure to wellness router (streak + totalCheckIns from check_ins table).
- [x] 0 TypeScript errors, 18/18 tests passing.

## Wellness Wheel Live Data Fix

- [ ] Audit Dashboard wellness score pipeline — find all static/default score sources
- [ ] Build getDimensionScores server procedure: compute all 8 scores from check-ins, device data, goals, and profile
- [ ] Physical score: derive from device_data (steps, sleep, heart rate) when device connected, else from check-in physical score
- [ ] Financial score: derive from transactions (spending ratio, savings rate) when Plaid connected, else from check-in financial score
- [ ] All other 6 dimensions: derive from latest check-in scores (scaled 1-10 → 0-100)
- [ ] Goals bonus: add up to +5 pts per dimension for each active goal in that dimension with progress > 50%
- [ ] Wire Dashboard WELLNESS_DIMS to getDimensionScores — replace static fallback array
- [ ] Overall wellness score card reflects real average of all 8 dimension scores
- [ ] Show "No data yet — complete a check-in" empty state when user has no check-ins
- [ ] 0 TypeScript errors, 18/18 tests passing

## Wellness Wheel Empty State + Private Data Redesign

- [ ] Add getDimensionScores to wellness router — returns null scores (no defaults) when user has no data
- [ ] Remove all defaultScore hardcoded values from Dashboard DIM_META array
- [ ] New user state: show empty rings (0% arc, greyed out) with a single CTA card: "Set your first goal to begin your wellness journey"
- [ ] CTA card routes to /goals/new — user sets a goal for a dimension to activate that wheel
- [ ] After goal is set but before check-in: wheel shows goal-linked ring outline with "Complete a check-in to score this dimension"
- [ ] After first check-in: wheel shows real score derived from check-in + goals progress
- [ ] Remove hardcoded Balance/Savings/Spent financial cards (show "Connect your bank" CTA instead)
- [ ] Remove hardcoded Weekly Spending chart line (show empty state when no Plaid data)
- [ ] Overall wellness score shows "--" until user has at least one check-in
- [ ] All data is scoped to ctx.user.id — no user can see another user's goals or scores
- [ ] 0 TypeScript errors, 18/18 tests passing

## Google & Apple Sign In

- [ ] Add Google OAuth server route GET /api/auth/google and GET /api/auth/google/callback
- [ ] Add Apple Sign In server route GET /api/auth/apple and POST /api/auth/apple/callback
- [ ] Handle OAuth callbacks: upsert user row, set JWT session cookie, redirect to /onboarding-setup or /dashboard
- [ ] Wire Google button on SignIn.tsx to redirect to /api/auth/google
- [ ] Wire Apple button on SignIn.tsx to redirect to /api/auth/apple
- [ ] Wire Google button on SignUp.tsx SocialButton to redirect to /api/auth/google
- [ ] Wire Apple button on SignUp.tsx SocialButton to redirect to /api/auth/apple
- [ ] Request GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET secrets
- [ ] Request APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY secrets
- [ ] 0 TypeScript errors, 18/18 tests passing

## MVP Tier Fixes (from wealthcare360_mvp_tiers.pdf)
- [ ] Fix FinancialWellness.tsx hardcoded data — replace monthlyData, ACCOUNTS, CATEGORIES with empty state + "Connect your bank" CTA
- [ ] Add wealthcare360.live to Vite allowedHosts in vite.config.ts
- [ ] Update Transactions page empty state — remove Plaid reference, keep "Load Demo Data" as clearly-labeled fallback
- [ ] Build CSV transaction import fallback — server tRPC route + UI upload flow

## MVP Tier Fixes (from wealthcare360_mvp_tiers.pdf)
- [x] Fix FinancialWellness.tsx hardcoded data — replaced with live tRPC data + empty state + "Connect Bank" CTA
- [x] Add wealthcare360.live and www.wealthcare360.live to Vite allowedHosts
- [x] Update Transactions empty state — removed Plaid reference, clarified demo button as "Load Sample Data (Demo)"
- [x] Build CSV transaction import — POST /api/transactions/import-csv (multer + csv-parse) + Upload button in Transactions header + Import CSV button in empty state

## Profile + Admin Financial Data (MVP)
- [x] Add incomeRange field to userProfiles schema
- [x] Update profile router to accept and return incomeRange
- [x] Wire Sign Up income range dropdown to save to DB
- [x] Build /admin/users page — list all users with search
- [x] Build admin CSV upload per user — assign transactions to any user
- [x] Build one-click demo dataset — apply pre-built CSV to any user
- [x] Register /admin/users route in App.tsx
- [x] Add admin nav link for Users panel

## Native Email/Password Auth (Remove Manus OAuth)
- [ ] Add passwordHash field to users schema
- [ ] Install bcryptjs for password hashing
- [ ] Build POST /api/auth/register — hash password, create user, set JWT cookie
- [ ] Build POST /api/auth/login — verify password, set JWT cookie
- [ ] Build POST /api/auth/logout — clear JWT cookie
- [ ] Build GET /api/auth/me — return current user from JWT
- [ ] Update tRPC context to read JWT from cookie (not Manus OAuth)
- [ ] Update useAuth hook to call /api/auth/me instead of Manus OAuth
- [ ] Wire SignUp page to POST /api/auth/register
- [ ] Wire SignIn page to POST /api/auth/login
- [ ] Remove all getLoginUrl() / Manus OAuth redirect calls from UI
- [ ] Run db:push to add passwordHash column

## Native Email/Password Auth (Remove Manus OAuth)
- [x] Add passwordHash field to users schema
- [x] Install bcryptjs for password hashing
- [x] Add getUserByEmail and setPasswordHash helpers to db.ts
- [x] Build /api/auth/register endpoint (bcrypt hash, upsert user, set JWT cookie)
- [x] Build /api/auth/login endpoint (verify hash, set JWT cookie)
- [x] Build /api/auth/logout endpoint (clear cookie)
- [x] Build /api/auth/me endpoint (verify JWT, return user)
- [x] Update getLoginUrl() to point to /signin instead of manus.im
- [x] Wire SignIn.tsx to call /api/auth/login with error display
- [x] Wire SignUp.tsx to call /api/auth/register with error display and loading state

## Admin Financial Data Dashboard
- [x] Update CSV import route to support admin targetUserId override
- [x] Build AdminFinancialData page with drag-and-drop upload, user selector, CSV preview
- [x] Add batch "apply to all users" option
- [x] Register /admin/financial-data route in App.tsx
- [x] Add nav link in AdminUsers and AdminDevices headers
- [x] Write vitest for admin CSV import route
