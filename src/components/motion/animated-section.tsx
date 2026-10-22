'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  fadeUpVariants,
  fadeInVariants,
  staggerContainerVariants,
  DURATION_ENTRANCE,
  EASE_ENTERPRISE,
} from './motion-presets';

export type SectionZone = 'header' | 'kpis' | 'chart' | 'table' | 'custom';

const ZONE_DELAYS: Record<SectionZone, number> = {
  header: 0,
  kpis: 0.05,
  chart: 0.1,
  table: 0.15,
  custom: 0,
};

export interface AnimatedSectionProps {
  children: React.ReactNode;
  zone?: SectionZone;
  delay?: number;
  staggerChildren?: boolean;
  className?: string;
  id?: string;
}

export function AnimatedSection({
  children,
  zone = 'custom',
  delay,
  staggerChildren = false,
  className = '',
  id,
}: AnimatedSectionProps) {
  const shouldReduceMotion = useReducedMotion();
  const effectiveDelay = delay !== undefined ? delay : ZONE_DELAYS[zone] || 0;

  if (staggerChildren) {
    return (
      <motion.div
        id={id}
        initial="hidden"
        animate="visible"
        variants={staggerContainerVariants}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.section
      id={id}
      initial="hidden"
      animate="visible"
      variants={shouldReduceMotion ? fadeInVariants : fadeUpVariants}
      custom={effectiveDelay}
      className={className}
    >
      {children}
    </motion.section>
  );
}
