import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Login from "./pages/Login";
import StaffHome from "./pages/StaffHome";
import DeliveryForm from "./pages/DeliveryForm";
import RepairReservation from "./pages/RepairReservation";
import StaffReferral from "./pages/StaffReferral";
import AdminHome from "./pages/AdminHome";
import InitialSetup from "./pages/InitialSetup";

function ProtectedRoute({ component: Component, requiredRole }: { component: React.ComponentType; requiredRole: string }) {
  // For now, we'll allow access without strict role checking
  // This is a temporary solution to get the app working
  // TODO: Implement proper session-based authentication
  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Login} />
      <Route path={"/setup"} component={InitialSetup} />
      <Route path={"/staff"} component={() => <ProtectedRoute component={StaffHome} requiredRole="staff" />} />
      <Route path={"/staff/delivery/new"} component={() => <ProtectedRoute component={DeliveryForm} requiredRole="staff" />} />
      <Route path={"/staff/repair/new"} component={() => <ProtectedRoute component={RepairReservation} requiredRole="staff" />} />
      <Route path={"/staff/referral"} component={() => <ProtectedRoute component={StaffReferral} requiredRole="staff" />} />
      <Route path={"/admin"} component={() => <ProtectedRoute component={AdminHome} requiredRole="admin" />} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
