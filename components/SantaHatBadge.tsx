'use client';

import { motion } from 'motion/react';

export function SantaHatBadge() {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ rotate: 14, y: -2 }}
      animate={{ rotate: [14, 18, 13, 16, 14] }}
      transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
      className="pointer-events-none select-none absolute -top-5 -right-2.5 sm:-right-3 z-50 w-12 h-11 origin-bottom-left drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
    >
      {/* Main velvet red crown */}
      <div
        className="absolute bottom-2 left-1 w-9 h-8"
        style={{
          borderRadius: '82% 28% 24% 18% / 95% 42% 16% 18%',
          background:
            'radial-gradient(circle at 32% 28%, #FF4D5E 0%, #DC2626 48%, #881337 100%)',
          boxShadow: 'inset 2px 2px 5px rgba(255, 220, 220, 0.35), inset -3px -3px 6px rgba(69, 10, 10, 0.55)',
          transform: 'rotate(-8deg)',
        }}
      />

      {/* Drooping red tip toward the right */}
      <div
        className="absolute top-2 right-0.5 w-5 h-5"
        style={{
          borderRadius: '30% 85% 70% 25% / 40% 90% 60% 25%',
          background:
            'linear-gradient(145deg, #EF4444 0%, #B91C1C 68%, #7F1D1D 100%)',
          transform: 'rotate(24deg)',
        }}
      />

      {/* Fluffy white sherpa fur cuff hugging the top-right rim of the navbar */}
      <div
        className="absolute bottom-0.5 left-0 w-10 h-3.5 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 18% 40%, #FFFFFF 0%, #F1F5F9 55%, #CBD5E1 100%)',
          boxShadow:
            'inset 0 2px 3px rgba(255, 255, 255, 0.95), 0 2px 4px rgba(15, 23, 42, 0.45)',
        }}
      />
      <div
        className="absolute bottom-1 left-1 w-3 h-3 rounded-full"
        style={{
          background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #E2E8F0 100%)',
        }}
      />
      <div
        className="absolute bottom-1 left-3.5 w-3.5 h-3.5 rounded-full"
        style={{
          background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #E2E8F0 100%)',
        }}
      />
      <div
        className="absolute bottom-1 left-6.5 w-3 h-3 rounded-full"
        style={{
          background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #E2E8F0 100%)',
        }}
      />

      {/* Fluffy white pom-pom at the right tip */}
      <div
        className="absolute top-3.5 -right-1 w-4 h-4 rounded-full"
        style={{
          background:
            'radial-gradient(circle at 32% 30%, #FFFFFF 0%, #F8FAFC 58%, #BAE6FD 100%)',
          boxShadow:
            'inset 0 1px 2px rgba(255,255,255,0.95), 0 2px 6px rgba(0, 0, 0, 0.4)',
        }}
      />
    </motion.div>
  );
}
