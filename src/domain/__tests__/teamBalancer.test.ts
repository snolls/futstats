import { describe, expect, it } from 'vitest';
import { INITIAL_MATCH_PLAYERS, INITIAL_PROFILES } from '@/data/mockData';
import { balanceTeams } from '@/domain/teamBalancer';
import type { MatchPlayer, Position, Profile } from '@/types/futstats';

function makeProfile(id: string, primaryPosition: Position, skillLevel: 1 | 2 | 3 | 4 | 5): Profile {
  return {
    id,
    fullName: id,
    primaryPosition,
    skillLevel,
    role: 'player',
    attendedCount: 5,
    noshowCount: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

function makeEntry(
  id: string,
  playerId: string | null,
  roleSlot: 'GK' | 'FIELD',
  overrides: Partial<MatchPlayer> = {},
): MatchPlayer {
  return {
    id,
    matchId: 'm-test',
    playerId,
    isGuest: false,
    guestName: null,
    guestSkillLevel: null,
    roleSlot,
    enrollmentStatus: 'confirmed',
    attendanceStatus: 'pending',
    paymentStatus: 'pending',
    teamSide: null,
    amountDue: 0,
    joinedAt: '2026-12-01T10:00:00Z',
    ...overrides,
  };
}

describe('balanceTeams', () => {
  it('places one GK in each team and balances total skill across positions', () => {
    const profiles = [
      makeProfile('gk1', 'POR', 5),
      makeProfile('gk2', 'POR', 3),
      makeProfile('d1', 'DEF', 5),
      makeProfile('d2', 'DEF', 4),
      makeProfile('m1', 'MED', 5),
      makeProfile('m2', 'MED', 2),
      makeProfile('f1', 'DEL', 4),
      makeProfile('f2', 'DEL', 4),
    ];
    const byId = Object.fromEntries(profiles.map((p) => [p.id, p]));

    const entries: MatchPlayer[] = [
      makeEntry('e-gk1', 'gk1', 'GK'),
      makeEntry('e-gk2', 'gk2', 'GK'),
      makeEntry('e-d1', 'd1', 'FIELD'),
      makeEntry('e-d2', 'd2', 'FIELD'),
      makeEntry('e-m1', 'm1', 'FIELD'),
      makeEntry('e-m2', 'm2', 'FIELD'),
      makeEntry('e-f1', 'f1', 'FIELD'),
      makeEntry('e-f2', 'f2', 'FIELD'),
      makeEntry('e-wait', 'f2', 'FIELD', { enrollmentStatus: 'waitlist' }),
    ];

    const res = balanceTeams(entries, byId);

    expect(res.teamA).toHaveLength(4);
    expect(res.teamB).toHaveLength(4);
    expect(res.teamA.filter((p) => p.roleSlot === 'GK')).toHaveLength(1);
    expect(res.teamB.filter((p) => p.roleSlot === 'GK')).toHaveLength(1);
    expect(res.assignments['e-wait']).toBeUndefined();
    expect(res.diff).toBeLessThanOrEqual(1);
    expect(Math.abs(res.avgA - res.avgB)).toBeLessThanOrEqual(0.5);
  });

  it('produces tight balance on the mock F7 match including manual guest', () => {
    const byId = Object.fromEntries(INITIAL_PROFILES.map((p) => [p.id, p]));
    const f7Entries = INITIAL_MATCH_PLAYERS.filter((mp) => mp.matchId === 'm-f7-next');

    const res = balanceTeams(f7Entries, byId);

    expect(res.teamA).toHaveLength(7);
    expect(res.teamB).toHaveLength(7);
    expect(res.teamA.filter((p) => p.roleSlot === 'GK')).toHaveLength(1);
    expect(res.teamB.filter((p) => p.roleSlot === 'GK')).toHaveLength(1);
    expect(res.diff).toBeLessThanOrEqual(1);
  });

  it('returns empty result when no confirmed players exist', () => {
    const res = balanceTeams([], {});
    expect(res.teamA).toHaveLength(0);
    expect(res.teamB).toHaveLength(0);
    expect(res.diff).toBe(0);
  });
});
