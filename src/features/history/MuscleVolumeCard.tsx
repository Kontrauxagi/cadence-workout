import { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import {
  MUSCLE_LABELS,
  type Exercise,
  type WorkoutSession,
} from '../../types/workout';
import {
  computeWeeklyFractionalVolume,
  groupFractionalVolume,
  type MuscleGroupBucket,
} from '../../utils/analytics';

interface MuscleVolumeCardProps {
  sessions: WorkoutSession[];
  exerciseMap: Map<string, Exercise>;
}

const BUCKET_ORDER: MuscleGroupBucket[] = [
  'Upper Push',
  'Upper Pull',
  'Arms',
  'Lower',
  'Core',
];

export function MuscleVolumeCard({
  sessions,
  exerciseMap,
}: MuscleVolumeCardProps) {
  const [expanded, setExpanded] = useState(true);

  const grouped = useMemo(() => {
    const totals = computeWeeklyFractionalVolume(sessions, exerciseMap);
    return groupFractionalVolume(totals);
  }, [sessions, exerciseMap]);

  const highVolumeCount = useMemo(
    () =>
      Object.values(grouped)
        .flat()
        .filter((m) => m.isHighVolume).length,
    [grouped]
  );

  const hasAny = Object.values(grouped).some((arr) => arr.length > 0);
  if (!hasAny) return null;

  return (
    <section
      id="muscle-volume-card"
      className="surface-card rounded-3xl p-4 space-y-3"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <BarChart3 className="w-4 h-4 text-cadence-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              7-Day Fractional Muscle Volume
            </h2>
            <p className="text-[11px] text-slate-400">
              1.0 primary • 0.5 secondary • 0 warm-up/drop/RIR&gt;4
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {highVolumeCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              {highVolumeCount} &ge;20
            </span>
          )}
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-slate-400" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="space-y-3 pt-1 border-t border-white/5">
          {BUCKET_ORDER.map((bucket) => {
            const items = grouped[bucket];
            if (items.length === 0) return null;
            return (
              <div key={bucket} className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {bucket}
                </p>
                {items.map((item) => {
                  const widthPct = Math.min(100, (item.sets / 24) * 100);
                  return (
                    <div key={item.muscleId} className="space-y-0.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 font-medium">
                          {MUSCLE_LABELS[item.muscleId]}
                        </span>
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            item.isHighVolume
                              ? 'text-amber-300'
                              : 'text-cadence-400'
                          }`}
                        >
                          {item.sets} sets
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-obsidian-950 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            item.isHighVolume
                              ? 'bg-amber-400'
                              : 'bg-cadence-500'
                          }`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
