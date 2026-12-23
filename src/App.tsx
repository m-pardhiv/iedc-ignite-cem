import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { DESK } from "@/lib/desk";
import { ThemeProvider } from "@/contexts/ThemeContext";

import LoadingIntro from "@/components/LoadingIntro";
import CustomCursor from "@/components/CustomCursor";
import { initLenis, destroyLenis } from "@/lib/lenis";
import { canRender3D } from "@/lib/webgl";
import Index from "./pages/index";
// Register page hidden — redirects to contact section
import EventDetail from "./pages/EventDetail";
import EventsPage from "./pages/EventsPage";
import FestPage from "./pages/FestPage";
import FestRegister from "./pages/FestRegister";
import GalleryPage from "./pages/GalleryPage";
import { StrikeProvider } from "@/components/fest/StrikeTransition";
import "@/components/fest/fest.css";
import NotFound from "./pages/NotFound";

// Only coordinators open this, so visitors never download it.
const Manage = lazy(() => import("./pages/Manage"));
// Tool for rendering stills of the mascot. Not part of the production build.
const IgnoStudio = import.meta.env.DEV ? lazy(() => import("./pages/IgnoStudio")) : null;

/** The header's Dashboard button only shows to someone signed in. Anyone else lands on the home page. */
const SignedInOnly = () => {
  const { user, loading } = useAuth();
  return loading ? null : <Navigate to={user ? DESK : "/"} replace />;
};

const queryClient = new QueryClient();

// Animated route wrapper — AnimatePresence needs to read location key
const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Index />} />
        <Route path="/register" element={<Navigate to="/#contact" replace />} />
        {/* No public sign-in. Coordinators have their own link. */}
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/dashboard" element={<SignedInOnly />} />
        <Route path="/fest" element={<FestPage />} />
        <Route path="/fest/register" element={<FestRegister />} />
        {IgnoStudio && <Route path="/igno-studio" element={<Suspense><IgnoStudio /></Suspense>} />}
        <Route path={DESK} element={<Suspense fallback={<div className="min-h-screen bg-mist" />}><Manage /></Suspense>} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:slug" element={<EventDetail />} />
        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  );
};

const App = () => {
  const [started, setStarted] = useState(false);
  const [loader, setLoader] = useState(true);
  const start = useCallback(() => setStarted(true), []);
  const removeLoader = useCallback(() => setLoader(false), []);

  // Fetch the landing stage while the bulb draws, so Igno's entrance follows without a gap
  useEffect(() => {
    if (window.location.pathname === "/" && canRender3D()) void import("@/components/three/LandingScene").catch(() => undefined);
  }, []);

  // Initialize Lenis globally — once, never per-page
  useEffect(() => {
    const lenis = initLenis();
    return () => {
      // Only destroy when the entire app unmounts
      destroyLenis();
    };
  }, []);

  return (
    <>
      {loader && <LoadingIntro onReady={start} onGone={removeLoader} />}
      {started && (
        <ThemeProvider>
          <CustomCursor />
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <MotionConfig reducedMotion="user">
                    <StrikeProvider>
                      <AnimatedRoutes />
                    </StrikeProvider>
                  </MotionConfig>
                </BrowserRouter>
              </TooltipProvider>
            </AuthProvider>
          </QueryClientProvider>
        </ThemeProvider>
      )}
    </>
  );
};

export default App;