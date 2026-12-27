import { describe, expect, it } from 'vitest';
import { SEED_EXERCISES } from '../db/seed';
import { findStationTakenSubstitutes } from './stationSwap';

describe('findStationTakenSubstitutes', () => {
  it('ranks cross-equipment glute substitutes ahead of same-machine options for Hip Thrust Machine', () => {
    const hipThrustMachine =
      SEED_EXERCISES.find((e) => e.id === 'ex-hip-thrust-machine') ??
      SEED_EXERCISES.find((e) => e.name.toLowerCase().includes('hip thrust') && e.category === 'machine');

    expect(hipThrustMachine).toBeDefined();

    const subs = findStationTakenSubstitutes(hipThrustMachine!, SEED_EXERCISES, 10);
    expect(subs.length).toBeGreaterThan(0);

    const top = subs[0];
    expect(top.isAlternativeEquipment).toBe(true);
    expect(top.exercise.category).not.toBe('machine');

    const altCategories = new Set(subs.slice(0, 6).map((s) => s.exercise.category));
    expect(
      altCategories.has('smith') ||
        altCategories.has('barbell') ||
        altCategories.has('cable') ||
        altCategories.has('bodyweight')
    ).toBe(true);
  });

  it('returns empty array when current exercise is null', () => {
    expect(findStationTakenSubstitutes(null, SEED_EXERCISES)).toEqual([]);
  });
});
