import { describe, expect, it } from 'vitest';
import { calculateReliability, getReliabilityLabel } from '@/domain/reliability';

describe('calculateReliability', () => {
  it('returns 100 for a brand new player (Bayesian prior)', () => {
    expect(calculateReliability(0, 0)).toBe(100);
  });

  it('returns 100 when attended > 0 and noshow = 0', () => {
    expect(calculateReliability(15, 0)).toBe(100);
  });

  it('applies Bayesian smoothing for players with no-shows', () => {
    // ((7 + 3) / (7 + 2 + 3)) * 100 = 10 / 12 * 100 = 83.33 -> 83
    expect(calculateReliability(7, 2)).toBe(83);
    // ((0 + 3) / (0 + 3 + 3)) * 100 = 50
    expect(calculateReliability(0, 3)).toBe(50);
  });

  it('guards against negative values and clamps between 0 and 100', () => {
    expect(calculateReliability(-5, -2)).toBe(100);
    expect(calculateReliability(0, 9999)).toBe(0);
  });
});

describe('getReliabilityLabel', () => {
  it('maps score ranges to editorial labels', () => {
    expect(getReliabilityLabel(95)).toBe('Fiable');
    expect(getReliabilityLabel(80)).toBe('Regular');
    expect(getReliabilityLabel(60)).toBe('Irregular');
    expect(getReliabilityLabel(40)).toBe('Riesgo');
  });
});
