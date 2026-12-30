import { Star } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SkillStarsProps {
  level: number;
  showValue?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<SkillStarsProps['size']>, number> = {
  sm: 12,
  md: 14,
};

export function SkillStars({ level, showValue = false, size = 'sm', className }: SkillStarsProps) {
  const clamped = Math.max(0, Math.min(5, Math.round(level)));
  const iconSize = SIZE_MAP[size];

  return (
    <span
      aria-label={`Nivel ${clamped} de 5`}
      className={cn('inline-flex items-center gap-0.5', className)}
    >
      {Array.from({ length: 5 }, (_, index) => {
        const filled = index < clamped;
        return (
          <Star
            key={index}
            size={iconSize}
            aria-hidden="true"
            className={cn(
              filled
                ? 'fill-[#FBBF24] text-[#FBBF24]'
                : 'fill-transparent text-[#475569]',
            )}
          />
        );
      })}
      {showValue && (
        <span className="font-display-num ml-1 text-[13px] font-semibold text-[#94A3B8]">
          {clamped}
        </span>
      )}
    </span>
  );
}
