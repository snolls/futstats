import { describe, expect, it } from 'vitest';
import { splitPitchCost } from '@/domain/costSplitter';
import type { MatchPlayer } from '@/types/futstats';

function makeEntry(overrides: Partial<MatchPlayer> & { id: string; joinedAt: string }): MatchPlayer {
  return {
    matchId: 'm-1',
    playerId: overrides.id,
    isGuest: false,
    guestName: null,
    guestSkillLevel: null,
    roleSlot: 'FIELD',
    enrollmentStatus: 'confirmed',
    attendanceStatus: 'pending',
    paymentStatus: 'pending',
    teamSide: null,
    amountDue: 0,
    ...overrides,
  };
}

describe('splitPitchCost', () => {
  it('splits evenly when divisible', () => {
    const players = [
      makeEntry({ id: 'a', joinedAt: '2026-12-01T10:00:00Z' }),
      makeEntry({ id: 'b', joinedAt: '2026-12-01T10:01:00Z' }),
      makeEntry({ id: 'c', joinedAt: '2026-12-01T10:02:00Z' }),
      makeEntry({ id: 'd', joinedAt: '2026-12-01T10:03:00Z' }),
    ];

    const res = splitPitchCost(40, players);
    expect(res.billableCount).toBe(4);
    expect(res.remainderCents).toBe(0);
    expect(res.perPlayerBase).toBe(10);
    expect(Object.values(res.amounts)).toEqual([10, 10, 10, 10]);
  });

  it('distributes odd remainder cents to the latest enrollments by joinedAt', () => {
    const players = [
      makeEntry({ id: 'first', joinedAt: '2026-12-01T10:00:00Z' }),
      makeEntry({ id: 'third', joinedAt: '2026-12-01T10:02:00Z' }),
      makeEntry({ id: 'second', joinedAt: '2026-12-01T10:01:00Z' }),
    ];

    // 1000 cents / 3 = 333 base, remainder 1 -> assigned to 'third'
    const res = splitPitchCost(10, players);
    expect(res.amounts.first).toBe(3.33);
    expect(res.amounts.second).toBe(3.33);
    expect(res.amounts.third).toBe(3.34);
    expect(res.remainderCents).toBe(1);

    const sumCents = Object.values(res.amounts).reduce((acc, v) => acc + Math.round(v * 100), 0);
    expect(sumCents).toBe(1000);
  });

  it('excludes exempt, waitlist, and cancelled players while retaining no_show fee', () => {
    const players = [
      makeEntry({ id: 'p1', joinedAt: '2026-12-01T10:00:00Z', attendanceStatus: 'attended' }),
      makeEntry({ id: 'p2', joinedAt: '2026-12-01T10:01:00Z', attendanceStatus: 'no_show' }),
      makeEntry({ id: 'p3', joinedAt: '2026-12-01T10:02:00Z', paymentStatus: 'exempt' }),
      makeEntry({ id: 'p4', joinedAt: '2026-12-01T10:03:00Z', enrollmentStatus: 'waitlist' }),
      makeEntry({ id: 'p5', joinedAt: '2026-12-01T10:04:00Z', enrollmentStatus: 'cancelled' }),
    ];

    const res = splitPitchCost(20, players);
    expect(res.billableCount).toBe(2);
    expect(res.amounts.p1).toBe(10);
    expect(res.amounts.p2).toBe(10); // no_show retains fee
    expect(res.amounts.p3).toBe(0);
    expect(res.amounts.p4).toBe(0);
    expect(res.amounts.p5).toBe(0);
  });

  it('handles zero billable players safely', () => {
    const players = [makeEntry({ id: 'p1', joinedAt: '2026-12-01T10:00:00Z', paymentStatus: 'exempt' })];
    const res = splitPitchCost(50, players);
    expect(res.billableCount).toBe(0);
    expect(res.perPlayerBase).toBe(0);
    expect(res.amounts.p1).toBe(0);
  });
});
