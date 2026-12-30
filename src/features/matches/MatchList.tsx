import { useMemo, useState } from 'react';
import { CaretRight, MapPin } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import {
  MATCH_STATUS_LABEL,
  formatEur,
  formatMatchDay,
  formatMatchTime,
} from '@/lib/format';
import { useFutstatsStore } from '@/store/useFutstatsStore';
import type { MatchFormat } from '@/types/futstats';

type FormatFilter = 'ALL' | MatchFormat;
const FILTERS: { id: FormatFilter; label: string }[] = [
  { id: 'ALL', label: 'Todos' },
  { id: 'F5', label: 'F5' },
  { id: 'F7', label: 'F7' },
  { id: 'F11', label: 'F11' },
];

export interface MatchListProps {
  selectedMatchId: string | null;
  onSelectMatch: (matchId: string) => void;
  compact?: boolean;
}

export function MatchList({ selectedMatchId, onSelectMatch, compact = false }: MatchListProps) {
  const { matches, getMatchEntries } = useFutstatsStore();
  const [filter, setFilter] = useState<FormatFilter>('ALL');

  const filtered = useMemo(() => {
    return matches
      .filter((m) => (filter === 'ALL' ? true : m.format === filter))
      .slice()
      .sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt));
  }, [matches, filter]);

  return (
    <div className="flex flex-col">
      {/* Quick format filter */}
      <div className="flex items-center justify-between gap-2 border-b border-[rgba(20,20,18,0.12)] px-4 py-3 lg:px-5">
        <div className="flex items-center gap-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  'font-mono-num min-h-[44px] min-w-[44px] rounded-[2px] border px-2.5 text-[11px] font-medium uppercase tracking-[0.04em] transition-colors active:scale-[0.97] lg:min-h-[36px]',
                  active
                    ? 'border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-paper)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:border-[rgba(20,20,18,0.14)] hover:text-[var(--ink-primary)]',
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <span className="font-mono-num text-[11px] text-[var(--ink-secondary)]">
          {filtered.length}
        </span>
      </div>

      {/* Editorial match index */}
      {filtered.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="font-editorial text-[20px] text-[var(--ink-primary)]">
            Sin partidos en {filter}
          </p>
          <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
            Cambia el filtro o publica una nueva convocatoria.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[rgba(20,20,18,0.12)]">
          {filtered.map((match) => {
            const entries = getMatchEntries(match.id);
            const confirmed = entries.filter((e) => e.enrollmentStatus === 'confirmed');
            const waitlist = entries.filter((e) => e.enrollmentStatus === 'waitlist');
            const gkConfirmed = confirmed.filter((e) => e.roleSlot === 'GK').length;
            const fieldConfirmed = confirmed.filter((e) => e.roleSlot === 'FIELD').length;
            const totalMax = match.maxGkSlots + match.maxFieldSlots;
            const billable = confirmed.filter((e) => e.paymentStatus !== 'exempt');
            const estFee =
              billable.length > 0
                ? match.totalPitchCost / billable.length
                : match.totalPitchCost / Math.max(1, totalMax);

            const isSelected = selectedMatchId === match.id;
            const isFull = confirmed.length >= totalMax;

            return (
              <li key={match.id}>
                <button
                  type="button"
                  onClick={() => onSelectMatch(match.id)}
                  className={cn(
                    'group flex w-full flex-col gap-2 px-4 py-4 text-left transition-colors active:bg-[var(--bg-surface-hover)] lg:px-5',
                    isSelected
                      ? 'bg-[var(--bg-surface)] lg:border-l-[2px] lg:border-l-[var(--accent-vermilion)] lg:pl-[18px]'
                      : 'hover:bg-[var(--bg-surface)]/55',
                  )}
                >
                  {/* Top meta line */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[11px] font-medium text-[var(--accent-vermilion)]">
                        {formatMatchDay(match.scheduledAt)} · {formatMatchTime(match.scheduledAt)}
                      </span>
                      <span className="font-mono-num border border-[rgba(20,20,18,0.16)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                        {match.format}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-mono-num text-[10px] uppercase tracking-[0.06em]',
                        match.status === 'open'
                          ? 'text-[var(--stamp-paid-text)]'
                          : 'text-[var(--ink-secondary)]',
                      )}
                    >
                      {MATCH_STATUS_LABEL[match.status]}
                    </span>
                  </div>

                  {/* Editorial title */}
                  <div className="flex items-start justify-between gap-3">
                    <h3
                      className={cn(
                        'font-editorial leading-tight font-medium text-[var(--ink-primary)]',
                        compact ? 'text-[20px]' : 'text-[22px]',
                      )}
                    >
                      {match.title}
                    </h3>
                    <CaretRight
                      size={16}
                      className="mt-1 shrink-0 text-[var(--ink-secondary)] transition-transform group-hover:translate-x-0.5 lg:hidden"
                    />
                  </div>

                  {/* Location */}
                  <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)]">
                    <MapPin size={13} className="shrink-0" />
                    <span className="truncate">
                      {match.location}
                      {match.pitchName ? ` · ${match.pitchName}` : ''}
                    </span>
                  </div>

                  {/* Metrics line */}
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(20,20,18,0.08)] pt-2">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'font-mono-num text-[12px] font-medium',
                          isFull ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-secondary)]',
                        )}
                      >
                        {confirmed.length}/{totalMax}
                      </span>
                      <span className="font-mono-num text-[11px] text-[var(--ink-secondary)]">
                        POR {gkConfirmed}/{match.maxGkSlots} · CAM {fieldConfirmed}/{match.maxFieldSlots}
                      </span>
                      {waitlist.length > 0 && (
                        <span className="font-mono-num border border-[var(--stamp-notified-border)] bg-[var(--stamp-notified-bg)] px-1.5 py-0.5 text-[10px] text-[var(--stamp-notified-text)]">
                          +{waitlist.length} esp.
                        </span>
                      )}
                    </div>
                    <span className="font-mono-num text-[12px] font-medium text-[var(--ink-primary)]">
                      {formatEur(estFee)}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
