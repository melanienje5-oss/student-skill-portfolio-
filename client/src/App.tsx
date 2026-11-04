import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import { LoginPage, RegisterPage } from "./pages/Auth";
import DashboardPage from "./pages/Dashboard";
import ExplorePage from "./pages/Explore";
import AboutPage from "./pages/About";
import { PublicPortfolioPage, PortfolioPreviewPage } from "./pages/Portfolio";

function Router() {
  return <Switch>
    <Route path="/" component={Home} />
    <Route path="/about" component={AboutPage} />
    <Route path="/explore" component={ExplorePage} />
    <Route path="/login" component={LoginPage} />
    <Route path="/register" component={RegisterPage} />
    <Route path="/dashboard" component={DashboardPage} />
    <Route path="/dashboard/:section" component={DashboardPage} />
    <Route path="/portfolio-preview" component={PortfolioPreviewPage} />
    <Route path="/portfolio/:slug" component={PublicPortfolioPage} />
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

export default function App() {
  return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>;
}
