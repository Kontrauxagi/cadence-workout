import { useState } from 'react';
import { Calculator, Check } from 'lucide-react';
import type { CardioProfile, Exercise, SetLog } from '../../types/workout';
import {
  floorsPerMinute,
  formatSplitMMSS,
  paceSecPerMileFromSpeedMph,
  parseSplitMMSS,
  solveConcept2Metrics,
  wattsFromConcept2Split,
} from '../../utils/cardioMath';
import { NumberStepper } from '../../components/ui/NumberStepper';

interface CardioBlockProps {
  exercise: Exercise;
  sets: SetLog[];
  onUpdateSet: (setId: string, patch: Partial<SetLog>, triggerRest?: boolean) => void;
}

export function CardioBlock({ exercise, sets, onUpdateSet }: CardioBlockProps) {
  const profile: CardioProfile = exercise.cardioProfile ?? 'treadmill';
  const [splitDrafts, setSplitDrafts] = useState<Record<string, string>>({});

  return (
    <div className="space-y-2.5">
      {sets.map((set) => {
        const durationMin =
          set.durationSec !== undefined
            ? Math.round((set.durationSec / 60) * 100) / 100
            : undefined;
        const speed = set.speed ?? set.speedMphOrKph;
        const paceSec = speed ? paceSecPerMileFromSpeedMph(speed) : undefined;
        const fpm = floorsPerMinute(set.floors, set.durationSec);
        const isErg = profile === 'erg_row_ski' || profile === 'erg_bike';
        const splitLabel = profile === 'erg_bike' ? 'Split /1000m' : 'Split /500m';

        const handleSolveErg = (patch: Partial<SetLog>) => {
          if (!isErg) {
            onUpdateSet(set.id, patch);
            return;
          }
          const solved = solveConcept2Metrics(profile, {
            durationSec: patch.durationSec ?? set.durationSec,
            distanceMeters: patch.distanceMeters ?? set.distanceMeters,
            splitSec: patch.splitSec ?? (patch.wattsAvg ? undefined : set.splitSec),
            wattsAvg: patch.wattsAvg ?? (patch.splitSec ? undefined : set.wattsAvg),
          });
          onUpdateSet(set.id, {
            ...patch,
            durationSec: solved.durationSec,
            distanceMeters: solved.distanceMeters,
            splitSec: solved.splitSec,
            wattsAvg: solved.wattsAvg,
          });
        };

        return (
          <div
            key={set.id}
            data-set-id={set.id}
            data-cardio-profile={profile}
            className={`p-3 rounded-2xl border space-y-3 transition-colors ${
              set.completed
                ? 'bg-emeraldset-500/10 border-emeraldset-500/35'
                : 'bg-obsidian-900/70 border-white/5'
            }`}
          >
            {/* Treadmill */}
            {profile === 'treadmill' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Duration (min)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} duration minutes`}
                      value={durationMin}
                      step={1}
                      min={0}
                      max={300}
                      inputMode="decimal"
                      compact
                      onChange={(nextMin) =>
                        onUpdateSet(set.id, {
                          durationSec:
                            nextMin === undefined
                              ? undefined
                              : Math.round(nextMin * 60),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Speed
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} speed`}
                      value={speed}
                      step={0.5}
                      min={0}
                      max={30}
                      inputMode="decimal"
                      compact
                      onChange={(next) =>
                        onUpdateSet(set.id, { speed: next, speedMphOrKph: next })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Incline (%)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} incline percent`}
                      value={set.inclinePct}
                      step={0.5}
                      min={0}
                      max={40}
                      inputMode="decimal"
                      compact
                      onChange={(next) => onUpdateSet(set.id, { inclinePct: next })}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Distance
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} distance`}
                      value={set.distance}
                      step={0.1}
                      min={0}
                      max={100}
                      inputMode="decimal"
                      compact
                      onChange={(next) => onUpdateSet(set.id, { distance: next })}
                    />
                  </div>
                </div>
                {paceSec && (
                  <p className="text-[11px] font-mono text-cadence-400 px-1">
                    Pace: {formatSplitMMSS(paceSec)} /mi
                  </p>
                )}
              </>
            )}

            {/* Stepmill */}
            {profile === 'stepmill' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Duration (min)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} duration minutes`}
                      value={durationMin}
                      step={1}
                      min={0}
                      max={240}
                      inputMode="decimal"
                      compact
                      onChange={(nextMin) =>
                        onUpdateSet(set.id, {
                          durationSec:
                            nextMin === undefined
                              ? undefined
                              : Math.round(nextMin * 60),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Floors
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} floors`}
                      value={set.floors}
                      step={5}
                      min={0}
                      max={500}
                      inputMode="numeric"
                      compact
                      onChange={(next) => onUpdateSet(set.id, { floors: next })}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Level (1–26)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} level`}
                      value={set.levelOrDamper}
                      step={1}
                      min={1}
                      max={26}
                      inputMode="numeric"
                      compact
                      onChange={(next) =>
                        onUpdateSet(set.id, { levelOrDamper: next })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Step Rate (SPM)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} SPM`}
                      value={set.cadenceOrSpm}
                      step={2}
                      min={0}
                      max={200}
                      inputMode="numeric"
                      compact
                      onChange={(next) =>
                        onUpdateSet(set.id, { cadenceOrSpm: next })
                      }
                    />
                  </div>
                </div>
                {fpm && (
                  <p className="text-[11px] font-mono text-cadence-400 px-1">
                    Rate: {fpm} floors/min
                  </p>
                )}
              </>
            )}

            {/* Concept2 RowErg / SkiErg / BikeErg */}
            {isErg && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cadence-400">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>
                    PM5 Cubic Solver ({profile === 'erg_bike' ? '/1000m' : '/500m'})
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Duration (min)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} duration minutes`}
                      value={durationMin}
                      step={1}
                      min={0}
                      max={300}
                      inputMode="decimal"
                      compact
                      onChange={(nextMin) =>
                        handleSolveErg({
                          durationSec:
                            nextMin === undefined
                              ? undefined
                              : Math.round(nextMin * 60),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Distance (m)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} distance meters`}
                      value={set.distanceMeters}
                      step={100}
                      min={0}
                      max={100000}
                      inputMode="numeric"
                      compact
                      onChange={(next) =>
                        handleSolveErg({ distanceMeters: next })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      {splitLabel} (mm:ss)
                    </label>
                    <input
                      type="text"
                      aria-label={`${exercise.name} split`}
                      placeholder="2:00"
                      value={
                        splitDrafts[set.id] ??
                        (set.splitSec ? formatSplitMMSS(set.splitSec) : '')
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        setSplitDrafts((prev) => ({ ...prev, [set.id]: val }));
                        const parsed = parseSplitMMSS(val);
                        if (parsed) {
                          onUpdateSet(set.id, {
                            splitSec: parsed,
                            wattsAvg: wattsFromConcept2Split(parsed),
                          });
                        }
                      }}
                      onBlur={() => {
                        setSplitDrafts((prev) => {
                          const next = { ...prev };
                          delete next[set.id];
                          return next;
                        });
                      }}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-center font-mono text-base font-semibold text-white tabular-nums focus:outline-none focus:border-cadence-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Avg Watts
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} avg watts`}
                      value={set.wattsAvg}
                      step={5}
                      min={0}
                      max={2000}
                      inputMode="numeric"
                      compact
                      onChange={(next) => handleSolveErg({ wattsAvg: next })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      {profile === 'erg_bike' ? 'Cadence (RPM)' : 'Stroke Rate (SPM)'}
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} cadence`}
                      value={set.cadenceOrSpm}
                      step={1}
                      min={0}
                      max={150}
                      inputMode="numeric"
                      compact
                      onChange={(next) =>
                        onUpdateSet(set.id, { cadenceOrSpm: next })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Damper (1–10)
                    </label>
                    <NumberStepper
                      ariaLabel={`${exercise.name} damper`}
                      value={set.levelOrDamper}
                      step={1}
                      min={1}
                      max={10}
                      inputMode="numeric"
                      compact
                      onChange={(next) =>
                        onUpdateSet(set.id, { levelOrDamper: next })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Air Bike */}
            {profile === 'air_bike' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Duration (min)
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} duration`}
                    value={durationMin}
                    step={0.5}
                    min={0}
                    max={180}
                    inputMode="decimal"
                    compact
                    onChange={(nextMin) =>
                      onUpdateSet(set.id, {
                        durationSec:
                          nextMin === undefined
                            ? undefined
                            : Math.round(nextMin * 60),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Calories
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} calories`}
                    value={set.calories}
                    step={5}
                    min={0}
                    max={5000}
                    inputMode="numeric"
                    compact
                    onChange={(next) => onUpdateSet(set.id, { calories: next })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Avg Watts
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} avg watts`}
                    value={set.wattsAvg}
                    step={10}
                    min={0}
                    max={2500}
                    inputMode="numeric"
                    compact
                    onChange={(next) => onUpdateSet(set.id, { wattsAvg: next })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    RPM
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} RPM`}
                    value={set.cadenceOrSpm}
                    step={2}
                    min={0}
                    max={200}
                    inputMode="numeric"
                    compact
                    onChange={(next) =>
                      onUpdateSet(set.id, { cadenceOrSpm: next })
                    }
                  />
                </div>
              </div>
            )}

            {/* Stationary Cycle / Elliptical / Vertical Climber */}
            {(profile === 'stationary_cycle' ||
              profile === 'elliptical_arc' ||
              profile === 'vertical_climber') && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Duration (min)
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} duration`}
                    value={durationMin}
                    step={1}
                    min={0}
                    max={300}
                    inputMode="decimal"
                    compact
                    onChange={(nextMin) =>
                      onUpdateSet(set.id, {
                        durationSec:
                          nextMin === undefined
                            ? undefined
                            : Math.round(nextMin * 60),
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    {profile === 'vertical_climber'
                      ? 'Vertical (ft/m)'
                      : 'Distance'}
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} distance`}
                    value={
                      profile === 'vertical_climber'
                        ? set.distanceMeters
                        : set.distance
                    }
                    step={profile === 'vertical_climber' ? 50 : 0.5}
                    min={0}
                    max={50000}
                    inputMode="decimal"
                    compact
                    onChange={(next) =>
                      onUpdateSet(
                        set.id,
                        profile === 'vertical_climber'
                          ? { distanceMeters: next }
                          : { distance: next }
                      )
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Resistance / Level
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} level`}
                    value={set.levelOrDamper}
                    step={1}
                    min={0}
                    max={32}
                    inputMode="numeric"
                    compact
                    onChange={(next) =>
                      onUpdateSet(set.id, { levelOrDamper: next })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    {profile === 'stationary_cycle'
                      ? 'Avg Watts'
                      : profile === 'elliptical_arc'
                      ? 'Cadence (SPM)'
                      : 'Climb Rate'}
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} output`}
                    value={
                      profile === 'stationary_cycle'
                        ? set.wattsAvg
                        : set.cadenceOrSpm
                    }
                    step={profile === 'stationary_cycle' ? 5 : 2}
                    min={0}
                    max={2000}
                    inputMode="numeric"
                    compact
                    onChange={(next) =>
                      onUpdateSet(
                        set.id,
                        profile === 'stationary_cycle'
                          ? { wattsAvg: next }
                          : { cadenceOrSpm: next }
                      )
                    }
                  />
                </div>
              </div>
            )}

            {/* Loaded Conditioning (Sled Push/Pull, Farmer's Carry, Yoke, Ropes, Jump Rope) */}
            {profile === 'loaded_conditioning' && (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Load ({set.unit})
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} load`}
                    value={set.weight}
                    step={5}
                    min={0}
                    max={2000}
                    inputMode="decimal"
                    compact
                    onChange={(next) => onUpdateSet(set.id, { weight: next })}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Dist (m/ft)
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} distance`}
                    value={set.distanceMeters}
                    step={10}
                    min={0}
                    max={10000}
                    inputMode="numeric"
                    compact
                    onChange={(next) =>
                      onUpdateSet(set.id, { distanceMeters: next })
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Time (s)
                  </label>
                  <NumberStepper
                    ariaLabel={`${exercise.name} time seconds`}
                    value={set.durationSec}
                    step={5}
                    min={0}
                    max={3600}
                    inputMode="numeric"
                    compact
                    onChange={(next) =>
                      onUpdateSet(set.id, { durationSec: next })
                    }
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              data-action="toggle-set-complete"
              onClick={() =>
                onUpdateSet(
                  set.id,
                  {
                    completed: !set.completed,
                    completedAt: !set.completed
                      ? new Date().toISOString()
                      : undefined,
                  },
                  false
                )
              }
              className={`w-full min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                set.completed
                  ? 'bg-emeraldset-500 text-obsidian-950'
                  : 'bg-obsidian-800 text-slate-200 border border-white/10 hover:bg-obsidian-700'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>
                {set.completed ? 'Cardio Logged' : 'Mark Cardio Complete'}
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
