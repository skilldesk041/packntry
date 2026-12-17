export const MOTION_EASING = "cubic-bezier(0.22, 1, 0.36, 1)" as const;

export const MOTION_DURATIONS = {
  microMs: 150,
  interactiveMs: 220,
  drawerMs: 260,
  revealMs: 550,
  heroMs: 700,
  staggerMs: 80,
} as const;

export type RevealVariant = "fade-in" | "fade-up" | "slide-in" | "scale-in";
