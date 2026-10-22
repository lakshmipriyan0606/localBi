'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { fadeUpVariants, fadeInVariants } from './motion-presets';

export interface FadeUpProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  layoutId?: string;
}

export function FadeUp({
  children,
  delay = 0,
  className = '',
  layoutId,
}: FadeUpProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      layoutId={layoutId}
      initial="hidden"
      animate="visible"
      exit="exit"
      variants={shouldReduceMotion ? fadeInVariants : fadeUpVariants}
      custom={delay}
      className={className}
    >
      {children}
    </motion.div>
  );
}
