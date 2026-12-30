import { useMemo } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { PaymentPill } from '@/components/PaymentPill';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { formatEur, formatMatchDay } from '@/lib/format';
import { useFutstatsStore } from '@/store/useFutstatsStore';

export interface BalancesViewProps {
  onOpenMatch: (matchId: string) => void;
}

export function BalancesView({ onOpenMatch }: BalancesViewProps) {
  const { getPlayerBalances, matchPlayers, matches } = useFutstatsStore();

  const balances = getPlayerBalances();
  const debtors = balances.filter((b) => b.totalOwed > 0);

  const matchesById = useMemo(
    () => Object.fromEntries(matches.map((m) => [m.id, m])),
    [matches],
  );

  const totalPending = debtors.reduce((acc, d) => acc + d.pendingAmount, 0);
  const totalNotified = debtors.reduce((acc, d) => acc + d.notifiedAmount, 0);
  const totalGlobal = debtors.reduce((acc, d) => acc + d.totalOwed, 0);

  return (
    <div className="px-4 py-5 pb-24 lg:px-8 lg:py-6 lg:pb-10">
      <header className="space-y-4">
        <div>
          <p className="text-[12px] font-semibold tracking-wider text-[#34D399] uppercase">
            Tesorería acumulada
          </p>
          <h1 className="mt-1 text-[28px] leading-tight font-extrabold tracking-[-0.02em] text-[#F8FAFC] lg:text-[34px]">
            Saldos pendientes
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#1E293B] p-4">
            <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              Total abierto
            </div>
            <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#F8FAFC]">
              {formatEur(totalGlobal)}
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#1E293B] p-4">
            <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              Pendiente
            </div>
            <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#F87171]">
              {formatEur(totalPending)}
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#1E293B] p-4">
            <div className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
              Avisado
            </div>
            <div className="font-display-num mt-1 text-[30px] leading-none font-bold text-[#FBBF24]">
              {formatEur(totalNotified)}
            </div>
          </div>
        </div>
      </header>

      {debtors.length === 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#1E293B] px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#10B981]/15 text-[#34D399]">
            <CheckCircle2 size={24} aria-hidden="true" />
          </div>
          <p className="text-[20px] font-bold text-[#F8FAFC]">Caja completamente al día</p>
          <p className="mt-1 text-[14px] text-[#94A3B8]">
            No hay cuotas pendientes ni avisadas en los partidos registrados.
          </p>
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {debtors.map((debtor) => {
            const entries = matchPlayers.filter((mp) =>
              debtor.isGuest
                ? `guest:${mp.id}` === debtor.playerId &&
                  mp.enrollmentStatus === 'confirmed' &&
                  (mp.paymentStatus === 'pending' || mp.paymentStatus === 'notified')
                : mp.playerId === debtor.playerId &&
                  mp.enrollmentStatus === 'confirmed' &&
                  (mp.paymentStatus === 'pending' || mp.paymentStatus === 'notified'),
            );

            return (
              <li
                key={debtor.playerId}
                className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#1E293B]"
              >
                <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <PlayerAvatar
                      id={debtor.playerId}
                      name={debtor.fullName}
                      size="md"
                      isGuest={debtor.isGuest}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-[16px] font-bold text-[#F8FAFC]">
                          {debtor.fullName}
                        </h2>
                        {debtor.isGuest && (
                          <span className="shrink-0 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] leading-none font-bold text-[#94A3B8] uppercase">
                            INV
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12px] text-[#94A3B8]">
                        <span className="font-display-num text-[14px] font-semibold text-[#CBD5E1]">
                          {debtor.openDebtsCount}
                        </span>{' '}
                        {debtor.openDebtsCount === 1 ? 'partido abierto' : 'partidos abiertos'}
                      </p>
                    </div>
                  </div>
                  <div className="font-display-num shrink-0 text-[26px] leading-none font-bold text-[#F8FAFC]">
                    {formatEur(debtor.totalOwed)}
                  </div>
                </div>

                {/* Breakdown of owed matches */}
                <ul className="divide-y divide-white/[0.06] bg-[#0F172A]/40">
                  {entries.map((mp) => {
                    const match = matchesById[mp.matchId];
                    if (!match) return null;
                    return (
                      <li key={mp.id}>
                        <button
                          type="button"
                          onClick={() => onOpenMatch(match.id)}
                          className="group flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/[0.04] active:bg-white/[0.06]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#F8FAFC]">
                              <span className="truncate">{match.title}</span>
                              <ArrowUpRight
                                size={14}
                                aria-hidden="true"
                                className="shrink-0 text-[#94A3B8] transition-colors group-hover:text-[#34D399]"
                              />
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-[#94A3B8]">
                              <span className="font-medium">{formatMatchDay(match.scheduledAt)}</span>
                              {mp.attendanceStatus === 'no_show' && (
                                <span className="font-semibold text-[#F87171]">
                                  No-show (cuota retenida)
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="font-display-num text-[17px] font-bold text-[#F8FAFC]">
                              {formatEur(mp.amountDue)}
                            </span>
                            <PaymentPill status={mp.paymentStatus} size="sm" />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
