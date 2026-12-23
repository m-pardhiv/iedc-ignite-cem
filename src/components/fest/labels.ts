/** Matchbox label schemes: ground, main shape, detail, lettering. */
export const LABELS = [
  { ground: "#17505F", shape: "#F7F9F8", detail: "#FFB347", text: "#FFFFFF" },
  { ground: "#FF7A2F", shape: "#06212A", detail: "#F7F9F8", text: "#06212A" },
  { ground: "#F7F9F8", shape: "#0F3D4A", detail: "#FF7A2F", text: "#06212A" },
  { ground: "#0B2E39", shape: "#FF7A2F", detail: "#FFB347", text: "#FFFFFF" },
  { ground: "#FFB347", shape: "#0F3D4A", detail: "#E5342B", text: "#06212A" },
];
export const labelFor = (index: number) => LABELS[Math.max(0, index) % LABELS.length];
