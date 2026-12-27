import { describe, expect, it } from 'vitest';
import {
  floorsPerMinute,
  paceSecPerMileFromSpeedMph,
  solveConcept2Metrics,
  splitFromConcept2Watts,
  wattsFromConcept2Split,
} from './cardioMath';

describe('Cardio & Concept2 PM5 Solver', () => {
  it('computes 203 W for 2:00.0 split on BOTH RowErg (/500m) and BikeErg (/1000m)', () => {
    expect(wattsFromConcept2Split(120)).toBe(203);
    const rowSolved = solveConcept2Metrics('erg_row_ski', {
      durationSec: 480,
      distanceMeters: 2000,
    });
    expect(rowSolved.splitSec).toBe(120);
    expect(rowSolved.wattsAvg).toBe(203);

    const bikeSolved = solveConcept2Metrics('erg_bike', {
      durationSec: 480,
      distanceMeters: 4000,
    });
    expect(bikeSolved.splitSec).toBe(120);
    expect(bikeSolved.wattsAvg).toBe(203); // Must NOT double BikeErg split!
  });

  it('inverts Watts back to split seconds accurately', () => {
    expect(splitFromConcept2Watts(203)).toBeCloseTo(120, 0);
    expect(wattsFromConcept2Split(105)).toBe(302);
  });

  it('converts treadmill speed mph to pace sec/mi and computes stepmill floors/min', () => {
    expect(paceSecPerMileFromSpeedMph(8)).toBe(450); // 7:30/mi
    expect(floorsPerMinute(60, 900)).toBe(4);
  });
});
