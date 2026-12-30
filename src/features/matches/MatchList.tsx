import { useMemo, useState } from 'react';
import { Calendar, ChevronRight, Clock, MapPin } from 'lucide-react';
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
    const list = matches.filter((m) => (filter === 'ALL' ? true : m.format === filter));
    const open = list
      .filter((m) => m.status === 'open')
      .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
    const closedOrOther = list
      .filter((m) => m.status !== 'open')
      .sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt));
    return [...open, ...closedOrOther];
  }, [matches, filter]);

  return (
    <div className="flex flex-col">
      {/* Compact dark filter bar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  'min-h-[44px] shrink-0 rounded-full border px-3.5 text-[12px] font-semibold transition-colors active:scale-[0.97] lg:min-h-[34px] lg:px-3',
                  active
                    ? 'border-[#10B981] bg-[#10B981] text-[#022C22]'
                    : 'border-white/10 bg-[#1E293B] text-[#94A3B8] hover:border-white/20 hover:text-[#F8FAFC]',
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <span className="font-display-num shrink-0 text-[15px] font-semibold text-[#94A3B8]">
          {filtered.length}
        </span>
      </div>

      {/* Match cards */}
      {filtered.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="text-[17px] font-bold text-[#F8FAFC]">Sin partidos en {filter}</p>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Cambia el filtro o publica una nueva convocatoria.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5 p-3 lg:p-3.5">
          {filtered.map((match) => {
            const entries = getMatchEntries(match.id);
            const confirmed = entries.filter((e) => e.enrollmentStatus === 'confirmed');
            const waitlist = entries.filter((e) => e.enrollmentStatus === 'waitlist');
            const totalMax = Math.max(1, match.maxGkSlots + match.maxFieldSlots);
            const fillPct = Math.min(100, Math.round((confirmed.length / totalMax) * 100));
            const billable = confirmed.filter((e) => e.paymentStatus !== 'exempt');
            const estFee =
              billable.length > 0
                ? match.totalPitchCost / billable.length
                : match.totalPitchCost / totalMax;

            const isSelected = selectedMatchId === match.id;
            const isFull = confirmed.length >= totalMax;
            const isCompleted = match.status === 'completed' || match.status === 'cancelled';

            const statusDotClass = isCompleted
              ? 'bg-[#64748B]'
              : isFull
                ? 'bg-[#FBBF24]'
                : 'bg-[#10B981]';

            const statusTextClass = isCompleted
              ? 'text-[#94A3B8]'
              : isFull
                ? 'text-[#FBBF24]'
                : 'text-[#34D399]';

            const progressBarClass = isCompleted
              ? 'bg-[#64748B]'
              : isFull
                ? 'bg-[#FBBF24]'
                : confirmed.length > 0
                  ? 'bg-[#10B981]'
                  : 'bg-[#334155]';

            const statusLabel = isCompleted
              ? MATCH_STATUS_LABEL[match.status]
              : isFull
                ? 'Lleno'
                : MATCH_STATUS_LABEL[match.status];

            return (
              <li key={match.id}>
                <button
                  type="button"
                  onClick={() => onSelectMatch(match.id)}
                  className={cn(
                    'group flex w-full flex-col gap-2.5 rounded-xl border p-3.5 text-left transition-all outline-none focus-visible:ring-2 focus-visible:ring-[#34D399] active:scale-[0.99]',
                    isSelected
                      ? 'border-[#10B981]/60 bg-[#263349]'
                      : 'border-white/[0.08] bg-[#1E293B] hover:border-white/15 hover:bg-[#263349]/80',
                  )}
                >
                  {/* Top status & format row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn('h-2 w-2 shrink-0 rounded-full', statusDotClass)}
                        aria-hidden="true"
                      />
                      <span className={cn('text-[12px] font-semibold', statusTextClass)}>
                        {statusLabel}
                      </span>
                      <span className="font-display-num rounded-md border border-white/10 bg-[#0F172A] px-1.5 py-0.5 text-[12px] font-bold tracking-wider text-[#F8FAFC]">
                        {match.format}
                      </span>
                    </div>
                    <span className="font-display-num text-[18px] leading-none font-bold text-[#34D399]">
                      {formatEur(estFee)}
                    </span>
                  </div>

                  {/* Title & mobile chevron */}
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className={cn(
                        'leading-snug font-bold tracking-[-0.01em] text-[#F8FAFC]',
                        compact ? 'text-[16px]' : 'text-[17px]',
                      )}
                    >
                      {match.title}
                    </h3>
                    <ChevronRight
                      size={17}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 lg:hidden"
                    />
                  </div>

                  {/* Date, time & location */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#94A3B8]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={12} aria-hidden="true" className="text-[#94A3B8]" />
                      <span className="font-medium text-[#CBD5E1]">
                        {formatMatchDay(match.scheduledAt)}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} aria-hidden="true" className="text-[#94A3B8]" />
                      <span className="font-display-num text-[14px] font-semibold text-[#F8FAFC]">
                        {formatMatchTime(match.scheduledAt)}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-[12px] text-[#94A3B8]">
                    <MapPin size={12} aria-hidden="true" className="shrink-0 text-[#94A3B8]" />
                    <span className="truncate">
                      {match.location}
                      {match.pitchName ? ` · ${match.pitchName}` : ''}
                    </span>
                  </div>

                  {/* Occupancy bar */}
                  <div className="space-y-1.5 pt-0.5">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0F172A]">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          progressBarClass,
                        )}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-display-num text-[15px] font-bold text-[#F8FAFC]">
                        {confirmed.length}/{totalMax}
                        <span className="ml-1.5 font-sans text-[11px] font-medium text-[#94A3B8]">
                          plazas
                        </span>
                      </span>
                      {waitlist.length > 0 && (
                        <span className="font-display-num rounded-full border border-[#FBBF24]/30 bg-[#FBBF24]/15 px-2 py-0.5 text-[12px] font-bold text-[#FBBF24]">
                          +{waitlist.length} espera
                        </span>
                      )}
                    </div>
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
