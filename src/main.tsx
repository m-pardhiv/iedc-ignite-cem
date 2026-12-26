import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// All styles load up front and in this order, with index.css last so that utility classes win.
// The pages are separate downloads, and would otherwise add theirs after it.
import "@/components/glass/glass.css";
import "@/components/lava/stone-text.css";
import "@/components/landing/landing.css";
import "@/components/intro/program-trail.css";
import "@/components/flight/flight.css";
import "@/components/events/events.css";
import "@/components/lava-rocks.css";
import "@/components/team/team.css";
import "@/components/footer.css";
import "@/components/doom/doom.css";
import "@/components/fest/fest.css";
import App from "./App";
import "./index.css";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Failed to find the root element");

const root = createRoot(rootElement);
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);