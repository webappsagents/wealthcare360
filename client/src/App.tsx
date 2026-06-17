import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { TimeThemeProvider } from "./contexts/TimeThemeContext";
import { GoalsProvider } from "./contexts/GoalsContext";
import { NotificationsProvider } from "./contexts/NotificationsContext";
import DailyCheckIn from "./pages/DailyCheckIn";
import Home from "./pages/Home";
import Onboarding from "./pages/Onboarding";
import SignUp from "./pages/SignUp";
import SignIn from "./pages/SignIn";
import Dashboard from "./pages/Dashboard";
import WellnessHub from "./pages/WellnessHub";
import FinancialWellness from "./pages/FinancialWellness";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import Goals from "./pages/Goals";
import WellnessDimension from "./pages/WellnessDimension";
import NewGoal from "./pages/NewGoal";
import GoalDetail from "./pages/GoalDetail";
import EditGoal from "./pages/EditGoal";
import BankConnect from "./pages/BankConnect";
import Settings from "./pages/Settings";
import CoachHub from "./pages/CoachHub";
import CoachLogin from "./pages/coach/CoachLogin";
import CoachDashboard from "./pages/coach/CoachDashboard";
import ClientRoster from "./pages/coach/ClientRoster";
import ClientProfile from "./pages/coach/ClientProfile";
import CoachSessions from "./pages/coach/CoachSessions";
import CoachMessages from "./pages/coach/CoachMessages";
import CoachAccess from "./pages/coach/CoachAccess";
import SpendingAlerts from "./pages/coach/SpendingAlerts";
import CoachAccessAccept from "./pages/CoachAccessAccept";
import Documents from "./pages/Documents";
import Transactions from "./pages/Transactions";
import DevicesPage from "./pages/Devices";
import AdminDevices from "./pages/admin/AdminDevices";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminFinancialData from "./pages/admin/AdminFinancialData";
import Trends from "./pages/Trends";
import OnboardingSetup from "./pages/OnboardingSetup";
import ProfileSettings from "./pages/ProfileSettings";

function Router() {
  return (
    <Switch>
      {/* ── App Routes ── */}
      <Route path="/" component={Home} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/onboarding-setup" component={OnboardingSetup} />
      <Route path="/signup" component={SignUp} />
      <Route path="/signin" component={SignIn} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/wellness" component={WellnessHub} />
      <Route path="/wellness/:dimension" component={WellnessDimension} />
      <Route path="/financial" component={FinancialWellness} />
      <Route path="/notifications" component={Notifications} />
      <Route path="/profile" component={Profile} />
      <Route path="/profile-settings" component={ProfileSettings} />
      <Route path="/goals" component={Goals} />
      <Route path="/goals/new" component={NewGoal} />
      <Route path="/goals/:id/edit" component={EditGoal} />
      <Route path="/goals/:id" component={GoalDetail} />
      <Route path="/bank-connect" component={BankConnect} />
      <Route path="/checkin" component={DailyCheckIn} />
      <Route path="/settings" component={Settings} />
      <Route path="/coach" component={CoachHub} />
      <Route path="/documents" component={Documents} />
      <Route path="/transactions" component={Transactions} />
      <Route path="/devices" component={DevicesPage} />
      <Route path="/trends" component={Trends} />
      <Route path="/admin/devices" component={AdminDevices} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/financial-data" component={AdminFinancialData} />

      {/* ── Coach Access Accept (client-side) ── */}
      <Route path="/coach-access/accept" component={CoachAccessAccept} />

      {/* ── Coach Portal Routes ── */}
      <Route path="/coach-portal" component={CoachLogin} />
      <Route path="/coach-portal/dashboard" component={CoachDashboard} />
      <Route path="/coach-portal/clients" component={ClientRoster} />
      <Route path="/coach-portal/clients/:id" component={ClientProfile} />
      <Route path="/coach-portal/sessions" component={CoachSessions} />
      <Route path="/coach-portal/messages" component={CoachMessages} />
      <Route path="/coach-portal/access" component={CoachAccess} />
      <Route path="/coach-portal/clients/:clientId/alerts" component={SpendingAlerts} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TimeThemeProvider>
          <GoalsProvider>
            <NotificationsProvider>
              <TooltipProvider>
                <Toaster />
                <Router />
              </TooltipProvider>
            </NotificationsProvider>
          </GoalsProvider>
        </TimeThemeProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
