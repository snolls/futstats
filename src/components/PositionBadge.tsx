import { cn } from '@/lib/cn';
import type { Position } from '@/types/futstats';

export interface PositionBadgeProps {
  position: Position;
  size?: 'sm' | 'md';
  className?: string;
}

const POSITION_STYLES: Record<Position, string> = {
  POR: 'bg-[rgba(245,158,11,0.16)] text-[#FBBF24] border-[rgba(245,158,11,0.32)]',
  DEF: 'bg-[rgba(56,189,248,0.16)] text-[#38BDF8] border-[rgba(56,189,248,0.32)]',
  MED: 'bg-[rgba(16,185,129,0.16)] text-[#34D399] border-[rgba(16,185,129,0.32)]',
  DEL: 'bg-[rgba(244,63,94,0.16)] text-[#FB7185] border-[rgba(244,63,94,0.32)]',
};

const SIZE_CLASSES: Record<NonNullable<PositionBadgeProps['size']>, string> = {
  sm: 'px-1.5 py-0.5 text-[11px] leading-none',
  md: 'px-2 py-0.5 text-[13px] leading-none',
};

export function PositionBadge({ position, size = 'md', className }: PositionBadgeProps) {
  return (
    <span
      className={cn(
        'font-display-num inline-flex items-center justify-center rounded-md border font-semibold tracking-wider uppercase',
        POSITION_STYLES[position],
        SIZE_CLASSES[size],
        className,
      )}
    >
      {position}
    </span>
  );
}
