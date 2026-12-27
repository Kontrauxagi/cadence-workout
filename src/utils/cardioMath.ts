import type { CardioProfile } from '../types/workout';
import { roundToTwo } from './calculations';

/**
 * Concept2 PM5 cubic power equation:
 * Watts = 2.80 / (splitSec / 500)^3
 *
 * IMPORTANT:
 * - RowErg & SkiErg pass split per 500m directly.
 * - BikeErg passes split per 1000m directly (2:00.0/1000m = 203 W, same as 2:00.0/500m on RowErg!).
 */
export function wattsFromConcept2Split(splitSec: number): number {
  if (splitSec <= 0) return 0;
  return Math.round(2.8 / Math.pow(splitSec / 500, 3));
}

export function splitFromConcept2Watts(watts: number): number {
  if (watts <= 0) return 0;
  return roundToTwo(500 * Math.cbrt(2.8 / watts));
}

export interface Concept2SolvedMetrics {
  durationSec?: number;
  distanceMeters?: number;
  splitSec?: number;
  wattsAvg?: number;
}

/**
 * Given any two of { durationSec, distanceMeters, splitSec/wattsAvg }, solves the third.
 */
export function solveConcept2Metrics(
  profile: Extract<CardioProfile, 'erg_row_ski' | 'erg_bike'>,
  input: Concept2SolvedMetrics
): Concept2SolvedMetrics {
  const splitBaseMeters = profile === 'erg_bike' ? 1000 : 500;
  let { durationSec, distanceMeters, splitSec, wattsAvg } = input;

  // Derive split <-> watts when one is provided
  if (splitSec && splitSec > 0 && !wattsAvg) {
    wattsAvg = wattsFromConcept2Split(splitSec);
  } else if (wattsAvg && wattsAvg > 0 && !splitSec) {
    splitSec = splitFromConcept2Watts(wattsAvg);
  }

  // Solve third variable from any pair
  if (durationSec && durationSec > 0 && distanceMeters && distanceMeters > 0) {
    splitSec = roundToTwo(durationSec / (distanceMeters / splitBaseMeters));
    wattsAvg = wattsFromConcept2Split(splitSec);
  } else if (durationSec && durationSec > 0 && splitSec && splitSec > 0 && !distanceMeters) {
    distanceMeters = Math.round((durationSec / splitSec) * splitBaseMeters);
  } else if (distanceMeters && distanceMeters > 0 && splitSec && splitSec > 0 && !durationSec) {
    durationSec = Math.round((distanceMeters / splitBaseMeters) * splitSec);
  }

  return { durationSec, distanceMeters, splitSec, wattsAvg };
}

export function formatSplitMMSS(splitSec: number): string {
  if (!splitSec || splitSec <= 0) return '--:--';
  const mins = Math.floor(splitSec / 60);
  const secs = Math.floor(splitSec % 60);
  const tenths = Math.floor((splitSec - Math.floor(splitSec)) * 10);
  return tenths > 0
    ? `${mins}:${String(secs).padStart(2, '0')}.${tenths}`
    : `${mins}:${String(secs).padStart(2, '0')}`;
}

export function parseSplitMMSS(text: string): number | undefined {
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  if (trimmed.includes(':')) {
    const [mStr, sStr] = trimmed.split(':');
    const mins = Number(mStr);
    const secs = Number(sStr);
    if (Number.isNaN(mins) || Number.isNaN(secs) || mins < 0 || secs < 0 || secs >= 60) {
      return undefined;
    }
    return roundToTwo(mins * 60 + secs);
  }
  const num = Number(trimmed);
  return !Number.isNaN(num) && num > 0 ? roundToTwo(num) : undefined;
}

/**
 * Converts treadmill speed (mph) into pace (seconds per mile).
 * Example: 8 mph -> 450 sec/mi (7:30/mi).
 */
export function paceSecPerMileFromSpeedMph(speedMph: number): number | undefined {
  if (!speedMph || speedMph <= 0) return undefined;
  return roundToTwo(3600 / speedMph);
}

export function speedMphFromPaceSecPerMile(paceSec: number): number | undefined {
  if (!paceSec || paceSec <= 0) return undefined;
  return roundToTwo(3600 / paceSec);
}

export function floorsPerMinute(floors?: number, durationSec?: number): number | undefined {
  if (!floors || !durationSec || durationSec <= 0) return undefined;
  return roundToTwo(floors / (durationSec / 60));
}
