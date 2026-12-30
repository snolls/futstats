import type { MatchPlayer, Position, Profile, TeamSide } from '@/types/futstats';

export interface BalancedPlayerEntry {
  entry: MatchPlayer;
  skillLevel: number;
  position: Position;
}

export interface BalanceTeamsResult {
  teamA: MatchPlayer[];
  teamB: MatchPlayer[];
  sumA: number;
  sumB: number;
  avgA: number;
  avgB: number;
  diff: number;
  assignments: Record<string, TeamSide>;
}

const FIELD_ORDER: readonly Position[] = ['DEF', 'MED', 'DEL'];

function resolveSkill(entry: MatchPlayer, profilesById: Record<string, Profile>): number {
  if (entry.isGuest) {
    return entry.guestSkillLevel ?? 3;
  }
  if (entry.playerId && profilesById[entry.playerId]) {
    return profilesById[entry.playerId].skillLevel;
  }
  return entry.guestSkillLevel ?? 3;
}

function resolvePosition(entry: MatchPlayer, profilesById: Record<string, Profile>): Position {
  if (entry.roleSlot === 'GK') {
    return 'POR';
  }
  const raw: Position | null | undefined = entry.isGuest
    ? entry.guestPosition
    : (entry.playerId ? profilesById[entry.playerId]?.primaryPosition : entry.guestPosition);

  if (raw === 'DEF' || raw === 'MED' || raw === 'DEL') {
    return raw;
  }
  return 'MED';
}

function roundTwo(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Balances confirmed players into Team A and Team B:
 * 1) Separates GK/POR first (1 in A, 1 in B).
 * 2) Groups field players by DEF, MED, DEL sorted by skillLevel descending.
 * 3) Assigns greedily balancing team size and total skill sum.
 * 4) Runs local 1-to-1 swap optimization within the same position to minimize diff.
 */
export function balanceTeams(
  players: readonly MatchPlayer[],
  profilesById: Record<string, Profile> = {},
): BalanceTeamsResult {
  const confirmed = players.filter((p) => p.enrollmentStatus === 'confirmed');

  if (confirmed.length === 0) {
    return {
      teamA: [],
      teamB: [],
      sumA: 0,
      sumB: 0,
      avgA: 0,
      avgB: 0,
      diff: 0,
      assignments: {},
    };
  }

  const enriched: BalancedPlayerEntry[] = confirmed.map((entry) => ({
    entry,
    skillLevel: resolveSkill(entry, profilesById),
    position: resolvePosition(entry, profilesById),
  }));

  const teamA: BalancedPlayerEntry[] = [];
  const teamB: BalancedPlayerEntry[] = [];
  let sumA = 0;
  let sumB = 0;

  const pushTo = (side: TeamSide, item: BalancedPlayerEntry) => {
    if (side === 'A') {
      teamA.push(item);
      sumA += item.skillLevel;
    } else {
      teamB.push(item);
      sumB += item.skillLevel;
    }
  };

  // 1) Goalkeepers first (sorted by skill desc)
  const gks = enriched
    .filter((item) => item.position === 'POR')
    .sort((a, b) => b.skillLevel - a.skillLevel || a.entry.id.localeCompare(b.entry.id));

  gks.forEach((gk, idx) => {
    if (idx === 0) {
      pushTo('A', gk);
    } else if (idx === 1) {
      pushTo('B', gk);
    } else {
      pushTo(sumA <= sumB ? 'A' : 'B', gk);
    }
  });

  // 2) Field players grouped by DEF, MED, DEL sorted by skill desc
  for (const pos of FIELD_ORDER) {
    const group = enriched
      .filter((item) => item.position === pos)
      .sort((a, b) => b.skillLevel - a.skillLevel || a.entry.id.localeCompare(b.entry.id));

    for (const item of group) {
      if (teamA.length < teamB.length) {
        pushTo('A', item);
      } else if (teamB.length < teamA.length) {
        pushTo('B', item);
      } else if (sumA <= sumB) {
        pushTo('A', item);
      } else {
        pushTo('B', item);
      }
    }
  }

  // 3) Local optimization: 1-to-1 swaps within same position to minimize |sumA - sumB|
  let improved = true;
  let iterations = 0;
  const maxIterations = 64;

  while (improved && iterations < maxIterations) {
    improved = false;
    iterations += 1;

    const currentDiff = Math.abs(sumA - sumB);
    if (currentDiff === 0) break;

    let bestI = -1;
    let bestJ = -1;
    let bestDiff = currentDiff;

    for (let i = 0; i < teamA.length; i += 1) {
      for (let j = 0; j < teamB.length; j += 1) {
        if (teamA[i].position !== teamB[j].position) continue;
        const delta = teamB[j].skillLevel - teamA[i].skillLevel;
        const nextSumA = sumA + delta;
        const nextSumB = sumB - delta;
        const nextDiff = Math.abs(nextSumA - nextSumB);

        if (nextDiff < bestDiff) {
          bestDiff = nextDiff;
          bestI = i;
          bestJ = j;
        }
      }
    }

    if (bestI !== -1 && bestJ !== -1) {
      const temp = teamA[bestI];
      teamA[bestI] = teamB[bestJ];
      teamB[bestJ] = temp;
      sumA = teamA.reduce((acc, item) => acc + item.skillLevel, 0);
      sumB = teamB.reduce((acc, item) => acc + item.skillLevel, 0);
      improved = true;
    }
  }

  const assignments: Record<string, TeamSide> = {};
  for (const item of teamA) assignments[item.entry.id] = 'A';
  for (const item of teamB) assignments[item.entry.id] = 'B';

  const avgA = teamA.length > 0 ? roundTwo(sumA / teamA.length) : 0;
  const avgB = teamB.length > 0 ? roundTwo(sumB / teamB.length) : 0;

  return {
    teamA: teamA.map((item) => item.entry),
    teamB: teamB.map((item) => item.entry),
    sumA,
    sumB,
    avgA,
    avgB,
    diff: Math.abs(sumA - sumB),
    assignments,
  };
}
