import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import LoadingIntro from "@/components/LoadingIntro";
import CustomCursor from "@/components/CustomCursor";
import { initLenis, destroyLenis } from "@/lib/lenis";
import Index from "./pages/index";
// Register page hidden — redirects to contact section
import Login from "./pages/Login";
import Dashboard from "./pages/dashboard";
import EventDetail from "./pages/EventDetail";
import EventsPage from "./pages/EventsPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Animated route wrapper — AnimatePresence needs to read location key
const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Index />} />
        <Route path="/register" element={<Navigate to="/#contact" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:slug" element={<EventDetail />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => {
  const [showLoader, setShowLoader] = useState(true);

  // Initialize Lenis globally — once, never per-page
  useEffect(() => {
    const lenis = initLenis();
    return () => {
      // Only destroy when the entire app unmounts
      destroyLenis();
    };
  }, []);

  if (showLoader) {
    return <LoadingIntro onComplete={() => setShowLoader(false)} />;
  }

  return (
    <ThemeProvider>
      <CustomCursor />
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <AnimatedRoutes />
            </BrowserRouter>
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;