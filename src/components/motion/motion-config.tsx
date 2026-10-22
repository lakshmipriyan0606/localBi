'use client';

import * as React from 'react';
import { MotionConfig as BaseMotionConfig } from 'motion/react';

export interface MotionConfigProviderProps {
  children: React.ReactNode;
}

/**
 * Root Motion Config provider for LocalBi.
 * Configures global reducedMotion behavior to strictly respect OS preferences.
 */
export function LocalBiMotionProvider({ children }: MotionConfigProviderProps) {
  return (
    <BaseMotionConfig reducedMotion="user">
      {children}
    </BaseMotionConfig>
  );
}
