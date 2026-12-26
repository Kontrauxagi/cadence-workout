import { useState } from 'react';
import {
  ArrowRightLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  Exercise,
  SessionExerciseBlock,
  SetLog,
  WeightUnit,
} from '../../types/workout';
import {
  calculateSetVolume,
  calculateUnilateralBalance,
  generateId,
} from '../../utils/calculations';
import { NumberStepper } from '../../components/ui/NumberStepper';

interface ExerciseBlockCardProps {
  block: SessionExerciseBlock;
  exercise: Exercise;
  swappedFromExercise?: Exercise;
  sets: SetLog[];
  onUpdateSet: (setId: string, patch: Partial<SetLog>, triggerRest?: boolean) => void;
  onAddSet: (newSets: SetLog[]) => void;
  onDeleteSet: (setId: string) => void;
  onUpdateBlock: (blockId: string, patch: Partial<SessionExerciseBlock>) => void;
  onToggleUnit: (blockId: string, nextUnit: WeightUnit) => void;
  onOpenSwap: (blockId: string) => void;
  onRemoveBlock: (blockId: string) => void;
}

export function ExerciseBlockCard({
  block,
  exercise,
  swappedFromExercise,
  sets,
  onUpdateSet,
  onAddSet,
  onDeleteSet,
  onUpdateBlock,
  onToggleUnit,
  onOpenSwap,
  onRemoveBlock,
}: ExerciseBlockCardProps) {
  const [cuesOpen, setCuesOpen] = useState(false);

  const blockUnit: WeightUnit = sets[0]?.unit ?? 'lb';
  const completedCount = sets.filter((s) => s.completed && !s.isWarmup).length;
  const totalCount = sets.filter((s) => !s.isWarmup).length;

  const unilateralBalance =
    exercise.loadMode === 'unilateral'
      ? calculateUnilateralBalance(sets, 'unilateral')
      : null;

  const blockVolume = exercise.isCardio
    ? 0
    : sets.reduce(
        (sum, s) =>
          s.completed ? sum + calculateSetVolume(s, exercise.loadMode, false) : sum,
        0
      );

  const handleAddSetClick = () => {
    if (exercise.isCardio) {
      const last = sets[sets.length - 1];
      onAddSet([
        {
          id: generateId('set'),
          sessionExerciseId: block.id,
          exerciseId: exercise.id,
          setNumber: sets.length + 1,
          side: 'both',
          unit: blockUnit,
          durationSec: last?.durationSec ?? 600,
          speed: last?.speed,
          inclinePct: last?.inclinePct,
          distance: last?.distance,
          machineSetting: block.machineSettingNote,
          completed: false,
        },
      ]);
      return;
    }

    if (exercise.loadMode === 'unilateral') {
      const maxNum = sets.reduce((m, s) => Math.max(m, s.setNumber), 0);
      const nextNum = maxNum + 1;
      const lastL = [...sets].reverse().find((s) => s.side === 'L');
      const lastR = [...sets].reverse().find((s) => s.side === 'R');
      onAddSet([
        {
          id: generateId('set'),
          sessionExerciseId: block.id,
          exerciseId: exercise.id,
          setNumber: nextNum,
          side: 'L',
          weight: lastL?.weight,
          unit: blockUnit,
          reps: lastL?.reps ?? 10,
          machineSetting: block.machineSettingNote,
          completed: false,
        },
        {
          id: generateId('set'),
          sessionExerciseId: block.id,
          exerciseId: exercise.id,
          setNumber: nextNum,
          side: 'R',
          weight: lastR?.weight ?? lastL?.weight,
          unit: blockUnit,
          reps: lastR?.reps ?? lastL?.reps ?? 10,
          machineSetting: block.machineSettingNote,
          completed: false,
        },
      ]);
      return;
    }

    const last = sets[sets.length - 1];
    onAddSet([
      {
        id: generateId('set'),
        sessionExerciseId: block.id,
        exerciseId: exercise.id,
        setNumber: sets.length + 1,
        side: 'both',
        weight: last?.weight,
        unit: blockUnit,
        reps: last?.reps ?? 10,
        machineSetting: block.machineSettingNote,
        completed: false,
      },
    ]);
  };

  return (
    <article
      data-exercise-block-id={block.id}
      data-exercise-id={exercise.id}
      className="surface-card rounded-3xl p-4 space-y-3.5"
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-bold text-white leading-snug">
              {exercise.name}
            </h3>
            {exercise.loadMode === 'bilateral_pair' && (
              <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                Pair ×2
              </span>
            )}
            {exercise.loadMode === 'unilateral' && (
              <span className="px-2 py-0.5 rounded-md bg-amberfit-500/15 border border-amberfit-500/30 text-[10px] font-bold uppercase tracking-wider text-amberfit-400">
                Unilateral L/R
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap mt-1 text-xs text-slate-400">
            <span className="capitalize">{exercise.category}</span>
            {block.targetSets && block.targetRepRange && !exercise.isCardio && (
              <>
                <span>•</span>
                <span>
                  Target {block.targetSets}×{block.targetRepRange}
                </span>
              </>
            )}
            <span>•</span>
            <span className="font-mono tabular-nums text-slate-300">
              {completedCount}/{totalCount} done
            </span>
            {blockVolume > 0 && (
              <>
                <span>•</span>
                <span className="font-mono tabular-nums text-emeraldset-400 font-semibold">
                  {Math.round(blockVolume).toLocaleString()} {blockUnit}
                </span>
              </>
            )}
          </div>

          {swappedFromExercise && (
            <p className="text-[11px] font-semibold text-amberfit-400 mt-1">
              Swapped from {swappedFromExercise.name} (preset unchanged)
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!exercise.isCardio && (
            <button
              type="button"
              onClick={() =>
                onToggleUnit(block.id, blockUnit === 'lb' ? 'kg' : 'lb')
              }
              aria-label={`Toggle weight unit for ${exercise.name}`}
              className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-obsidian-900 border border-white/10 text-xs font-mono font-bold uppercase text-amberfit-400 hover:bg-obsidian-800 transition-colors"
            >
              {blockUnit}
            </button>
          )}
          <button
            type="button"
            data-action="swap-exercise"
            onClick={() => onOpenSwap(block.id)}
            aria-label={`Swap ${exercise.name}`}
            className="min-h-[44px] px-2.5 rounded-xl bg-obsidian-900 border border-white/10 text-xs font-semibold text-slate-200 hover:bg-obsidian-800 inline-flex items-center gap-1 transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Swap</span>
          </button>
          <button
            type="button"
            onClick={() => onRemoveBlock(block.id)}
            aria-label={`Remove ${exercise.name}`}
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Cues & Machine Setup Collapsible Pill */}
      <div>
        <button
          type="button"
          data-action="toggle-cues"
          onClick={() => setCuesOpen((prev) => !prev)}
          aria-expanded={cuesOpen}
          className="min-h-[38px] px-3 rounded-full bg-obsidian-900 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white hover:bg-obsidian-800 inline-flex items-center gap-1.5 transition-colors"
        >
          <Info className="w-3.5 h-3.5 text-amberfit-400" />
          <span>Cues &amp; Setup</span>
          {block.machineSettingNote && (
            <span className="text-[11px] text-amberfit-400 truncate max-w-[140px]">
              • {block.machineSettingNote}
            </span>
          )}
          {cuesOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {cuesOpen && (
          <div className="mt-2.5 p-3.5 rounded-2xl bg-obsidian-950/85 border border-white/10 space-y-3">
            {exercise.setupHint && (
              <p className="text-xs text-slate-300">
                <span className="font-bold text-slate-200">Setup:</span>{' '}
                {exercise.setupHint}
              </p>
            )}

            {exercise.formCues.length > 0 && (
              <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
                {exercise.formCues.map((cue, idx) => (
                  <li key={idx}>{cue}</li>
                ))}
              </ul>
            )}

            <div>
              <label
                htmlFor={`machine-note-${block.id}`}
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1"
              >
                Machine / Setup Note
              </label>
              <input
                id={`machine-note-${block.id}`}
                type="text"
                value={block.machineSettingNote ?? ''}
                onChange={(e) =>
                  onUpdateBlock(block.id, { machineSettingNote: e.target.value })
                }
                placeholder="e.g., Seat 4, Pin 7, Rope attachment..."
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-900 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amberfit-500/60"
              />
            </div>
          </div>
        )}
      </div>

      {/* Cardio Block OR Strength Set Table */}
      {exercise.isCardio ? (
        <div className="space-y-2.5">
          {sets.map((set) => {
            const durationMin =
              set.durationSec !== undefined
                ? Math.round((set.durationSec / 60) * 100) / 100
                : undefined;
            return (
              <div
                key={set.id}
                data-set-id={set.id}
                className={`p-3 rounded-2xl border space-y-3 transition-colors ${
                  set.completed
                    ? 'bg-emeraldset-500/10 border-emeraldset-500/35'
                    : 'bg-obsidian-900/70 border-white/5'
                }`}
              >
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
                      value={set.speed}
                      step={0.5}
                      min={0}
                      max={30}
                      inputMode="decimal"
                      compact
                      onChange={(next) => onUpdateSet(set.id, { speed: next })}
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
                      onChange={(next) =>
                        onUpdateSet(set.id, { inclinePct: next })
                      }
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
                      onChange={(next) =>
                        onUpdateSet(set.id, { distance: next })
                      }
                    />
                  </div>
                </div>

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
                  <span>{set.completed ? 'Cardio Logged' : 'Mark Cardio Complete'}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          {/* Column headers */}
          <div className="grid grid-cols-[44px_1fr_1fr_48px] gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <span>Set</span>
            <span className="text-center">
              Weight ({blockUnit}
              {exercise.loadMode === 'bilateral_pair' ? '/hand' : ''})
            </span>
            <span className="text-center">Reps</span>
            <span className="text-center">Done</span>
          </div>

          {sets.map((set) => {
            const setLabel =
              set.side === 'both'
                ? String(set.setNumber)
                : `${set.setNumber}${set.side}`;
            return (
              <div
                key={set.id}
                data-set-id={set.id}
                data-set-side={set.side}
                className={`grid grid-cols-[44px_1fr_1fr_48px] gap-2 items-center p-1.5 rounded-2xl border transition-colors ${
                  set.completed
                    ? 'bg-emeraldset-500/10 border-emeraldset-500/35'
                    : 'bg-obsidian-900/60 border-white/5'
                }`}
              >
                <button
                  type="button"
                  title="Tap to remove set if uncompleted"
                  onClick={() => {
                    if (sets.length > 1 && !set.completed) {
                      onDeleteSet(set.id);
                    }
                  }}
                  className={`min-h-[44px] rounded-xl font-mono text-xs font-bold flex items-center justify-center ${
                    set.side === 'L'
                      ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                      : set.side === 'R'
                      ? 'bg-amberfit-500/15 text-amberfit-300 border border-amberfit-500/30'
                      : 'bg-obsidian-950 text-slate-300 border border-white/10'
                  }`}
                >
                  {setLabel}
                </button>

                <NumberStepper
                  ariaLabel={`${exercise.name} set ${setLabel} weight`}
                  value={set.weight}
                  step={blockUnit === 'kg' ? 1 : 2.5}
                  min={0}
                  max={2000}
                  inputMode="decimal"
                  compact
                  onChange={(next) => onUpdateSet(set.id, { weight: next })}
                />

                <NumberStepper
                  ariaLabel={`${exercise.name} set ${setLabel} reps`}
                  value={set.reps}
                  step={1}
                  min={0}
                  max={200}
                  inputMode="numeric"
                  compact
                  onChange={(next) => onUpdateSet(set.id, { reps: next })}
                />

                <button
                  type="button"
                  data-action="toggle-set-complete"
                  aria-label={`Mark ${exercise.name} set ${setLabel} ${
                    set.completed ? 'incomplete' : 'complete'
                  }`}
                  aria-pressed={set.completed}
                  onClick={() => {
                    const nextCompleted = !set.completed;
                    onUpdateSet(
                      set.id,
                      {
                        completed: nextCompleted,
                        completedAt: nextCompleted
                          ? new Date().toISOString()
                          : undefined,
                      },
                      nextCompleted && !set.isWarmup
                    );
                  }}
                  className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                    set.completed
                      ? 'bg-emeraldset-500 text-obsidian-950 shadow-sm shadow-emeraldset-500/30'
                      : 'bg-obsidian-950 border border-white/15 text-slate-400 hover:text-white hover:border-white/30'
                  }`}
                >
                  <Check className="w-5 h-5" strokeWidth={2.75} />
                </button>
              </div>
            );
          })}

          {unilateralBalance && unilateralBalance.totalReps > 0 && (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-obsidian-950/70 border border-white/5 text-xs font-mono tabular-nums text-slate-300">
              <span>
                L: {unilateralBalance.leftReps} reps ({unilateralBalance.leftVolume}{' '}
                {blockUnit})
              </span>
              <span>
                R: {unilateralBalance.rightReps} reps ({unilateralBalance.rightVolume}{' '}
                {blockUnit})
              </span>
            </div>
          )}
        </div>
      )}

      {/* Footer Add Set */}
      <button
        type="button"
        onClick={handleAddSetClick}
        className="w-full min-h-[44px] rounded-xl bg-obsidian-900/90 border border-dashed border-white/15 text-xs font-semibold text-slate-300 hover:text-white hover:border-white/25 inline-flex items-center justify-center gap-1.5 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>
          {exercise.isCardio
            ? 'Add Cardio Interval'
            : exercise.loadMode === 'unilateral'
            ? 'Add L / R Set Pair'
            : 'Add Set'}
        </span>
      </button>
    </article>
  );
}
