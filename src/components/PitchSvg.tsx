import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface PitchSvgProps {
  variant?: 'hero' | 'tactical';
  className?: string;
}

export function PitchSvg({ variant = 'tactical', className }: PitchSvgProps) {
  const rawId = useId();
  const glowId = `pitch-glow-${rawId.replace(/:/g, '')}`;
  const isHero = variant === 'hero';

  return (
    <svg
      viewBox="0 0 600 360"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('pointer-events-none select-none', className)}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#10B981" stopOpacity={isHero ? '0.24' : '0.16'} />
          <stop offset="65%" stopColor="#10B981" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#0F241C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Base pitch turf */}
      <rect width="600" height="360" fill="#0F241C" />

      {/* Subtle mowed grass stripes */}
      <g fill="#132C22">
        <rect x="60" y="0" width="60" height="360" />
        <rect x="180" y="0" width="60" height="360" />
        <rect x="300" y="0" width="60" height="360" />
        <rect x="420" y="0" width="60" height="360" />
        <rect x="540" y="0" width="60" height="360" />
      </g>

      {/* Emerald stadium glow */}
      <rect width="600" height="360" fill={`url(#${glowId})`} />

      {/* Pitch markings */}
      <g
        fill="none"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth={isHero ? '1.5' : '1.75'}
      >
        {/* Outer touchlines */}
        <rect x="20" y="20" width="560" height="320" rx="2" />

        {/* Halfway line & center circle */}
        <line x1="300" y1="20" x2="300" y2="340" />
        <circle cx="300" cy="180" r="46" />
        <circle cx="300" cy="180" r="2.5" fill="rgba(255,255,255,0.22)" stroke="none" />

        {/* Left penalty area & goal box */}
        <rect x="20" y="88" width="84" height="184" />
        <rect x="20" y="132" width="32" height="96" />
        <path d="M 104 142 A 44 44 0 0 1 104 218" />
        <circle cx="76" cy="180" r="2.5" fill="rgba(255,255,255,0.22)" stroke="none" />

        {/* Right penalty area & goal box */}
        <rect x="496" y="88" width="84" height="184" />
        <rect x="548" y="132" width="32" height="96" />
        <path d="M 496 142 A 44 44 0 0 0 496 218" />
        <circle cx="524" cy="180" r="2.5" fill="rgba(255,255,255,0.22)" stroke="none" />

        {/* Corner arcs */}
        <path d="M 20 32 A 12 12 0 0 0 32 20" />
        <path d="M 568 20 A 12 12 0 0 0 580 32" />
        <path d="M 20 328 A 12 12 0 0 1 32 340" />
        <path d="M 568 340 A 12 12 0 0 1 580 328" />
      </g>
    </svg>
  );
}
