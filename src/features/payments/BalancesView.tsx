import { useMemo } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { PaymentStamp } from '@/components/PaymentStamp';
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
    <div className="px-4 py-6 pb-24 lg:px-8 lg:py-8 lg:pb-12">
      <header className="border-b border-[rgba(20,20,18,0.12)] pb-5">
        <div className="font-mono-num text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
          Tesorería acumulada
        </div>
        <h1 className="font-editorial mt-2 text-[32px] leading-[1.08] font-medium text-[var(--ink-primary)] lg:text-[40px]">
          Saldos pendientes
        </h1>

        <div className="mt-5 grid grid-cols-3 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              Total abierto
            </div>
            <div className="font-mono-num mt-1 text-[22px] font-medium leading-none text-[var(--ink-primary)] lg:text-[26px]">
              {formatEur(totalGlobal)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              Pendiente
            </div>
            <div className="font-mono-num mt-1 text-[22px] font-medium leading-none text-[var(--accent-vermilion)] lg:text-[26px]">
              {formatEur(totalPending)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              Avisado
            </div>
            <div className="font-mono-num mt-1 text-[22px] font-medium leading-none text-[var(--stamp-notified-text)] lg:text-[26px]">
              {formatEur(totalNotified)}
            </div>
          </div>
        </div>
      </header>

      {debtors.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-editorial text-[24px] text-[var(--ink-primary)]">
            Caja completamente al día
          </p>
          <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
            No hay cuotas pendientes ni avisadas en los partidos registrados.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[rgba(20,20,18,0.12)]">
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
              <li key={debtor.playerId} className="py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-editorial text-[22px] font-medium text-[var(--ink-primary)]">
                        {debtor.fullName}
                      </h2>
                      {debtor.isGuest && (
                        <span className="font-mono-num shrink-0 border border-[rgba(20,20,18,0.18)] px-1.5 py-0.5 text-[9px] leading-none uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
                          INV · Invitado
                        </span>
                      )}
                    </div>
                    <p className="font-mono-num mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                      {debtor.openDebtsCount}{' '}
                      {debtor.openDebtsCount === 1 ? 'partido abierto' : 'partidos abiertos'}
                    </p>
                  </div>
                  <div className="font-mono-num text-[22px] font-medium text-[var(--ink-primary)]">
                    {formatEur(debtor.totalOwed)}
                  </div>
                </div>

                {/* Breakdown of owed matches */}
                <ul className="mt-3 divide-y divide-[rgba(20,20,18,0.08)] border-l-[2px] border-[rgba(20,20,18,0.14)] pl-3">
                  {entries.map((mp) => {
                    const match = matchesById[mp.matchId];
                    if (!match) return null;
                    return (
                      <li key={mp.id}>
                        <button
                          type="button"
                          onClick={() => onOpenMatch(match.id)}
                          className="touch-target group flex w-full items-center justify-between gap-3 py-2 text-left transition-colors hover:bg-[var(--bg-surface)]/55"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-primary)]">
                              <span className="truncate">{match.title}</span>
                              <ArrowUpRight
                                size={13}
                                className="shrink-0 text-[var(--ink-secondary)] group-hover:text-[var(--accent-vermilion)]"
                              />
                            </div>
                            <div className="font-mono-num mt-0.5 flex items-center gap-2 text-[11px] text-[var(--ink-secondary)]">
                              <span>{formatMatchDay(match.scheduledAt)}</span>
                              {mp.attendanceStatus === 'no_show' && (
                                <span className="text-[var(--accent-vermilion)]">
                                  No-show (cuota retenida)
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="font-mono-num text-[13px] font-medium text-[var(--ink-primary)]">
                              {formatEur(mp.amountDue)}
                            </span>
                            <PaymentStamp status={mp.paymentStatus} compact />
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
