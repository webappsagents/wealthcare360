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
