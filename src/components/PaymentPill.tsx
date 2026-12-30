import { AlertCircle, Check, Clock, Minus } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { PaymentStatus } from '@/types/futstats';

export interface PaymentPillProps {
  status: PaymentStatus;
  size?: 'sm' | 'md';
  className?: string;
}

const PAYMENT_CONFIG: Record<
  PaymentStatus,
  { label: string; Icon: typeof Check; style: string }
> = {
  paid: {
    label: 'Pagado',
    Icon: Check,
    style: 'bg-[rgba(52,211,153,0.15)] text-[#34D399] border-[rgba(52,211,153,0.32)]',
  },
  pending: {
    label: 'Pendiente',
    Icon: AlertCircle,
    style: 'bg-[rgba(248,113,113,0.15)] text-[#F87171] border-[rgba(248,113,113,0.32)]',
  },
  notified: {
    label: 'Avisado',
    Icon: Clock,
    style: 'bg-[rgba(251,191,36,0.15)] text-[#FBBF24] border-[rgba(251,191,36,0.32)]',
  },
  exempt: {
    label: 'Exento',
    Icon: Minus,
    style: 'bg-[rgba(148,163,184,0.15)] text-[#94A3B8] border-[rgba(148,163,184,0.32)]',
  },
};

const SIZE_CLASSES: Record<NonNullable<PaymentPillProps['size']>, { pill: string; icon: number }> = {
  sm: { pill: 'gap-1 px-2 py-0.5 text-[11px]', icon: 11 },
  md: { pill: 'gap-1.5 px-2.5 py-1 text-[12px]', icon: 13 },
};

export function PaymentPill({ status, size = 'md', className }: PaymentPillProps) {
  const { label, Icon, style } = PAYMENT_CONFIG[status];
  const sizing = SIZE_CLASSES[size];

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-semibold leading-none whitespace-nowrap',
        style,
        sizing.pill,
        className,
      )}
    >
      <Icon size={sizing.icon} strokeWidth={2.4} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
