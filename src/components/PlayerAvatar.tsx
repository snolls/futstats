import { cn } from '@/lib/cn';

export interface PlayerAvatarProps {
  id?: string | null;
  name: string;
  size?: 'sm' | 'md' | 'lg';
  isSelf?: boolean;
  isGuest?: boolean;
  className?: string;
}

const AVATAR_TONES = [
  'bg-[#132A24] text-[#34D399]',
  'bg-[#152538] text-[#38BDF8]',
  'bg-[#2A2215] text-[#FBBF24]',
  'bg-[#2E1A24] text-[#FB7185]',
  'bg-[#1F2238] text-[#A5B4FC]',
  'bg-[#1A2B2E] text-[#2DD4BF]',
] as const;

const SIZE_CLASSES: Record<NonNullable<PlayerAvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-[13px]',
  md: 'h-10 w-10 text-[15px]',
  lg: 'h-12 w-12 text-[18px]',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '??';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

function hashKey(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function PlayerAvatar({
  id,
  name,
  size = 'md',
  isSelf = false,
  isGuest = false,
  className,
}: PlayerAvatarProps) {
  const seed = (id && id.trim()) || name.trim() || 'player';
  const toneClass = AVATAR_TONES[hashKey(seed) % AVATAR_TONES.length];
  const initials = getInitials(name);

  return (
    <span
      aria-hidden="true"
      className={cn(
        'font-display-num inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide select-none',
        SIZE_CLASSES[size],
        toneClass,
        isSelf
          ? 'ring-2 ring-[#10B981] ring-offset-2 ring-offset-[#0B1120]'
          : isGuest
            ? 'border border-dashed border-white/25'
            : 'border border-white/10',
        className,
      )}
    >
      {initials}
    </span>
  );
}
