import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  Clock,
  Compass,
  Flag,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import { appendHomeDumbbellWeight, db, updateAppSetting } from '../../db/database';
import type {
  AppSettingsSnapshot,
  EquipmentProfile,
  Exercise,
  ScannedMachineProfile,
  SessionExerciseBlock,
  SetLog,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../../types/workout';
import { generateId, getSetTag } from '../../utils/calculations';
import {
  buildUpdatedPresetFromSession,
  getDoubleProgressionSuggestion,
} from '../../utils/analytics';
import { triggerSetCompleteHaptic } from '../../utils/haptics';
import { useWakeLock } from '../../utils/pwaGuard';
import {
  addExerciseToSession,
  swapExerciseInSession,
} from './sessionActions';
import { ExerciseBlockCard } from './ExerciseBlockCard';
import { SwapExerciseModal } from './SwapExerciseModal';
import { AddExerciseModal } from './AddExerciseModal';
import { PlateCalculatorModal } from './PlateCalculatorModal';
import { FinishWorkoutModal } from './FinishWorkoutModal';
import { RestTimerBar, type ActiveRestTimer } from './RestTimerBar';
import { Button } from '../../components/ui/Button';

interface ActiveSessionViewProps {
  session: WorkoutSession;
  presets: WorkoutPreset[];
  allSessions: WorkoutSession[];
  exercises: Exercise[];
  equipmentProfiles: EquipmentProfile[];
  machineProfiles: ScannedMachineProfile[];
  settings: AppSettingsSnapshot;
  autoOpenAddGymPicker?: boolean;
  onConsumeAutoOpenPicker?: () => void;
  onOpenScanner: (defaultExerciseId?: string) => void;
  onOpenSetupBasics: () => void;
  onMinimize: () => void;
  onFinished: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function ActiveSessionView({
  session,
  presets,
  allSessions,
  exercises,
  equipmentProfiles,
  machineProfiles,
  settings,
  autoOpenAddGymPicker = false,
  onConsumeAutoOpenPicker,
  onOpenScanner,
  onOpenSetupBasics,
  onMinimize,
  onFinished,
  onToast,
}: ActiveSessionViewProps) {
  const [swapBlockId, setSwapBlockId] = useState<string | null>(null);
  const [plateCalcTarget, setPlateCalcTarget] = useState<{
    blockId: string;
    setId: string;
  } | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalFilter, setAddModalFilter] = useState<'all' | 'gym'>('all');
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [restTimer, setRestTimer] = useState<ActiveRestTimer | null>(null);
  const [elapsedMin, setElapsedMin] = useState(0);

  const isQuickLog = session.mode === 'quick_log';
  useWakeLock(settings.keepScreenAwake && !isQuickLog);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const completedSessions = useMemo(
    () => allSessions.filter((s) => s.status === 'completed'),
    [allSessions]
  );

  const activeProfile = useMemo(
    () =>
      equipmentProfiles.find(
        (p) => p.id === (session.equipmentProfileId ?? settings.activeProfileId)
      ) ?? equipmentProfiles[0],
    [equipmentProfiles, session.equipmentProfileId, settings.activeProfileId]
  );

  const currentPreset = useMemo(
    () =>
      session.presetId
        ? presets.find((p) => p.id === session.presetId)
        : undefined,
    [presets, session.presetId]
  );

  useEffect(() => {
    if (autoOpenAddGymPicker) {
      setAddModalFilter('gym');
      setAddModalOpen(true);
      onConsumeAutoOpenPicker?.();
    }
  }, [autoOpenAddGymPicker, onConsumeAutoOpenPicker]);

  useEffect(() => {
    const syncElapsed = () => {
      const diff = Date.now() - new Date(session.startedAt).getTime();
      setElapsedMin(Math.max(0, Math.floor(diff / 60000)));
    };
    syncElapsed();
    const id = window.setInterval(syncElapsed, 15_000);
    return () => window.clearInterval(id);
  }, [session.startedAt]);

  const sortedBlocks = useMemo(
    () => [...session.blocks].sort((a, b) => a.order - b.order),
    [session.blocks]
  );

  // Map superset labels like A1 / A2
  const supersetBadgeMap = useMemo(() => {
    const labels = new Map<string, string>();
    const groupCounts = new Map<string, number>();
    const groupLetters = new Map<string, string>();
    let letterIdx = 0;

    for (const block of sortedBlocks) {
      if (!block.supersetGroupId) continue;
      let letter = groupLetters.get(block.supersetGroupId);
      if (!letter) {
        letter = String.fromCharCode(65 + (letterIdx % 26));
        letterIdx += 1;
        groupLetters.set(block.supersetGroupId, letter);
      }
      const nextCount = (groupCounts.get(block.supersetGroupId) ?? 0) + 1;
      groupCounts.set(block.supersetGroupId, nextCount);
      labels.set(block.id, `${letter}${nextCount}`);
    }
    return labels;
  }, [sortedBlocks]);

  const persistSession = async (next: WorkoutSession) => {
    await db.sessions.put(next);
  };

  const handleUpdateSet = async (
    setId: string,
    patch: Partial<SetLog>,
    triggerRest = false
  ) => {
    const targetSet = session.sets.find((s) => s.id === setId);
    if (!targetSet) return;

    const updatedSets = session.sets.map((s) =>
      s.id === setId ? { ...s, ...patch } : s
    );
    await persistSession({ ...session, sets: updatedSets });

    if (patch.completed) {
      triggerSetCompleteHaptic('cadence-ios-taptic-label');
    }

    if (triggerRest && !isQuickLog) {
      const block = session.blocks.find(
        (b) => b.id === targetSet.sessionExerciseId
      );
      const ex = exerciseMap.get(targetSet.exerciseId);
      const tag = getSetTag({ ...targetSet, ...patch });

      // Defer rest timer if this block is A1 of an A1/A2 superset
      const ssBadge = block ? supersetBadgeMap.get(block.id) : undefined;
      if (ssBadge && ssBadge.endsWith('1')) {
        onToast('Superset paired — move straight to next exercise!');
        return;
      }

      const restSec =
        tag === 'warmup'
          ? ex?.warmupRestSec ?? 45
          : block?.restSec ?? ex?.defaultRestSec ?? 75;
      if (restSec > 0) {
        setRestTimer({
          endTimeMs: Date.now() + restSec * 1000,
          totalSec: restSec,
          exerciseName: ex?.name ?? 'Rest',
        });
      }
    }
  };

  const handleAddSet = async (newSets: SetLog[], prepend = false) => {
    await persistSession({
      ...session,
      sets: prepend
        ? [...newSets, ...session.sets]
        : [...session.sets, ...newSets],
    });
  };

  const handleDeleteSet = async (setId: string) => {
    await persistSession({
      ...session,
      sets: session.sets.filter((s) => s.id !== setId),
    });
  };

  const handleUpdateBlock = async (
    blockId: string,
    patch: Partial<SessionExerciseBlock>
  ) => {
    const updatedBlocks = session.blocks.map((b) =>
      b.id === blockId ? { ...b, ...patch } : b
    );
    const updatedSets =
      patch.machineSettingNote !== undefined
        ? session.sets.map((s) =>
            s.sessionExerciseId === blockId
              ? { ...s, machineSetting: patch.machineSettingNote }
              : s
          )
        : session.sets;

    await persistSession({
      ...session,
      blocks: updatedBlocks,
      sets: updatedSets,
    });
  };

  const handleToggleUnit = async (blockId: string, nextUnit: WeightUnit) => {
    const updatedSets = session.sets.map((s) =>
      s.sessionExerciseId === blockId ? { ...s, unit: nextUnit } : s
    );
    await persistSession({ ...session, sets: updatedSets });
  };

  const handleRemoveBlock = async (blockId: string) => {
    await persistSession({
      ...session,
      blocks: session.blocks.filter((b) => b.id !== blockId),
      sets: session.sets.filter((s) => s.sessionExerciseId !== blockId),
    });
  };

  const handleToggleSupersetWithNext = async (index: number) => {
    const cur = sortedBlocks[index];
    const next = sortedBlocks[index + 1];
    if (!cur) return;

    if (cur.supersetGroupId) {
      const gid = cur.supersetGroupId;
      await persistSession({
        ...session,
        blocks: session.blocks.map((b) =>
          b.supersetGroupId === gid ? { ...b, supersetGroupId: undefined } : b
        ),
      });
      onToast('Superset unlinked');
      return;
    }

    if (!next) return;
    const gid = generateId('ss');
    await persistSession({
      ...session,
      blocks: session.blocks.map((b) =>
        b.id === cur.id || b.id === next.id
          ? { ...b, supersetGroupId: gid }
          : b
      ),
    });
    onToast('Linked as Superset');
  };

  const handleSelectReplacement = async (replacement: Exercise) => {
    if (!swapBlockId) return;
    await swapExerciseInSession(
      session,
      swapBlockId,
      replacement,
      settings.defaultUnit,
      settings.userBodyweightLb
    );
    setSwapBlockId(null);
    onToast(`Swapped to ${replacement.name}`);
  };

  const handleSelectAddExercise = async (exercise: Exercise) => {
    await addExerciseToSession(
      session,
      exercise,
      settings.defaultUnit,
      settings.userBodyweightLb
    );
    setAddModalOpen(false);
    onToast(`Added ${exercise.name}`);
  };

  const handleApplyPlateCalc = async (
    platesIronWeight: number,
    baseWeight: number
  ) => {
    if (!plateCalcTarget) return;
    const { blockId } = plateCalcTarget;
    const updatedBlocks = session.blocks.map((b) =>
      b.id === blockId ? { ...b, baseWeightLb: baseWeight } : b
    );
    const updatedSets = session.sets.map((s) =>
      s.sessionExerciseId === blockId && !s.completed
        ? { ...s, weight: platesIronWeight, baseWeightSnapshot: baseWeight }
        : s
    );
    await persistSession({
      ...session,
      blocks: updatedBlocks,
      sets: updatedSets,
    });
    onToast(`Applied ${platesIronWeight} plates + ${baseWeight} base`);
  };

  const handleDiscardSession = async () => {
    await db.sessions.delete(session.id);
    setRestTimer(null);
    onToast('Active workout discarded');
    onFinished();
  };

  const handleConfirmFinish = async (notes: string, shouldUpdatePreset: boolean) => {
    const completedSession: WorkoutSession = {
      ...session,
      sessionNotes: notes.trim() || undefined,
      status: 'completed',
      completedAt: new Date().toISOString(),
    };
    await db.sessions.put(completedSession);

    if (shouldUpdatePreset && currentPreset) {
      const updatedPreset = buildUpdatedPresetFromSession(
        completedSession,
        currentPreset,
        exerciseMap
      );
      await db.presets.put(updatedPreset);
    }

    await updateAppSetting(
      'workoutsSinceBackup',
      (settings.workoutsSinceBackup ?? 0) + 1
    );

    setRestTimer(null);
    setFinishModalOpen(false);
    onToast(
      shouldUpdatePreset && currentPreset
        ? 'Workout saved & preset updated'
        : 'Workout saved to History'
    );
    onFinished();
  };

  const swapBlock = swapBlockId
    ? session.blocks.find((b) => b.id === swapBlockId)
    : null;
  const swapCurrentExercise = swapBlock
    ? exerciseMap.get(swapBlock.exerciseId) ?? null
    : null;

  const plateBlock = plateCalcTarget
    ? session.blocks.find((b) => b.id === plateCalcTarget.blockId)
    : null;
  const plateEx = plateBlock ? exerciseMap.get(plateBlock.exerciseId) : null;
  const plateInitialBase =
    plateBlock?.baseWeightLb ?? plateEx?.defaultBaseWeightLb ?? 45;
  const plateInitialSetWeight = plateBlock
    ? session.sets.find((s) => s.sessionExerciseId === plateBlock.id)?.weight ?? 0
    : 0;

  return (
    <section id="active-workout-runner" className="space-y-4">
      {/* Hidden native iOS 17.4+/18+ Taptic switch input */}
      <label
        id="cadence-ios-taptic-label"
        className="fixed top-0 left-0 w-px h-px opacity-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <input
          type="checkbox"
          tabIndex={-1}
          {...({ switch: '' } as Record<string, string>)}
        />
      </label>

      {/* Sticky Runner Header */}
      <header className="sticky top-0 z-20 -mx-4 px-4 py-3 pt-safe bg-obsidian-950/95 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              id="minimize-runner-btn"
              type="button"
              onClick={onMinimize}
              aria-label="Back to Today"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-tight text-white truncate">
                {session.title}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                {isQuickLog ? (
                  <input
                    id="quick-log-date-input"
                    type="date"
                    value={session.dateISO}
                    onChange={(e) =>
                      persistSession({ ...session, dateISO: e.target.value })
                    }
                    className="bg-obsidian-900 border border-white/10 rounded-lg px-2 py-0.5 text-[11px] font-mono text-cadence-300"
                  />
                ) : (
                  <>
                    <span className="capitalize">{session.location}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {elapsedMin}m
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isQuickLog && (
              <button
                type="button"
                aria-label="Toggle Keep Screen Awake"
                onClick={() => {
                  const next = !settings.keepScreenAwake;
                  updateAppSetting('keepScreenAwake', next);
                  onToast(next ? 'Screen wake lock ON' : 'Screen wake lock OFF');
                }}
                className={`min-h-[42px] min-w-[42px] rounded-xl border flex items-center justify-center ${
                  settings.keepScreenAwake
                    ? 'bg-cadence-500/20 border-cadence-500/40 text-cadence-300'
                    : 'bg-obsidian-900 border-white/10 text-slate-400'
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>
            )}
            <Button
              id="open-finish-workout-btn"
              variant="primary"
              size="sm"
              onClick={() => setFinishModalOpen(true)}
            >
              <Flag className="w-4 h-4" />
              <span>Finish</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Quick Machine Scanner & Setup Cheat Sheet Bar */}
      <div className="grid grid-cols-2 gap-2">
        <button
          id="runner-scan-machine-btn"
          type="button"
          onClick={() => onOpenScanner()}
          className="min-h-[42px] px-3 rounded-xl bg-obsidian-900 border border-cadence-500/35 text-cadence-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-cadence-500/10 transition-colors"
        >
          <Camera className="w-3.5 h-3.5 text-cadence-400 shrink-0" />
          <span className="whitespace-nowrap">Scan Machine</span>
        </button>
        <button
          id="runner-setup-basics-btn"
          type="button"
          onClick={onOpenSetupBasics}
          className="min-h-[42px] px-3 rounded-xl bg-obsidian-900 border border-white/10 text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-obsidian-800 transition-colors"
        >
          <Compass className="w-3.5 h-3.5 text-cadence-400 shrink-0" />
          <span className="whitespace-nowrap">Setup Basics</span>
        </button>
      </div>

      {/* Exercise Blocks */}
      {sortedBlocks.length === 0 ? (
        <div className="surface-card rounded-3xl p-6 text-center space-y-3">
          <p className="text-base font-bold text-white">No exercises added yet</p>
          <p className="text-sm text-slate-400">
            Tap below to add gym machines, cables, benches, dumbbells, or cardio.
          </p>
          <Button
            variant="primary"
            onClick={() => {
              setAddModalFilter(session.location === 'gym' ? 'gym' : 'all');
              setAddModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            <span>Add Exercise</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedBlocks.map((block, index) => {
            const exercise = exerciseMap.get(block.exerciseId);
            if (!exercise) return null;
            const blockSets = session.sets.filter(
              (s) => s.sessionExerciseId === block.id
            );
            const swappedFrom = block.swappedFromExerciseId
              ? exerciseMap.get(block.swappedFromExerciseId)
              : undefined;
            const progression = getDoubleProgressionSuggestion({
              exerciseId: exercise.id,
              targetRepRange: block.targetRepRange,
              completedSessions,
              discreteWeights: activeProfile?.discreteDumbbellWeightsLb,
              presetId: session.presetId,
            });
            const blockMachineProfiles = machineProfiles.filter(
              (mp) => mp.exerciseId === exercise.id
            );

            return (
              <ExerciseBlockCard
                key={block.id}
                block={block}
                exercise={exercise}
                swappedFromExercise={swappedFrom}
                sets={blockSets}
                activeProfile={activeProfile}
                machineProfiles={blockMachineProfiles}
                userBodyweightLb={
                  session.userBodyweightSnapshotLb ?? settings.userBodyweightLb
                }
                progressionSuggestion={progression}
                supersetBadge={supersetBadgeMap.get(block.id)}
                canLinkSuperset={index < sortedBlocks.length - 1}
                onToggleLinkSuperset={() => handleToggleSupersetWithNext(index)}
                onUpdateSet={handleUpdateSet}
                onAddSet={handleAddSet}
                onDeleteSet={handleDeleteSet}
                onUpdateBlock={handleUpdateBlock}
                onToggleUnit={handleToggleUnit}
                onOpenSwap={(bId) => setSwapBlockId(bId)}
                onOpenPlateCalc={(bId, sId) =>
                  setPlateCalcTarget({ blockId: bId, setId: sId })
                }
                onRemoveBlock={handleRemoveBlock}
                onManualWeightCommit={(val) => {
                  if (activeProfile?.location === 'home') {
                    appendHomeDumbbellWeight(activeProfile.id, val);
                  }
                }}
                onToast={onToast}
              />
            );
          })}
        </div>
      )}

      {/* Bottom Runner Actions */}
      <div className="pt-2 space-y-2.5">
        <Button
          id="runner-add-exercise-btn"
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => {
            setAddModalFilter(session.location === 'gym' ? 'gym' : 'all');
            setAddModalOpen(true);
          }}
        >
          <Plus className="w-5 h-5" />
          <span>Add Exercise</span>
        </Button>

        <Button
          id="runner-discard-workout-btn"
          variant="ghost"
          size="sm"
          fullWidth
          onClick={handleDiscardSession}
          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
        >
          <Trash2 className="w-4 h-4" />
          <span>Discard Session</span>
        </Button>
      </div>

      {/* Modals & Sticky Rest Timer */}
      <SwapExerciseModal
        open={Boolean(swapBlockId)}
        currentExercise={swapCurrentExercise}
        exercises={exercises}
        onClose={() => setSwapBlockId(null)}
        onSelectReplacement={handleSelectReplacement}
      />

      <AddExerciseModal
        open={addModalOpen}
        initialFilter={addModalFilter}
        exercises={exercises}
        onClose={() => setAddModalOpen(false)}
        onSelectExercise={handleSelectAddExercise}
        onOpenScanner={() => {
          setAddModalOpen(false);
          onOpenScanner();
        }}
      />

      <PlateCalculatorModal
        open={Boolean(plateCalcTarget)}
        onClose={() => setPlateCalcTarget(null)}
        initialBaseWeight={plateInitialBase}
        initialTargetTotal={plateInitialBase + plateInitialSetWeight}
        availableBarWeights={activeProfile?.availableBarTareWeightsLb}
        availablePlates={activeProfile?.availablePlatesLb}
        unit={settings.defaultUnit}
        onApply={handleApplyPlateCalc}
      />

      <FinishWorkoutModal
        open={finishModalOpen}
        session={session}
        preset={currentPreset}
        allSessions={allSessions}
        exerciseMap={exerciseMap}
        preferredUnit={settings.defaultUnit}
        userBodyweightLb={
          session.userBodyweightSnapshotLb ?? settings.userBodyweightLb
        }
        onClose={() => setFinishModalOpen(false)}
        onConfirmFinish={handleConfirmFinish}
        onCopySuccess={(msg) => onToast(msg)}
      />

      <RestTimerBar
        timer={restTimer}
        soundEnabled={settings.restTimerSound}
        vibrationEnabled={settings.restTimerVibration}
        onAdjustSeconds={(delta) => {
          setRestTimer((prev) => {
            if (!prev) return null;
            const nextEnd = Math.max(Date.now(), prev.endTimeMs + delta * 1000);
            const nextTotal = Math.max(15, prev.totalSec + delta);
            return { ...prev, endTimeMs: nextEnd, totalSec: nextTotal };
          });
        }}
        onDismiss={() => setRestTimer(null)}
      />
    </section>
  );
}
