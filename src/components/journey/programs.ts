import { BookOpen, Code, Handshake, Rocket } from "lucide-react";

export const programs = [
  {
    title: "Startup Incubation",
    duration: "6–12 months",
    description: "Comprehensive support for early-stage startups including mentorship, workspace, and funding opportunities.",
    features: ["Dedicated workspace", "1:1 mentorship", "Funding connections", "Legal support"],
    icon: Rocket,
  },
  {
    title: "Entrepreneur Bootcamp",
    duration: "3 months",
    description: "Intensive program covering all aspects of entrepreneurship from ideation to business model validation.",
    features: ["Weekly workshops", "Industry experts", "Peer networking", "Demo day"],
    icon: BookOpen,
  },
  {
    title: "Mentorship Program",
    duration: "Ongoing",
    description: "Connect with successful entrepreneurs and industry leaders for personalized guidance and support.",
    features: ["Expert mentors", "Monthly sessions", "Industry insights", "Network access"],
    icon: Handshake,
  },
  {
    title: "Tech Innovation Lab",
    duration: "4 months",
    description: "Focus on technology-driven solutions with access to cutting-edge tools and resources.",
    features: ["Latest tech stack", "Research support", "Patent guidance", "Tech partnerships"],
    icon: Code,
  },
];
export type Program = (typeof programs)[number];

/** Two things from each program, mixed up, so you can start from what you need. */
export const needs = [0, 1].flatMap((pick) => programs.map((p, i) => ({ text: p.features[pick * 2], program: i })));

export const pillars = ["Innovation", "Entrepreneurship", "Community"];
