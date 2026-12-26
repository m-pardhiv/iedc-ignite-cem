import { BookOpen, Code, Handshake, Rocket } from "lucide-react";

/** `pillar` is the object it belongs to: 0 the bulb, 1 the rocket, 2 the rings. */
export const programs = [
  {
    title: "Startup Incubation",
    duration: "6–12 months",
    description: "Comprehensive support for early-stage startups including mentorship, workspace, and funding opportunities.",
    features: ["Dedicated workspace", "1:1 mentorship", "Funding connections", "Legal support"],
    icon: Rocket,
    pillar: 1,
  },
  {
    title: "Entrepreneur Bootcamp",
    duration: "3 months",
    description: "Intensive program covering all aspects of entrepreneurship from ideation to business model validation.",
    features: ["Weekly workshops", "Industry experts", "Peer networking", "Demo day"],
    icon: BookOpen,
    pillar: 1,
  },
  {
    title: "Mentorship Program",
    duration: "Ongoing",
    description: "Connect with successful entrepreneurs and industry leaders for personalized guidance and support.",
    features: ["Expert mentors", "Monthly sessions", "Industry insights", "Network access"],
    icon: Handshake,
    pillar: 2,
  },
  {
    title: "Tech Innovation Lab",
    duration: "4 months",
    description: "Focus on technology-driven solutions with access to cutting-edge tools and resources.",
    features: ["Latest tech stack", "Research support", "Patent guidance", "Tech partnerships"],
    icon: Code,
    pillar: 0,
  },
];
