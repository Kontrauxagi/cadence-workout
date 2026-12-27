import { describe, expect, it } from 'vitest';
import {
  calculatePlatesForTarget,
  calculateTotalFromPlates,
  generateWarmupSets,
} from './plateMath';

describe('Bidirectional Plate Calculator & Warm-up Ramp', () => {
  it('computes Target -> Plates per side accurately for 45 lb bar and 66 lb sled', () => {
    const res = calculatePlatesForTarget(215, 45, [45, 35, 25, 10, 5, 2.5]);
    expect(res.achievableTotal).toBe(215);
    expect(res.remainderTotal).toBe(0);
    // Optimal with 35 lb plates: 45 + 35 + 5 = 85 per side
    expect(res.perSide).toEqual([
      { plate: 45, countPerSide: 1 },
      { plate: 35, countPerSide: 1 },
      { plate: 5, countPerSide: 1 },
    ]);
    // Without 35 lb plates: 45 + 25 + 10 + 5 = 85 per side
    const no35 = calculatePlatesForTarget(215, 45, [45, 25, 10, 5, 2.5]);
    expect(no35.perSide).toEqual([
      { plate: 45, countPerSide: 1 },
      { plate: 25, countPerSide: 1 },
      { plate: 10, countPerSide: 1 },
      { plate: 5, countPerSide: 1 },
    ]);

    // Precor Glutebuilder 66 lb base + two 45s per side = 246 lb
    expect(calculateTotalFromPlates([45, 45], 66)).toBe(246);
    // Nautilus Glute Drive 15 lb base + two 45s per side = 195 lb
    expect(calculateTotalFromPlates([45, 45], 15)).toBe(195);
  });

  it('generates W-tagged warm-up ramp sets below working weight', () => {
    const warmups = generateWarmupSets({
      blockId: 'b1',
      exerciseId: 'ex-flat-bench-press',
      workingWeight: 180,
      baseWeight: 45,
      loadMode: 'plates_plus_base',
      unit: 'lb',
    });
    expect(warmups.length).toBeGreaterThanOrEqual(2);
    expect(warmups.every((w) => w.setTag === 'warmup' && w.isWarmup)).toBe(true);
  });
});
