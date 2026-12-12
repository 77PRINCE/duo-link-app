'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion, useSpring, useMotionValueEvent } from 'motion/react';

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
  formatLocale?: boolean;
  className?: string;
}

/**
 * Subtle spring-interpolated numeric counter for real-time telemetry metrics.
 * Starts at the initial value cleanly and springs smoothly on live updates,
 * respecting prefers-reduced-motion and enforcing tabular numerals.
 */
export function AnimatedCounter({
  value,
  suffix = '',
  prefix = '',
  formatLocale = false,
  className = '',
}: AnimatedCounterProps) {
  const prefersReducedMotion = useReducedMotion();
  const safeTarget = Number.isFinite(value) ? value : 0;

  const spring = useSpring(safeTarget, {
    stiffness: 180,
    damping: 26,
    mass: 0.7,
    restDelta: 0.2,
  });

  const [displayValue, setDisplayValue] = useState(() => Math.round(safeTarget));

  useEffect(() => {
    if (prefersReducedMotion) {
      spring.jump(safeTarget);
      return;
    }
    spring.set(safeTarget);
  }, [safeTarget, prefersReducedMotion, spring]);

  useMotionValueEvent(spring, 'change', (latest) => {
    const rounded = Math.round(latest);
    setDisplayValue((prev) => (prev === rounded ? prev : rounded));
  });

  const shown = prefersReducedMotion ? Math.round(safeTarget) : displayValue;
  const formatted = formatLocale ? shown.toLocaleString() : String(shown);

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
