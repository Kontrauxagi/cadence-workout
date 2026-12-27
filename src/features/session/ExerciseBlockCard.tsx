import { useState } from 'react';
import {
  ArrowRightLeft,
  Calculator,
  ChevronDown,
  ChevronUp,
  Flame,
  Info,
  Link2,
  Plus,
  Trash2,
  TrendingUp,
  Video,
  AlertTriangle,
} from 'lucide-react';
import { db } from '../../db/database';
import {
  CABLE_ATTACHMENT_LABELS,
  JOINT_LABELS,
  SET_TAG_META,
  type CableAttachment,
  type EquipmentProfile,
  type Exercise,
  type JointFlagLevel,
  type JointLocation,
  type PulleyRatio,
  type ScannedMachineProfile,
  type SessionExerciseBlock,
  type SetLog,
  type SetTypeTag,
  type WeightUnit,
} from '../../types/workout';
import {
  calculateSetVolume,
  calculateUnilateralBalance,
  generateId,
  getSetTag,
  isNonWorkingSetTag,
  resolveSetLoadMode,
} from '../../utils/calculations';
import type { ProgressionSuggestion } from '../../utils/analytics';
import { generateWarmupSets } from '../../utils/plateMath';
import { NumberStepper } from '../../components/ui/NumberStepper';
import { CardioBlock } from './CardioBlock';
import { MachineSettingsBadges } from './MachineSettingsBadges';

const SET_TAG_OPTIONS: SetTypeTag[] = [
  'working',
  'warmup',
  'drop',
  'myo_mini',
  'failure',
  'partial',
  'test',
];

const TEMPO_PRESETS = ['3-1-1-0', '3-0-1-0', '2-1-2-0', '4-1-1-0'];

interface ExerciseBlockCardProps {
  block: SessionExerciseBlock;
  exercise: Exercise;
  swappedFromExercise?: Exercise;
  sets: SetLog[];
  activeProfile?: EquipmentProfile;
  machineProfiles?: ScannedMachineProfile[];
  userBodyweightLb: number;
  progressionSuggestion?: ProgressionSuggestion | null;
  supersetBadge?: string; // e.g., 'A1' or 'A2'
  canLinkSuperset?: boolean;
  onToggleLinkSuperset?: () => void;
  onUpdateSet: (setId: string, patch: Partial<SetLog>, triggerRest?: boolean) => void;
  onAddSet: (newSets: SetLog[], prepend?: boolean) => void;
  onDeleteSet: (setId: string) => void;
  onUpdateBlock: (blockId: string, patch: Partial<SessionExerciseBlock>) => void;
  onToggleUnit: (blockId: string, nextUnit: WeightUnit) => void;
  onOpenSwap: (blockId: string) => void;
  onOpenPlateCalc: (blockId: string, setId: string) => void;
  onRemoveBlock: (blockId: string) => void;
  onManualWeightCommit?: (val: number) => void;
  onToast?: (msg: string) => void;
}

