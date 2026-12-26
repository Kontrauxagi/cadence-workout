import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  Flag,
  Plus,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import type {
  AppSettingsSnapshot,
  Exercise,
  SessionExerciseBlock,
  SetLog,
  WeightUnit,
  WorkoutSession,
} from '../../types/workout';
import {
  addExerciseToSession,
  swapExerciseInSession,
} from './sessionActions';
import { ExerciseBlockCard } from './ExerciseBlockCard';
import { SwapExerciseModal } from './SwapExerciseModal';
import { AddExerciseModal } from './AddExerciseModal';
import { FinishWorkoutModal } from './FinishWorkoutModal';
import { RestTimerBar, type ActiveRestTimer } from './RestTimerBar';
import { Button } from '../../components/ui/Button';

interface ActiveSessionViewProps {
  session: WorkoutSession;
  allSessions: WorkoutSession[];
  exercises: Exercise[];
  settings: AppSettingsSnapshot;
  autoOpenAddGymPicker?: boolean;
  onConsumeAutoOpenPicker?: () => void;
  onMinimize: () => void;
  onFinished: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function ActiveSessionView({
  session,
  allSessions,
  exercises,
  settings,
  autoOpenAddGymPicker = false,
  onConsumeAutoOpenPicker,
  onMinimize,
  onFinished,
  onToast,
}: ActiveSessionViewProps) {
  const [swapBlockId, setSwapBlockId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalFilter, setAddModalFilter] = useState<'all' | 'gym'>('all');
  const [finishModalOpen, setFinishModalOpen] = useState(false);
  const [restTimer, setRestTimer] = useState<ActiveRestTimer | null>(null);
  const [elapsedMin, setElapsedMin] = useState(0);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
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

    if (triggerRest) {
      const block = session.blocks.find(
        (b) => b.id === targetSet.sessionExerciseId
      );
      const ex = exerciseMap.get(targetSet.exerciseId);
      const restSec = block?.restSec ?? ex?.defaultRestSec ?? 75;
      if (restSec > 0) {
        setRestTimer({
          endTimeMs: Date.now() + restSec * 1000,
          totalSec: restSec,
          exerciseName: ex?.name ?? 'Rest',
        });
      }
    }
  };

  const handleAddSet = async (newSets: SetLog[]) => {
    await persistSession({
      ...session,
      sets: [...session.sets, ...newSets],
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

  const handleSelectReplacement = async (replacement: Exercise) => {
    if (!swapBlockId) return;
    await swapExerciseInSession(
      session,
      swapBlockId,
      replacement,
      settings.defaultUnit
    );
    setSwapBlockId(null);
    onToast(`Swapped to ${replacement.name}`);
  };

  const handleSelectAddExercise = async (exercise: Exercise) => {
    await addExerciseToSession(session, exercise, settings.defaultUnit);
    setAddModalOpen(false);
    onToast(`Added ${exercise.name}`);
  };

  const handleDiscardSession = async () => {
    await db.sessions.delete(session.id);
    setRestTimer(null);
    onToast('Active workout discarded');
    onFinished();
  };

  const handleConfirmFinish = async (notes: string) => {
    const completedSession: WorkoutSession = {
      ...session,
      sessionNotes: notes.trim() || undefined,
      status: 'completed',
      completedAt: new Date().toISOString(),
    };
    await db.sessions.put(completedSession);
    setRestTimer(null);
    setFinishModalOpen(false);
    onToast('Workout saved to History');
    onFinished();
  };

  const swapBlock = swapBlockId
    ? session.blocks.find((b) => b.id === swapBlockId)
    : null;
  const swapCurrentExercise = swapBlock
    ? exerciseMap.get(swapBlock.exerciseId) ?? null
    : null;

  return (
    <section id="active-workout-runner" className="space-y-4">
      {/* Sticky Runner Header */}
      <header className="sticky top-0 z-20 -mx-4 px-4 py-3 bg-obsidian-950/95 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              id="minimize-runner-btn"
              type="button"
              onClick={onMinimize}
              aria-label="Back to Today"
              className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-extrabold tracking-tight text-white truncate">
                {session.title}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="capitalize">{session.location}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="w-3 h-3" />
                  {elapsedMin}m
                </span>
              </div>
            </div>
          </div>

          <Button
            id="open-finish-workout-btn"
            variant="success"
            size="sm"
            onClick={() => setFinishModalOpen(true)}
          >
            <Flag className="w-4 h-4" />
            <span>Finish</span>
          </Button>
        </div>
      </header>

      {/* Exercise Blocks */}
      {sortedBlocks.length === 0 ? (
        <div className="surface-card rounded-3xl p-6 text-center space-y-3">
          <p className="text-base font-bold text-white">
            No exercises added yet
          </p>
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
          {sortedBlocks.map((block) => {
            const exercise = exerciseMap.get(block.exerciseId);
            if (!exercise) return null;
            const blockSets = session.sets.filter(
              (s) => s.sessionExerciseId === block.id
            );
            const swappedFrom = block.swappedFromExerciseId
              ? exerciseMap.get(block.swappedFromExerciseId)
              : undefined;

            return (
              <ExerciseBlockCard
                key={block.id}
                block={block}
                exercise={exercise}
                swappedFromExercise={swappedFrom}
                sets={blockSets}
                onUpdateSet={handleUpdateSet}
                onAddSet={handleAddSet}
                onDeleteSet={handleDeleteSet}
                onUpdateBlock={handleUpdateBlock}
                onToggleUnit={handleToggleUnit}
                onOpenSwap={(bId) => setSwapBlockId(bId)}
                onRemoveBlock={handleRemoveBlock}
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
      />

      <FinishWorkoutModal
        open={finishModalOpen}
        session={session}
        allSessions={allSessions}
        exerciseMap={exerciseMap}
        preferredUnit={settings.defaultUnit}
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
