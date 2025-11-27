import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import LivePredictor from "./pages/LivePredictor";
import Founders from "./pages/Founders";
import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import Streak from "./pages/Streak";
import OracleDashboard from "./pages/OracleDashboard";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/predict"} component={Predict} />
      <Route path={"/streak"} component={Streak} />
      <Route path={"/live"} component={LivePredictor} />
      <Route path={"/admin/oracle"} component={OracleDashboard} />
      <Route path={"/founder"} component={Founders} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="dark"
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

