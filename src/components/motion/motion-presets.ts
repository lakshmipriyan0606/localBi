/**
 * localBi Enterprise Motion Presets & Physics Curves
 * Production-grade timing, easings, and animation variants for Motion for React.
 * Strictly respects prefers-reduced-motion and enterprise UI responsiveness.
 */

import type { Variants, Transition } from 'motion/react';

// Core Timing Constants (in seconds)
export const DURATION_MICRO = 0.14; // 140ms: micro-interactions, icons, chevrons
export const DURATION_FAST = 0.18; // 180ms: buttons, tooltips, compact controls
export const DURATION_TABS = 0.22; // 220ms: tabs, pills, accordions
export const DURATION_ENTRANCE = 0.28; // 280ms: cards, section entrances
export const DURATION_DIALOG = 0.22; // 220ms: modals, popovers, drawers
export const DURATION_CHART = 0.45; // 450ms: chart series fills & bar rises

// Easing Curves
export const EASE_ENTERPRISE = [0.16, 1, 0.3, 1] as const;
export const EASE_OUT_QUAD = [0.25, 0.46, 0.45, 0.94] as const;
export const EASE_IN_OUT = [0.4, 0, 0.2, 1] as const;

// Spring Physics
export const SPRING_SUBTLE: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 32,
  mass: 0.8,
};

export const SPRING_LAYOUT: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 30,
};

export const SPRING_DRAWER: Transition = {
  type: 'spring',
  stiffness: 340,
  damping: 34,
};

// Transition Presets
export const TRANSITION_ENTRANCE: Transition = {
  duration: DURATION_ENTRANCE,
  ease: EASE_ENTERPRISE,
};

export const TRANSITION_FAST: Transition = {
  duration: DURATION_FAST,
  ease: EASE_ENTERPRISE,
};

export const TRANSITION_MICRO: Transition = {
  duration: DURATION_MICRO,
  ease: EASE_ENTERPRISE,
};

// Fade Up (subtle 6-8px rise)
export const fadeUpVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 7,
  },
  visible: (customDelay: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION_ENTRANCE,
      ease: EASE_ENTERPRISE,
      delay: customDelay,
    },
  }),
  exit: {
    opacity: 0,
    y: -4,
    transition: {
      duration: DURATION_FAST,
      ease: EASE_ENTERPRISE,
    },
  },
};

// Pure Fade In (zero translation, for reduced motion & overlays)
export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (customDelay: number = 0) => ({
    opacity: 1,
    transition: {
      duration: DURATION_ENTRANCE,
      ease: EASE_ENTERPRISE,
      delay: customDelay,
    },
  }),
  exit: {
    opacity: 0,
    transition: {
      duration: DURATION_FAST,
      ease: EASE_ENTERPRISE,
    },
  },
};

// Staggered Container for Zone / Grid orchestration
export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045, // 45ms between sibling cards
      delayChildren: 0.02,
    },
  },
};

// Faster stagger for table rows
export const tableStaggerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.025, // 25ms between rows
      delayChildren: 0.01,
    },
  },
};

export const tableRowVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 3,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION_FAST,
      ease: EASE_ENTERPRISE,
    },
  },
};

// KPI Card Hover & Selection Physics
export const cardHoverMotion = {
  rest: {
    y: 0,
    scale: 1,
    transition: { duration: DURATION_FAST, ease: EASE_ENTERPRISE },
  },
  hover: {
    y: -1.5,
    scale: 1,
    transition: { duration: DURATION_FAST, ease: EASE_ENTERPRISE },
  },
  tap: {
    scale: 0.99,
    y: 0,
    transition: { duration: DURATION_MICRO, ease: EASE_ENTERPRISE },
  },
};

// Dialog / Modal Transitions (restrained 0.98 -> 1 scale)
export const dialogScaleVariants: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.98,
    y: 6,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: DURATION_DIALOG,
      ease: EASE_ENTERPRISE,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 4,
    transition: {
      duration: DURATION_FAST,
      ease: EASE_ENTERPRISE,
    },
  },
};

export const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: DURATION_FAST, ease: 'easeOut' },
  },
  exit: {
    opacity: 0,
    transition: { duration: DURATION_MICRO, ease: 'easeIn' },
  },
};

// Mobile Drawer Transitions
export const drawerSlideVariants: Variants = {
  hidden: {
    x: '-100%',
    transition: SPRING_DRAWER,
  },
  visible: {
    x: 0,
    transition: SPRING_DRAWER,
  },
  exit: {
    x: '-100%',
    transition: {
      duration: DURATION_FAST,
      ease: [0.32, 0, 0.67, 0],
    },
  },
};

// Dropdown / Popover Transitions
export const dropdownVariants: Variants = {
  hidden: {
    opacity: 0,
    y: -4,
    scale: 0.98,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: DURATION_FAST,
      ease: EASE_ENTERPRISE,
    },
  },
  exit: {
    opacity: 0,
    y: -3,
    scale: 0.98,
    transition: {
      duration: DURATION_MICRO,
      ease: 'easeIn',
    },
  },
};

// Accordion Collapsible
export const accordionVariants: Variants = {
  collapsed: {
    height: 0,
    opacity: 0,
    transition: {
      height: { duration: DURATION_FAST, ease: EASE_ENTERPRISE },
      opacity: { duration: DURATION_MICRO },
    },
  },
  expanded: {
    height: 'auto',
    opacity: 1,
    transition: {
      height: { duration: DURATION_TABS, ease: EASE_ENTERPRISE },
      opacity: { duration: DURATION_FAST, delay: 0.05 },
    },
  },
};

// Tab Panel Cross-Fade
export const tabPanelVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 4,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: DURATION_FAST,
      ease: EASE_ENTERPRISE,
    },
  },
  exit: {
    opacity: 0,
    y: -3,
    transition: {
      duration: DURATION_MICRO,
      ease: 'easeIn',
    },
  },
};

// Reduced-Motion Safe Variant Provider
export function getAccessibleVariants(variants: Variants, prefersReduced: boolean | null): Variants {
  if (!prefersReduced) return variants;

  // Strips all translateY/scale/rotate, keeping pure subtle opacity fades
  return {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { duration: DURATION_FAST, ease: 'easeOut' },
    },
    exit: {
      opacity: 0,
      transition: { duration: DURATION_MICRO, ease: 'easeIn' },
    },
  };
}
