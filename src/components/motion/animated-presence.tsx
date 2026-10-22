'use client';

import * as React from 'react';
import { AnimatePresence as BaseAnimatePresence } from 'motion/react';

export interface AnimatedPresenceProps {
  children: React.ReactNode;
  mode?: 'sync' | 'wait' | 'popLayout';
  initial?: boolean;
  onExitComplete?: () => void;
}

/**
 * Client-boundary AnimatePresence wrapper for LocalBi layouts and dialogs.
 */
export function AnimatedPresence({
  children,
  mode = 'sync',
  initial = true,
  onExitComplete,
}: AnimatedPresenceProps) {
  return (
    <BaseAnimatePresence mode={mode} initial={initial} onExitComplete={onExitComplete}>
      {children}
    </BaseAnimatePresence>
  );
}
