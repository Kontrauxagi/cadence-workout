import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  Exercise,
  MachineAdjustment,
  ScannedMachineProfile,
} from '../../types/workout';
import { generateId } from '../../utils/calculations';
import { createThumbnailDataUrl } from '../../utils/imageProcessor';
import {
  matchBestCatalogExercise,
  type VisionScanResult,
} from '../../services/visionScanner';
import { Button } from '../../components/ui/Button';

interface ScanResultReviewProps {
  imageDataUrl: string;
  initialResult: VisionScanResult;
  initialNickname?: string;
  exercises: Exercise[];
  pendingScanId?: string;
  defaultExerciseId?: string;
  onSaved: (profile: ScannedMachineProfile, exercise: Exercise) => void;
  onBack: () => void;
  onToast: (msg: string, tone?: 'success' | 'error') => void;
}

export function ScanResultReview({
  imageDataUrl,
  initialResult,
  initialNickname = '',
  exercises,
  pendingScanId,
  defaultExerciseId,
  onSaved,
  onBack,
  onToast,
}: ScanResultReviewProps) {
  const bestMatch = useMemo(
    () =>
      defaultExerciseId
        ? exercises.find((e) => e.id === defaultExerciseId)
        : matchBestCatalogExercise(initialResult, exercises),
    [defaultExerciseId, exercises, initialResult]
  );

  const [detectedName, setDetectedName] = useState(initialResult.detectedName);
  const [nickname, setNickname] = useState(initialNickname);
  const [adjustments, setAdjustments] = useState<MachineAdjustment[]>(
    initialResult.adjustments.map((a) => ({ ...a }))
  );
  const [createNew, setCreateNew] = useState(!bestMatch);
  const [selectedExerciseId, setSelectedExerciseId] = useState(
    bestMatch?.id ?? exercises[0]?.id ?? ''
  );
  const [newExerciseName, setNewExerciseName] = useState(
    initialResult.detectedName
  );
  const [saving, setSaving] = useState(false);

  const sortedExercises = useMemo(
    () =>
      exercises
        .filter((e) => !e.isArchived)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [exercises]
  );

  const updateAdjustment = (
    idx: number,
    patch: Partial<MachineAdjustment>
  ) => {
    setAdjustments((prev) =>
      prev.map((a, i) => (i === idx ? { ...a, ...patch } : a))
    );
  };

  const addAdjustmentRow = () => {
    setAdjustments((prev) => [
      ...prev,
      { label: '', guidance: '', mySetting: '' },
    ]);
  };

  const removeAdjustmentRow = (idx: number) => {
    setAdjustments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let linkedExercise: Exercise | undefined;
      if (createNew) {
        const customName = newExerciseName.trim() || detectedName.trim() || 'Scanned Machine';
        linkedExercise = {
          id: generateId('ex'),
          name: customName,
          aliases: [detectedName.trim()].filter(Boolean),
          category: initialResult.suggestedCategory,
          mechanism:
            initialResult.suggestedCategory === 'cable'
              ? 'cable_stack'
              : initialResult.suggestedCategory === 'smith'
              ? 'plate_loaded_sled'
              : initialResult.suggestedCategory === 'cardio'
              ? 'cardio_console'
              : initialResult.suggestedCategory === 'dumbbell' ||
                initialResult.suggestedCategory === 'barbell' ||
                initialResult.suggestedCategory === 'bench'
              ? 'free_weight'
              : 'pin_selectorized',
          muscleGroups:
            initialResult.suggestedMuscles.length > 0
              ? initialResult.suggestedMuscles
              : ['Full Body'],
          primaryMuscles: [],
          secondaryMuscles: [],
          loadMode: initialResult.suggestedLoadMode,
          defaultLoadMode: initialResult.suggestedLoadMode,
          defaultRestSec: initialResult.suggestedCategory === 'cardio' ? 0 : 90,
          warmupRestSec: 45,
          isCardio: initialResult.suggestedCategory === 'cardio',
          formCues: initialResult.formCues,
          setupHint: adjustments
            .map((a) => `${a.label}${a.mySetting ? `: ${a.mySetting}` : ''}`)
            .filter(Boolean)
            .join(' • '),
          pinnedSetupNote: nickname.trim() || undefined,
        };
        await db.exercises.put(linkedExercise);
      } else {
        linkedExercise = exercises.find((e) => e.id === selectedExerciseId);
      }

      if (!linkedExercise) {
        onToast('Please pick or create an exercise to link', 'error');
        setSaving(false);
        return;
      }

      const thumbnailDataUrl = await createThumbnailDataUrl(imageDataUrl, 320, 0.65);
      const now = new Date().toISOString();
      const profile: ScannedMachineProfile = {
        id: generateId('mp'),
        exerciseId: linkedExercise.id,
        nickname: nickname.trim() || undefined,
        detectedName: detectedName.trim() || linkedExercise.name,
        confidence: initialResult.confidence,
        adjustments: adjustments
          .filter((a) => a.label.trim().length > 0)
          .map((a) => ({
            label: a.label.trim(),
            guidance: a.guidance.trim(),
            mySetting: a.mySetting?.trim() || undefined,
          })),
        formCues: initialResult.formCues.slice(0, 3),
        commonMistakes: initialResult.commonMistakes.slice(0, 2),
        thumbnailDataUrl,
        createdAt: now,
        updatedAt: now,
      };

      await db.machineProfiles.put(profile);
      if (pendingScanId) {
        await db.pendingScans.delete(pendingScanId);
      }

      onToast(`Saved "${profile.nickname || profile.detectedName}" to My Gym`);
      onSaved(profile, linkedExercise);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Failed to save machine profile',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const confidenceStyle =
    initialResult.confidence === 'high'
      ? 'bg-emeraldset-500/20 text-emeraldset-400 border-emeraldset-500/40'
      : initialResult.confidence === 'medium'
      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
      : 'bg-red-500/20 text-red-300 border-red-500/40';

  return (
    <div id="scan-result-review" className="space-y-4">
      {/* Safety Reminder Banner (Always shown!) */}
      <div
        id="scan-safety-banner"
        className="p-3 rounded-2xl bg-emeraldset-500/10 border border-emeraldset-500/35 flex items-start gap-2.5"
      >
        <ShieldCheck className="w-4 h-4 text-emeraldset-400 shrink-0 mt-0.5" />
        <p className="text-xs text-emeraldset-200 leading-relaxed">
          <strong className="text-white">Safety Reminder:</strong> Always test a
          new machine with no weight or the lightest pin on Rep 1.
        </p>
      </div>

      {/* Preview + Confidence */}
      <div className="flex items-start gap-3">
        <img
          src={imageDataUrl}
          alt={detectedName}
          className="w-20 h-20 rounded-2xl object-cover border border-white/10 shrink-0"
        />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              id="scan-confidence-badge"
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${confidenceStyle}`}
            >
              {initialResult.confidence} confidence
            </span>
            <span className="text-[11px] uppercase text-slate-400 font-semibold">
              {initialResult.suggestedCategory}
            </span>
          </div>
          <input
            id="scan-detected-name-input"
            type="text"
            aria-label="Machine Name"
            value={detectedName}
            onChange={(e) => setDetectedName(e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm font-bold text-white focus:outline-none focus:border-cadence-500/60"
          />
        </div>
      </div>

      {/* Optional Machine Nickname */}
      <div>
        <label
          htmlFor="scan-nickname-input"
          className="block text-xs font-semibold text-slate-300 mb-1"
        >
          Machine Nickname (optional)
        </label>
        <input
          id="scan-nickname-input"
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="e.g., Hip Thrust near turf"
          className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
        />
      </div>

      {/* Knob-by-Knob Breakdown */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cadence-400">
            Knob-by-Knob Breakdown &amp; My Settings
          </h3>
          <button
            type="button"
            onClick={addAdjustmentRow}
            className="text-xs font-semibold text-cadence-400 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Knob
          </button>
        </div>

        <div className="space-y-2">
          {adjustments.map((adj, idx) => (
            <div
              key={idx}
              className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={adj.label}
                  onChange={(e) =>
                    updateAdjustment(idx, { label: e.target.value })
                  }
                  placeholder="Knob / Pad name"
                  className="flex-1 min-h-[38px] px-2.5 rounded-lg bg-obsidian-900 border border-white/10 text-xs font-bold text-white"
                />
                <input
                  type="text"
                  data-adjustment-setting-input={adj.label}
                  aria-label={`${adj.label} my setting`}
                  value={adj.mySetting ?? ''}
                  onChange={(e) =>
                    updateAdjustment(idx, { mySetting: e.target.value })
                  }
                  placeholder="My # (e.g. 4)"
                  className="w-28 min-h-[38px] px-2.5 rounded-lg bg-obsidian-900 border border-cadence-500/40 text-xs font-mono text-cadence-300 placeholder:text-slate-500"
                />
                <button
                  type="button"
                  aria-label={`Remove ${adj.label}`}
                  onClick={() => removeAdjustmentRow(idx)}
                  className="min-h-[36px] min-w-[34px] rounded-lg text-slate-500 hover:text-red-400 flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {adj.guidance || 'Enter how to align this knob or pad.'}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Form Cues */}
      {initialResult.formCues.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-white/10 space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-cadence-400" />
            Quick Form Cues
          </h3>
          <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4 leading-relaxed">
            {initialResult.formCues.map((cue, idx) => (
              <li key={idx}>{cue}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Common Mistakes */}
      {initialResult.commonMistakes.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Common Mistakes to Avoid
          </h3>
          <ul className="space-y-1 text-xs text-amber-100/90 list-disc pl-4 leading-relaxed">
            {initialResult.commonMistakes.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Exercise Catalog Link / Create New */}
      <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Link to Exercise
          </p>
          <button
            type="button"
            onClick={() => setCreateNew((v) => !v)}
            className="text-xs font-semibold text-cadence-400 hover:underline"
          >
            {createNew ? 'Link Existing Instead' : '+ Create New Exercise'}
          </button>
        </div>

        {createNew ? (
          <input
            type="text"
            value={newExerciseName}
            onChange={(e) => setNewExerciseName(e.target.value)}
            placeholder="New exercise name"
            className="w-full min-h-[42px] px-3 rounded-xl bg-obsidian-900 border border-white/10 text-sm text-white"
          />
        ) : (
          <select
            id="scan-exercise-link-select"
            value={selectedExerciseId}
            onChange={(e) => setSelectedExerciseId(e.target.value)}
            className="w-full min-h-[42px] px-3 rounded-xl bg-obsidian-900 border border-white/10 text-sm text-white"
          >
            {sortedExercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.category})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <Button type="button" variant="secondary" onClick={onBack} className="flex-1">
          Back
        </Button>
        <Button
          id="save-to-my-gym-btn"
          type="button"
          variant="primary"
          disabled={saving}
          onClick={handleSave}
          className="flex-[1.5]"
        >
          {saving ? 'Saving...' : 'Save to My Gym'}
        </Button>
      </div>
    </div>
  );
}
