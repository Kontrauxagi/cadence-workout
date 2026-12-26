import { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Dumbbell,
  Flame,
  Home,
  Play,
  Sparkles,
} from 'lucide-react';
import type {
  Exercise,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../../types/workout';
import {
  calculateSessionStats,
  computeActivitySummary,
  getNextSuggestedPreset,
} from '../../utils/calculations';
import { Button } from '../../components/ui/Button';

interface TodayViewProps {
  presets: WorkoutPreset[];
  exercises: Exercise[];
  sessions: WorkoutSession[];
  activeSession?: WorkoutSession;
  preferredUnit: WeightUnit;
  onStartPreset: (preset: WorkoutPreset) => Promise<void>;
  onStartBlankGym: () => Promise<void>;
  onResumeActive: () => void;
}

export function TodayView({
  presets,
  exercises,
  sessions,
  activeSession,
  preferredUnit,
  onStartPreset,
  onStartBlankGym,
  onResumeActive,
}: TodayViewProps) {
  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const completedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'completed'),
    [sessions]
  );

  const nextPreset = useMemo(
    () => getNextSuggestedPreset(completedSessions, presets),
    [completedSessions, presets]
  );

  const activity = useMemo(
    () => computeActivitySummary(completedSessions),
    [completedSessions]
  );

  const lastStats = useMemo(
    () =>
      activity.lastSession
        ? calculateSessionStats(activity.lastSession, exerciseMap, preferredUnit)
        : null,
    [activity.lastSession, exerciseMap, preferredUnit]
  );

  const dayA = presets.find((p) => p.id === 'preset-day-a' || p.code === 'A');
  const dayB = presets.find((p) => p.id === 'preset-day-b' || p.code === 'B');
  const customPresets = presets.filter(
    (p) => p.id !== dayA?.id && p.id !== dayB?.id
  );

  const renderPresetPreview = (preset: WorkoutPreset) => {
    const names = preset.items
      .slice(0, 3)
      .map((item) => exerciseMap.get(item.exerciseId)?.name)
      .filter(Boolean);
    const remaining = Math.max(0, preset.items.length - names.length);
    return (
      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 mt-1">
        {names.join(' • ')}
        {remaining > 0 ? ` +${remaining} more` : ''}
      </p>
    );
  };

  return (
    <section id="today-dashboard" className="space-y-5">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amberfit-400">
            IronLog PWA
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Today
          </h1>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-obsidian-900 border border-white/10 text-xs font-semibold text-slate-300">
          <Flame className="w-3.5 h-3.5 text-amberfit-400" />
          <span className="font-mono tabular-nums">
            {activity.weeklyCount} this wk
          </span>
        </div>
      </header>

      {/* Next Up Rotation Card */}
      {nextPreset && (
        <div
          id="next-up-suggestion-card"
          className="surface-elevated rounded-3xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amberfit-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Next Up in Rotation</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold text-slate-300">
              Day {nextPreset.code}
            </span>
          </div>

          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">
              {nextPreset.name}
            </h2>
            {renderPresetPreview(nextPreset)}
          </div>

          <Button
            id="start-next-suggested-btn"
            variant="primary"
            size="lg"
            fullWidth
            onClick={() =>
              activeSession ? onResumeActive() : onStartPreset(nextPreset)
            }
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              {activeSession
                ? 'Resume Active Session First'
                : `Start Day ${nextPreset.code}`}
            </span>
          </Button>
        </div>
      )}

      {/* Quick-Start Grid */}
      <div className="space-y-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
          Quick Start
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {dayA && (
            <button
              id="quick-start-day-a"
              type="button"
              onClick={() => onStartPreset(dayA)}
              className="surface-card rounded-2xl p-4 text-left hover:border-white/20 active:scale-[0.99] transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amberfit-400">
                    <Home className="w-3.5 h-3.5" />
                    Preset A
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {dayA.items.length} exercises
                  </span>
                </div>
                <p className="text-base font-bold text-white mt-1.5">
                  Start Day A
                </p>
                {renderPresetPreview(dayA)}
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pt-1 border-t border-white/5">
                <span>Arms &amp; Shoulders</span>
                <ArrowRight className="w-4 h-4 text-amberfit-400" />
              </div>
            </button>
          )}

          {dayB && (
            <button
              id="quick-start-day-b"
              type="button"
              onClick={() => onStartPreset(dayB)}
              className="surface-card rounded-2xl p-4 text-left hover:border-white/20 active:scale-[0.99] transition-all flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amberfit-400">
                    <Home className="w-3.5 h-3.5" />
                    Preset B
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {dayB.items.length} exercises
                  </span>
                </div>
                <p className="text-base font-bold text-white mt-1.5">
                  Start Day B
                </p>
                {renderPresetPreview(dayB)}
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pt-1 border-t border-white/5">
                <span>Back, Chest &amp; Arms</span>
                <ArrowRight className="w-4 h-4 text-amberfit-400" />
              </div>
            </button>
          )}

          <button
            id="quick-start-blank-gym"
            type="button"
            onClick={onStartBlankGym}
            className="surface-card rounded-2xl p-4 text-left hover:border-white/20 active:scale-[0.99] transition-all flex flex-col justify-between gap-3 sm:col-span-2"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emeraldset-400">
                  <Building2 className="w-3.5 h-3.5" />
                  Commercial Gym
                </span>
                <p className="text-base font-bold text-white mt-1">
                  Start Blank Gym Session
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Opens gym gear picker for machines, cables, benches, Smith, and cardio.
                </p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-emeraldset-500/15 border border-emeraldset-500/30 flex items-center justify-center text-emeraldset-400 shrink-0">
                <Dumbbell className="w-5 h-5" />
              </div>
            </div>
          </button>

          {customPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onStartPreset(preset)}
              className="surface-card rounded-2xl p-4 text-left hover:border-white/20 active:scale-[0.99] transition-all flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-300 uppercase">
                    {preset.code} • {preset.location}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {preset.items.length} ex
                  </span>
                </div>
                <p className="text-base font-bold text-white mt-1">
                  {preset.name}
                </p>
                {renderPresetPreview(preset)}
              </div>
              <div className="flex items-center justify-end text-amberfit-400 text-xs font-semibold">
                <span>Start</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Snapshot */}
      <div className="surface-card rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Recent Snapshot
          </h2>
          <Calendar className="w-4 h-4 text-slate-500" />
        </div>

        {activity.lastSession && lastStats ? (
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <p className="text-[11px] text-slate-400">Last Workout</p>
              <p className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                {activity.lastSession.dateISO}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {activity.lastSession.title}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Sets Logged</p>
              <p className="font-mono text-sm font-bold text-emeraldset-400 tabular-nums mt-0.5">
                {lastStats.completedWorkingSets} sets
              </p>
              <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                {lastStats.totalVolume.toLocaleString()} {lastStats.volumeUnit}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Consistency</p>
              <p className="font-mono text-sm font-bold text-amberfit-400 tabular-nums mt-0.5">
                {activity.streakWeeksOrDays} streak
              </p>
              <p className="text-[11px] text-slate-400">
                {activity.weeklyCount} in 7 days
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-400">
            No completed sessions yet. Tap <strong className="text-white">Start Day A</strong> above to log your first workout.
          </p>
        )}
      </div>
    </section>
  );
}
