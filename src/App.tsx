import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { DESK } from "@/lib/desk";

import LoadingIntro from "@/components/LoadingIntro";
import CustomCursor from "@/components/CustomCursor";
import { initLenis, destroyLenis } from "@/lib/lenis";
import { canRender3D } from "@/lib/webgl";
import { onItsOwn } from "@/lib/onItsOwn";
import { StrikeProvider } from "@/components/fest/StrikeTransition";
import "@/components/fest/fest.css";
import NotFound from "./pages/NotFound";

// Each page is its own download. The one you came for is fetched while the bulb draws, and the rest once it is quiet.
const Index = onItsOwn(() => import("./pages/index"));
const FestPage = onItsOwn(() => import("./pages/FestPage"));
const EventsPage = onItsOwn(() => import("./pages/EventsPage"));
const EventDetail = onItsOwn(() => import("./pages/EventDetail"));
const GalleryPage = onItsOwn(() => import("./pages/GalleryPage"));
const pageFor = (path: string) => (path === "/fest" ? FestPage : path === "/gallery" ? GalleryPage : path === "/events" ? EventsPage : path.startsWith("/events/") ? EventDetail : Index);

// Only the admin opens this, so visitors never download it.
const Manage = lazy(() => import("./pages/Manage"));
// Tool for rendering stills of the mascot. Not part of the production build.
const IgnoStudio = import.meta.env.DEV ? lazy(() => import("./pages/IgnoStudio")) : null;

const queryClient = new QueryClient();

// Animated route wrapper — AnimatePresence needs to read location key
const AnimatedRoutes = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Index />} />
        <Route path="/register" element={<Navigate to="/#contact" replace />} />
        {/* No public sign-in. The admin has their own link. */}
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="/fest" element={<FestPage />} />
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
    const path = window.location.pathname;
    pageFor(path).fetch();
    if (path === "/" && canRender3D()) void import("@/components/three/LandingScene").catch(() => undefined);
    // Not while the entrance plays: reading a large script in would make it stutter.
    const later = window.setTimeout(() => {
      const quiet = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 1));
      [FestPage, EventsPage, EventDetail, GalleryPage, Index].forEach((page) => quiet(() => page.fetch()));
    }, 11000);
    return () => window.clearTimeout(later);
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
          </QueryClientProvider>
        </ThemeProvider>
      )}
    </>
  );
};

export default App;