export function ExerciseBlockCard({
  block,
  exercise,
  swappedFromExercise,
  sets,
  activeProfile,
  machineProfiles = [],
  userBodyweightLb,
  progressionSuggestion,
  supersetBadge,
  canLinkSuperset,
  onToggleLinkSuperset,
  onUpdateSet,
  onAddSet,
  onDeleteSet,
  onUpdateBlock,
  onToggleUnit,
  onOpenSwap,
  onOpenPlateCalc,
  onRemoveBlock,
  onManualWeightCommit,
  onToast,
}: ExerciseBlockCardProps) {
  const [cuesOpen, setCuesOpen] = useState(false);
  const [tagMenuSetId, setTagMenuSetId] = useState<string | null>(null);
  const [telemetrySetId, setTelemetrySetId] = useState<string | null>(null);
  const [pinnedDraft, setPinnedDraft] = useState(
    exercise.pinnedSetupNote ?? exercise.setupHint ?? ''
  );
  const [progressionDismissed, setProgressionDismissed] = useState(false);

  const activeMachineProfile =
    machineProfiles.find((p) => p.id === block.machineProfileId) ??
    machineProfiles[0];
  const showMachineSettings =
    machineProfiles.length > 0 ||
    exercise.category === 'machine' ||
    exercise.category === 'cable' ||
    exercise.category === 'smith' ||
    exercise.category === 'bench';

  const isCardio = Boolean(exercise.isCardio || exercise.mechanism === 'cardio_console');
  const isCable = exercise.mechanism === 'cable_stack';
  const isPlatesOrBar =
    (exercise.defaultLoadMode ?? exercise.loadMode) === 'plates_plus_base';
  const isPinOrCable =
    exercise.mechanism === 'pin_selectorized' ||
    exercise.mechanism === 'mts_dual_stack' ||
    exercise.mechanism === 'cable_stack';
  const isDumbbell = exercise.category === 'dumbbell' && exercise.mechanism === 'free_weight';

  const blockUnit: WeightUnit = sets[0]?.unit ?? 'lb';
  const defaultLoadMode = exercise.defaultLoadMode ?? exercise.loadMode;

  const workingSetsOnly = sets.filter((s) => !isNonWorkingSetTag(getSetTag(s)));
  const completedCount = workingSetsOnly.filter((s) => s.completed).length;
  const totalCount = workingSetsOnly.filter(
    (s) => !['drop', 'myo_mini'].includes(getSetTag(s))
  ).length;

  const discreteSnap =
    isDumbbell && blockUnit === 'lb' && activeProfile?.location === 'home'
      ? activeProfile.discreteDumbbellWeightsLb
      : undefined;

  const unilateralBalance =
    defaultLoadMode === 'unilateral'
      ? calculateUnilateralBalance(sets, 'unilateral', userBodyweightLb)
      : null;

  const blockVolume = isCardio
    ? 0
    : sets.reduce((sum, s) => {
        if (!s.completed) return sum;
        return (
          sum +
          calculateSetVolume(
            s,
            resolveSetLoadMode(s, exercise),
            false,
            userBodyweightLb
          )
        );
      }, 0);

  const handleSavePinnedNote = async (value: string) => {
    setPinnedDraft(value);
    await db.exercises.update(exercise.id, { pinnedSetupNote: value });
  };

  const handleGenerateWarmup = () => {
    const firstWorking = sets.find(
      (s) => !isNonWorkingSetTag(getSetTag(s)) && (s.weight ?? 0) > 0
    );
    const refWeight = firstWorking?.weight ?? 45;
    const warmups = generateWarmupSets({
      blockId: block.id,
      exerciseId: exercise.id,
      workingWeight: refWeight,
      baseWeight: block.baseWeightLb ?? exercise.defaultBaseWeightLb,
      loadMode: defaultLoadMode,
      unit: blockUnit,
    });
    if (warmups.length > 0) {
      onAddSet(warmups, true);
      onToast?.(`Added ${warmups.length} warm-up ramp sets (W)`);
    }
  };

  const handleAddSetClick = () => {
    if (isCardio) {
      const last = sets[sets.length - 1];
      onAddSet([
        {
          id: generateId('set'),
          sessionExerciseId: block.id,
          exerciseId: exercise.id,
          setNumber: sets.length + 1,
          setTag: 'working',
          side: 'both',
          unit: blockUnit,
          durationSec: last?.durationSec ?? 600,
          speed: last?.speed,
          speedMphOrKph: last?.speedMphOrKph,
          inclinePct: last?.inclinePct,
          distance: last?.distance,
          distanceMeters: last?.distanceMeters,
          machineSetting: block.machineSettingNote,
          completed: false,
        },
      ]);
      return;
    }

    if (defaultLoadMode === 'unilateral') {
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
          setTag: 'working',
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
          setTag: 'working',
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
    const nextNum =
      sets.filter((s) => !isNonWorkingSetTag(getSetTag(s)) && !['drop', 'myo_mini'].includes(getSetTag(s))).length + 1;
    onAddSet([
      {
        id: generateId('set'),
        sessionExerciseId: block.id,
        exerciseId: exercise.id,
        setNumber: nextNum,
        setTag: 'working',
        side: 'both',
        weight: last?.weight,
        baseWeightSnapshot: last?.baseWeightSnapshot ?? block.baseWeightLb,
        microAddOnWeight: last?.microAddOnWeight,
        unit: blockUnit,
        reps: last?.reps ?? 10,
        machineSetting: block.machineSettingNote,
        completed: false,
      },
    ]);
  };

  const handleAddSubSet = (parent: SetLog, tag: 'drop' | 'myo_mini') => {
    const sub: SetLog = {
      id: generateId('set'),
      sessionExerciseId: block.id,
      exerciseId: exercise.id,
      setNumber: parent.setNumber,
      parentSetId: parent.id,
      setTag: tag,
      side: parent.side,
      loadModeOverride: parent.loadModeOverride,
      weight:
        tag === 'drop' && parent.weight
          ? Math.max(0, Math.round(parent.weight * 0.8))
          : parent.weight,
      baseWeightSnapshot: parent.baseWeightSnapshot,
      unit: parent.unit,
      reps: tag === 'myo_mini' ? 5 : 10,
      completed: false,
    };
    onAddSet([sub]);
    setTagMenuSetId(null);
  };

  return (
    <article
      data-exercise-block-id={block.id}
      data-exercise-id={exercise.id}
      className={`surface-card rounded-3xl p-4 space-y-3.5 ${
        supersetBadge ? 'border-l-4 border-l-cadence-500' : ''
      }`}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {supersetBadge && (
              <span className="px-2 py-0.5 rounded-md bg-cadence-500 text-obsidian-950 font-mono text-[10px] font-extrabold">
                {supersetBadge}
              </span>
            )}
            <h3 className="text-base font-bold text-white leading-snug">
              {exercise.name}
            </h3>
            {defaultLoadMode === 'bilateral_pair' && (
              <span className="px-1.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-bold uppercase text-slate-300">
                Pair ×2
              </span>
            )}
            {defaultLoadMode === 'unilateral' && (
              <span className="px-1.5 py-0.5 rounded-md bg-cadence-500/15 border border-cadence-500/30 text-[10px] font-bold uppercase text-cadence-400">
                L/R
              </span>
            )}
            {defaultLoadMode === 'assisted_bw' && (
              <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-[10px] font-bold uppercase text-sky-300">
                Assist (↓ pin = PR)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap mt-1 text-xs text-slate-400">
            <span className="capitalize">{exercise.category}</span>
            {block.pulleyRatio && isCable && (
              <>
                <span>•</span>
                <span className="font-mono text-cadence-400">{block.pulleyRatio}</span>
              </>
            )}
            {block.targetSets && block.targetRepRange && !isCardio && (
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
            <p className="text-[11px] font-semibold text-cadence-400 mt-1">
              Swapped from {swappedFromExercise.name}
            </p>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!isCardio && (
            <button
              type="button"
              onClick={() =>
                onToggleUnit(block.id, blockUnit === 'lb' ? 'kg' : 'lb')
              }
              aria-label={`Toggle weight unit for ${exercise.name}`}
              className="min-h-[42px] min-w-[40px] px-1.5 rounded-xl bg-obsidian-900 border border-white/10 text-xs font-mono font-bold uppercase text-cadence-400 hover:bg-obsidian-800"
            >
              {blockUnit}
            </button>
          )}
          <button
            type="button"
            data-action="swap-exercise"
            onClick={() => onOpenSwap(block.id)}
            aria-label={`Swap ${exercise.name}`}
            className="min-h-[42px] px-2.5 rounded-xl bg-obsidian-900 border border-white/10 text-xs font-semibold text-slate-200 hover:bg-obsidian-800 inline-flex items-center gap-1"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Swap</span>
          </button>
          <button
            type="button"
            onClick={() => onRemoveBlock(block.id)}
            aria-label={`Remove ${exercise.name}`}
            className="min-h-[42px] min-w-[38px] rounded-xl text-slate-500 hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Pinned "My Settings" Badges & Machine Nickname */}
      {showMachineSettings && !isCardio && (
        <MachineSettingsBadges
          exerciseId={exercise.id}
          exerciseName={exercise.name}
          profiles={machineProfiles}
          selectedProfileId={block.machineProfileId}
          onSelectProfile={(profileId) =>
            onUpdateBlock(block.id, { machineProfileId: profileId })
          }
          onToast={onToast}
        />
      )}

      {/* Double Progression Ready Banner */}
      {progressionSuggestion?.ready && !progressionDismissed && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-cadence-500/12 border border-cadence-500/35 text-xs text-cadence-300">
          <div className="flex items-center gap-2 min-w-0">
            <TrendingUp className="w-4 h-4 text-cadence-400 shrink-0" />
            <span className="truncate">{progressionSuggestion.reason}</span>
          </div>
          <button
            type="button"
            onClick={() => setProgressionDismissed(true)}
            className="text-[11px] font-bold text-slate-400 hover:text-white shrink-0"
          >
            OK
          </button>
        </div>
      )}

      {/* Action Pills Bar: Cues, Plate Calc, Warm-Up Ramp, Superset */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          data-action="toggle-cues"
          onClick={() => setCuesOpen((prev) => !prev)}
          aria-expanded={cuesOpen}
          className="min-h-[38px] px-3 rounded-full bg-obsidian-900 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1.5"
        >
          <Info className="w-3.5 h-3.5 text-cadence-400" />
          <span>Cues &amp; Setup</span>
          {cuesOpen ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>

        {!isCardio && isPlatesOrBar && (
          <button
            type="button"
            data-action="open-plate-calc"
            onClick={() => onOpenPlateCalc(block.id, sets[0]?.id ?? '')}
            className="min-h-[38px] px-3 rounded-full bg-obsidian-900 border border-white/10 text-xs font-semibold text-slate-300 hover:text-cadence-400 inline-flex items-center gap-1.5"
          >
            <Calculator className="w-3.5 h-3.5 text-cadence-400" />
            <span>Plates</span>
          </button>
        )}

        {!isCardio && (
          <button
            type="button"
            data-action="generate-warmups"
            onClick={handleGenerateWarmup}
            className="min-h-[38px] px-3 rounded-full bg-obsidian-900 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1"
          >
            <Flame className="w-3.5 h-3.5 text-cadence-400" />
            <span>+ Warm-up</span>
          </button>
        )}

        {(canLinkSuperset || supersetBadge) && onToggleLinkSuperset && (
          <button
            type="button"
            onClick={onToggleLinkSuperset}
            className={`min-h-[38px] px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1 ${
              supersetBadge
                ? 'bg-cadence-500/15 border-cadence-500/40 text-cadence-300'
                : 'bg-obsidian-900 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{supersetBadge ? 'Unlink SS' : 'Superset'}</span>
          </button>
        )}
      </div>

      {/* Collapsible Cues & Setup Drawer */}
      {cuesOpen && (
        <div className="p-3.5 rounded-2xl bg-obsidian-950/85 border border-white/10 space-y-3">
          {activeMachineProfile && (
            <div
              data-saved-machine-guide={activeMachineProfile.id}
              className="p-3 rounded-xl bg-obsidian-900 border border-cadence-500/30 space-y-2.5"
            >
              <div className="flex items-start gap-3">
                {activeMachineProfile.thumbnailDataUrl && (
                  <img
                    src={activeMachineProfile.thumbnailDataUrl}
                    alt={activeMachineProfile.nickname || activeMachineProfile.detectedName}
                    className="w-16 h-16 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-white">
                      {activeMachineProfile.nickname || activeMachineProfile.detectedName}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        activeMachineProfile.confidence === 'high'
                          ? 'bg-emeraldset-500/20 text-emeraldset-400'
                          : activeMachineProfile.confidence === 'medium'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-red-500/20 text-red-300'
                      }`}
                    >
                      {activeMachineProfile.confidence}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Saved offline guide • {activeMachineProfile.detectedName}
                  </p>
                </div>
              </div>

              {activeMachineProfile.adjustments.length > 0 && (
                <div className="space-y-1 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-cadence-400">
                    Knob-by-Knob Breakdown
                  </p>
                  {activeMachineProfile.adjustments.map((adj, i) => (
                    <p key={i} className="text-slate-300 leading-snug">
                      <strong className="text-white">{adj.label}</strong>
                      {adj.mySetting ? (
                        <span className="font-mono text-cadence-300">
                          {' '}({adj.mySetting})
                        </span>
                      ) : null}
                      : {adj.guidance}
                    </p>
                  ))}
                </div>
              )}

              {activeMachineProfile.formCues.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                  {activeMachineProfile.formCues.map((cue, i) => (
                    <li key={i}>{cue}</li>
                  ))}
                </ul>
              )}

              {activeMachineProfile.commonMistakes.length > 0 && (
                <div className="text-xs text-amber-200/90 space-y-0.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Avoid
                  </p>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {activeMachineProfile.commonMistakes.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-[10px] text-emeraldset-300 bg-emeraldset-500/10 border border-emeraldset-500/25 rounded-lg px-2.5 py-1.5">
                Safety: Always test a new machine with no weight or the lightest pin on Rep 1.
              </p>
            </div>
          )}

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

          {isCable && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Pulley Ratio
                </label>
                <select
                  value={block.pulleyRatio ?? exercise.defaultPulleyRatio ?? '1:1'}
                  onChange={(e) =>
                    onUpdateBlock(block.id, {
                      pulleyRatio: e.target.value as PulleyRatio,
                    })
                  }
                  className="w-full min-h-[42px] px-2.5 rounded-xl bg-obsidian-900 border border-white/10 text-xs font-mono text-white"
                >
                  <option value="1:1">1:1 Direct</option>
                  <option value="2:1">2:1 Functional</option>
                  <option value="4:1">4:1 Light Stack</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Attachment
                </label>
                <select
                  value={block.attachment ?? exercise.defaultAttachment ?? 'none'}
                  onChange={(e) =>
                    onUpdateBlock(block.id, {
                      attachment: e.target.value as CableAttachment,
                    })
                  }
                  className="w-full min-h-[42px] px-2.5 rounded-xl bg-obsidian-900 border border-white/10 text-xs text-white"
                >
                  {(Object.keys(CABLE_ATTACHMENT_LABELS) as CableAttachment[]).map(
                    (att) => (
                      <option key={att} value={att}>
                        {CABLE_ATTACHMENT_LABELS[att]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor={`pinned-note-${block.id}`}
              className="block text-[10px] font-bold uppercase tracking-wider text-cadence-400 mb-1"
            >
              Pinned Setup Note (saves to exercise across sessions)
            </label>
            <input
              id={`pinned-note-${block.id}`}
              type="text"
              value={pinnedDraft}
              onChange={(e) => handleSavePinnedNote(e.target.value)}
              placeholder="Seat #, Pin #, MAG grip, foot placement..."
              className="w-full min-h-[42px] px-3 rounded-xl bg-obsidian-900 border border-cadence-500/25 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
            />
          </div>

          <div>
            <label
              htmlFor={`machine-note-${block.id}`}
              className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1"
            >
              Machine / Setup Note (Today&apos;s Session)
            </label>
            <input
              id={`machine-note-${block.id}`}
              type="text"
              value={block.machineSettingNote ?? ''}
              onChange={(e) =>
                onUpdateBlock(block.id, { machineSettingNote: e.target.value })
              }
              placeholder="e.g., Pin 3, Counterweight 20lb..."
              className="w-full min-h-[42px] px-3 rounded-xl bg-obsidian-900 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
            />
          </div>
        </div>
      )}

      {/* Polymorphic Cardio Block OR Strength Set Table */}
      {isCardio ? (
        <CardioBlock
          exercise={exercise}
          sets={sets}
          onUpdateSet={onUpdateSet}
        />
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-[46px_1fr_1fr_48px] gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>Set</span>
            <span className="text-center">
              {defaultLoadMode === 'assisted_bw'
                ? `Assist (${blockUnit})`
                : defaultLoadMode === 'plates_plus_base'
                ? `Plates (${blockUnit})`
                : `Weight (${blockUnit})`}
            </span>
            <span className="text-center">Reps</span>
            <span className="text-center">Done</span>
          </div>

          {sets.map((set, idx) => {
            const tag = getSetTag(set);
            const tagMeta = SET_TAG_META[tag];
            const isIndented = tag === 'drop' || tag === 'myo_mini';
            const effectiveMode = resolveSetLoadMode(set, exercise);
            const nextSet = sets[idx + 1];
            const nextIsDrop = nextSet && getSetTag(nextSet) === 'drop';
            const setLabel =
              tag === 'warmup'
                ? 'W'
                : tag === 'drop'
                ? 'D'
                : tag === 'myo_mini'
                ? 'M'
                : set.side === 'both'
                ? String(set.setNumber)
                : `${set.setNumber}${set.side}`;

            const showModeToggle =
              defaultLoadMode === 'bilateral_single' ||
              defaultLoadMode === 'bilateral_pair';

            return (
              <div
                key={set.id}
                data-set-id={set.id}
                data-set-side={set.side}
                data-set-tag={tag}
                className={`space-y-1.5 ${isIndented ? 'pl-5' : ''}`}
              >
                <div
                  className={`grid grid-cols-[46px_1fr_1fr_48px] gap-1.5 items-center p-1.5 rounded-2xl border transition-colors ${
                    set.completed
                      ? 'bg-emeraldset-500/10 border-emeraldset-500/35'
                      : 'bg-obsidian-900/60 border-white/5'
                  }`}
                >
                  <button
                    type="button"
                    data-action="open-set-tag-menu"
                    aria-label={`Set ${setLabel} options`}
                    onClick={() =>
                      setTagMenuSetId((cur) => (cur === set.id ? null : set.id))
                    }
                    className={`min-h-[44px] rounded-xl font-mono text-xs font-bold flex flex-col items-center justify-center leading-tight border ${
                      tag === 'warmup'
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        : tag === 'drop' || tag === 'myo_mini'
                        ? 'bg-cadence-500/15 text-cadence-300 border-cadence-500/35'
                        : tag === 'test'
                        ? 'bg-orange-500/15 text-orange-300 border-orange-500/30'
                        : tag === 'failure' || tag === 'partial'
                        ? 'bg-red-500/15 text-red-300 border-red-500/30'
                        : set.side === 'L'
                        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                        : set.side === 'R'
                        ? 'bg-cadence-500/15 text-cadence-300 border-cadence-500/30'
                        : 'bg-obsidian-950 text-slate-300 border-white/10'
                    }`}
                  >
                    <span>{setLabel}</span>
                    {tagMeta.short &&
                      tag !== 'warmup' &&
                      tag !== 'drop' &&
                      tag !== 'myo_mini' && (
                        <span className="text-[9px] font-extrabold">
                          {tagMeta.short}
                        </span>
                      )}
                  </button>

                  <NumberStepper
                    ariaLabel={`${exercise.name} set ${setLabel} weight`}
                    value={set.weight}
                    snapValues={discreteSnap}
                    step={blockUnit === 'kg' ? 1 : 2.5}
                    min={0}
                    max={2000}
                    inputMode="decimal"
                    compact
                    onChange={(next) => onUpdateSet(set.id, { weight: next })}
                    onManualCommit={isDumbbell ? onManualWeightCommit : undefined}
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
                        nextCompleted && !nextIsDrop
                      );
                    }}
                    className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-all active:scale-95 ${
                      set.completed
                        ? 'bg-emeraldset-500 text-obsidian-950 shadow-sm shadow-emeraldset-500/30'
                        : 'bg-obsidian-950 border border-white/15 text-slate-400 hover:text-white hover:border-white/30'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </button>
                </div>

                {/* Compact Per-Set Meta Strip (1x/2x Override, Micro-weight, Filmed, RIR, JointFlag) */}
                <div className="flex items-center gap-1.5 flex-wrap px-2">
                  {showModeToggle && (
                    <button
                      type="button"
                      data-action="toggle-load-override"
                      onClick={() => {
                        const nextMode =
                          effectiveMode === 'bilateral_pair'
                            ? 'bilateral_single'
                            : 'bilateral_pair';
                        onUpdateSet(set.id, { loadModeOverride: nextMode });
                      }}
                      className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border transition-colors ${
                        set.loadModeOverride
                          ? 'bg-cadence-500/20 text-cadence-300 border-cadence-500/40'
                          : 'bg-obsidian-950 text-slate-400 border-white/10'
                      }`}
                    >
                      {effectiveMode === 'bilateral_pair' ? '2× Pair' : '1× Single'}
                    </button>
                  )}

                  {isPinOrCable && (
                    <button
                      type="button"
                      onClick={() => {
                        const cur = set.microAddOnWeight ?? 0;
                        const cycle = [0, 2.5, 5, 7.5];
                        const next =
                          cycle[(cycle.indexOf(cur) + 1) % cycle.length];
                        onUpdateSet(set.id, {
                          microAddOnWeight: next === 0 ? undefined : next,
                        });
                      }}
                      className="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold bg-obsidian-950 border border-white/10 text-slate-400"
                    >
                      +{set.microAddOnWeight ?? 0} micro
                    </button>
                  )}

                  {set.rir !== undefined && (
                    <span className="px-2 py-0.5 rounded-md bg-white/5 font-mono text-[10px] font-semibold text-slate-300">
                      RIR {set.rir}
                    </span>
                  )}
                  {set.tempo && (
                    <span className="px-2 py-0.5 rounded-md bg-white/5 font-mono text-[10px] font-semibold text-slate-300">
                      {set.tempo}
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label="Toggle filmed form check"
                    onClick={() =>
                      onUpdateSet(set.id, { isFilmed: !set.isFilmed })
                    }
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 border ${
                      set.isFilmed
                        ? 'bg-cadence-500/20 text-cadence-300 border-cadence-500/40'
                        : 'bg-obsidian-950 text-slate-500 border-white/10 hover:text-slate-300'
                    }`}
                  >
                    <Video className="w-3 h-3" />
                    {set.isFilmed ? 'Filmed' : ''}
                  </button>

                  {set.jointFlag && set.jointFlag.level !== 'none' && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" />
                      {JOINT_LABELS[set.jointFlag.joint]}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setTelemetrySetId((cur) => (cur === set.id ? null : set.id))
                    }
                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-300 ml-auto"
                  >
                    {telemetrySetId === set.id ? 'Hide RIR/Joint' : '+ RIR/Tempo'}
                  </button>
                </div>

                {/* Set Type Tag Picker Popover */}
                {tagMenuSetId === set.id && (
                  <div className="p-2.5 rounded-2xl bg-obsidian-950 border border-white/15 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {SET_TAG_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          data-select-set-tag={opt}
                          onClick={() => {
                            onUpdateSet(set.id, {
                              setTag: opt,
                              isWarmup: opt === 'warmup',
                            });
                            setTagMenuSetId(null);
                          }}
                          className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border ${
                            tag === opt
                              ? 'bg-cadence-500 text-obsidian-950 border-cadence-500'
                              : 'bg-obsidian-900 text-slate-300 border-white/10'
                          }`}
                        >
                          {SET_TAG_META[opt].short
                            ? `${SET_TAG_META[opt].short} • ${SET_TAG_META[opt].label}`
                            : SET_TAG_META[opt].label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5 pt-1 border-t border-white/5">
                      <button
                        type="button"
                        onClick={() => handleAddSubSet(set, 'drop')}
                        className="min-h-[34px] px-2.5 rounded-lg bg-obsidian-900 border border-white/10 text-[11px] font-semibold text-cadence-300"
                      >
                        + Drop Sub-Set
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddSubSet(set, 'myo_mini')}
                        className="min-h-[34px] px-2.5 rounded-lg bg-obsidian-900 border border-white/10 text-[11px] font-semibold text-cadence-300"
                      >
                        + Myo Mini-Set
                      </button>
                      {sets.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSet(set.id);
                            setTagMenuSetId(null);
                          }}
                          className="ml-auto min-h-[34px] px-2.5 rounded-lg bg-red-500/15 text-[11px] font-semibold text-red-300"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Expanded Telemetry Row (RIR, Tempo, Joint Flag) */}
                {telemetrySetId === set.id && (
                  <div className="p-2.5 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                        RIR:
                      </span>
                      {[0, 1, 2, 3, 4, 5].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() =>
                            onUpdateSet(set.id, {
                              rir: set.rir === r ? undefined : r,
                            })
                          }
                          className={`min-h-[32px] min-w-[32px] rounded-lg font-mono text-xs font-bold border ${
                            set.rir === r
                              ? 'bg-cadence-500 text-obsidian-950 border-cadence-500'
                              : 'bg-obsidian-900 text-slate-300 border-white/10'
                          }`}
                        >
                          {r === 5 ? '5+' : r}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                        Tempo:
                      </span>
                      {TEMPO_PRESETS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            onUpdateSet(set.id, {
                              tempo: set.tempo === t ? undefined : t,
                            })
                          }
                          className={`min-h-[32px] px-2 rounded-lg font-mono text-[11px] font-semibold border ${
                            set.tempo === t
                              ? 'bg-cadence-500/20 text-cadence-300 border-cadence-500/40'
                              : 'bg-obsidian-900 text-slate-300 border-white/10'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        aria-label="Joint location"
                        value={set.jointFlag?.joint ?? ''}
                        onChange={(e) => {
                          const joint = e.target.value as JointLocation | '';
                          if (!joint) {
                            onUpdateSet(set.id, { jointFlag: undefined });
                          } else {
                            onUpdateSet(set.id, {
                              jointFlag: {
                                joint,
                                level: set.jointFlag?.level === 'none' || !set.jointFlag
                                  ? 'mild_awareness'
                                  : set.jointFlag.level,
                              },
                            });
                          }
                        }}
                        className="min-h-[36px] px-2 rounded-lg bg-obsidian-900 border border-white/10 text-xs text-white"
                      >
                        <option value="">No Joint Flag</option>
                        {(Object.keys(JOINT_LABELS) as JointLocation[]).map((j) => (
                          <option key={j} value={j}>
                            {JOINT_LABELS[j]}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Joint flag severity"
                        disabled={!set.jointFlag}
                        value={set.jointFlag?.level ?? 'none'}
                        onChange={(e) => {
                          if (!set.jointFlag) return;
                          onUpdateSet(set.id, {
                            jointFlag: {
                              joint: set.jointFlag.joint,
                              level: e.target.value as JointFlagLevel,
                            },
                          });
                        }}
                        className="min-h-[36px] px-2 rounded-lg bg-obsidian-900 border border-white/10 text-xs text-white disabled:opacity-40"
                      >
                        <option value="mild_awareness">Mild Awareness</option>
                        <option value="adjusted_load_or_rom">Adjusted Load/ROM</option>
                      </select>
                    </div>
                  </div>
                )}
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
          {isCardio
            ? 'Add Cardio Interval'
            : defaultLoadMode === 'unilateral'
            ? 'Add L / R Set Pair'
            : 'Add Set'}
        </span>
      </button>
    </article>
  );
}
