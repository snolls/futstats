import type { MatchPlayer } from '@/types/futstats';

export interface SplitPitchCostResult {
  amounts: Record<string, number>;
  perPlayerBase: number;
  totalCents: number;
  billableCount: number;
  remainderCents: number;
}

/**
 * Splits total pitch cost in integer cents across confirmed non-exempt players
 * (including no_show entries without a substitute).
 * Any remainder cents are assigned (+1 cent each) to the latest enrollments by joinedAt.
 */
export function splitPitchCost(
  totalPitchCost: number,
  players: readonly MatchPlayer[],
): SplitPitchCostResult {
  const totalCents = Math.round(Math.max(0, Number.isFinite(totalPitchCost) ? totalPitchCost : 0) * 100);
  const amounts: Record<string, number> = {};

  for (const player of players) {
    amounts[player.id] = 0;
  }

  const billable = players
    .filter((p) => p.enrollmentStatus === 'confirmed' && p.paymentStatus !== 'exempt')
    .sort((a, b) => {
      const timeDiff = Date.parse(a.joinedAt) - Date.parse(b.joinedAt);
      if (Number.isFinite(timeDiff) && timeDiff !== 0) return timeDiff;
      const strDiff = a.joinedAt.localeCompare(b.joinedAt);
      if (strDiff !== 0) return strDiff;
      return a.id.localeCompare(b.id);
    });

  const billableCount = billable.length;
  if (billableCount === 0) {
    return {
      amounts,
      perPlayerBase: 0,
      totalCents,
      billableCount: 0,
      remainderCents: 0,
    };
  }

  const baseCents = Math.floor(totalCents / billableCount);
  const remainderCents = totalCents - baseCents * billableCount;
  const extraStartIndex = billableCount - remainderCents;

  for (let i = 0; i < billableCount; i += 1) {
    const cents = baseCents + (i >= extraStartIndex ? 1 : 0);
    amounts[billable[i].id] = cents / 100;
  }

  return {
    amounts,
    perPlayerBase: baseCents / 100,
    totalCents,
    billableCount,
    remainderCents,
  };
}
