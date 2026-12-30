import { cn } from '@/lib/cn';
import type { PaymentStatus } from '@/types/futstats';

const STAMP_CONFIG: Record<
  PaymentStatus,
  {
    label: string;
    style: React.CSSProperties;
  }
> = {
  paid: {
    label: 'PAGADO',
    style: {
      color: 'var(--stamp-paid-text)',
      backgroundColor: 'var(--stamp-paid-bg)',
      borderColor: 'var(--stamp-paid-border)',
    },
  },
  notified: {
    label: 'AVISADO',
    style: {
      color: 'var(--stamp-notified-text)',
      backgroundColor: 'var(--stamp-notified-bg)',
      borderColor: 'var(--stamp-notified-border)',
    },
  },
  pending: {
    label: 'PENDIENTE',
    style: {
      color: 'var(--stamp-pending-text)',
      backgroundColor: 'var(--stamp-pending-bg)',
      borderColor: 'var(--stamp-pending-border)',
    },
  },
  exempt: {
    label: 'EXENTO',
    style: {
      color: 'var(--stamp-exempt-text)',
      backgroundColor: 'var(--stamp-exempt-bg)',
      borderColor: 'var(--stamp-exempt-border)',
    },
  },
};

export interface PaymentStampProps {
  status: PaymentStatus;
  className?: string;
  compact?: boolean;
}

export function PaymentStamp({ status, className, compact = false }: PaymentStampProps) {
  const cfg = STAMP_CONFIG[status];

  return (
    <span
      style={cfg.style}
      className={cn(
        'font-mono-num inline-flex items-center justify-center rounded-[2px] border font-medium uppercase tracking-[0.06em] whitespace-nowrap select-none',
        compact ? 'px-1.5 py-0.5 text-[10px] leading-none' : 'px-2 py-1 text-[10px] leading-none',
        className,
      )}
    >
      {cfg.label}
    </span>
  );
}
