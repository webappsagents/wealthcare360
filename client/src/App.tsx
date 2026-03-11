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

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/signup" component={SignUp} />
      <Route path="/signin" component={SignIn} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/wellness" component={WellnessHub} />
      <Route path="/wellness/:dimension" component={WellnessDimension} />
      <Route path="/financial" component={FinancialWellness} />
      <Route path="/notifications" component={Notifications} />
      <Route path="/profile" component={Profile} />
      <Route path="/goals" component={Goals} />
      <Route path="/goals/new" component={NewGoal} />
      <Route path="/goals/:id/edit" component={EditGoal} />
      <Route path="/goals/:id" component={GoalDetail} />
      <Route path="/bank-connect" component={BankConnect} />
      <Route path="/checkin" component={DailyCheckIn} />
      <Route path="/settings" component={Settings} />
      <Route path="/coach" component={CoachHub} />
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
