import { useMemo, useState } from 'react';
import { Award, Check, Copy, Flag, GitCompare } from 'lucide-react';
import type {
  Exercise,
  WeightUnit,
  WorkoutPreset,
  WorkoutSession,
} from '../../types/workout';
import {
  calculateSessionStats,
  detectSessionPRs,
} from '../../utils/calculations';
import { computePresetDiff } from '../../utils/analytics';
import { formatSessionMarkdown } from '../../utils/exporters';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface FinishWorkoutModalProps {
  open: boolean;
  session: WorkoutSession;
  preset?: WorkoutPreset;
  allSessions: WorkoutSession[];
  exerciseMap: Map<string, Exercise>;
  preferredUnit: WeightUnit;
  userBodyweightLb: number;
  onClose: () => void;
  onConfirmFinish: (notes: string, updatePreset: boolean) => Promise<void>;
  onCopySuccess: (msg: string) => void;
}

export function FinishWorkoutModal({
  open,
  session,
  preset,
  allSessions,
  exerciseMap,
  preferredUnit,
  userBodyweightLb,
  onClose,
  onConfirmFinish,
  onCopySuccess,
}: FinishWorkoutModalProps) {
  const [notes, setNotes] = useState(session.sessionNotes ?? '');
  const [updatePreset, setUpdatePreset] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);

  const previewSession = useMemo<WorkoutSession>(
    () => ({ ...session, sessionNotes: notes }),
    [session, notes]
  );

  const stats = useMemo(
    () =>
      calculateSessionStats(
        previewSession,
        exerciseMap,
        preferredUnit,
        userBodyweightLb
      ),
    [previewSession, exerciseMap, preferredUnit, userBodyweightLb]
  );

  const prs = useMemo(
    () =>
      detectSessionPRs(previewSession, allSessions, exerciseMap, userBodyweightLb),
    [previewSession, allSessions, exerciseMap, userBodyweightLb]
  );

  const presetDiff = useMemo(
    () => computePresetDiff(previewSession, preset, exerciseMap),
    [previewSession, preset, exerciseMap]
  );

  const markdownPreview = useMemo(
    () => formatSessionMarkdown(previewSession, exerciseMap, preferredUnit),
    [previewSession, exerciseMap, preferredUnit]
  );

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdownPreview);
      setCopied(true);
      onCopySuccess('Markdown log copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopySuccess('Unable to access clipboard; copy from preview below');
    }
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      await onConfirmFinish(notes, updatePreset);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      id="finish-workout-modal"
      open={open}
      onClose={onClose}
      title="Finish Workout"
      subtitle={`${session.title} • ${session.dateISO}`}
      footer={
        <div className="flex flex-col gap-2">
          <Button
            id="confirm-finish-workout-btn"
            variant="primary"
            size="lg"
            fullWidth
            disabled={saving}
            onClick={handleFinish}
          >
            <Flag className="w-4 h-4" />
            <span>
              {saving
                ? 'Saving...'
                : updatePreset
                ? 'Save Workout & Update Preset'
                : 'Complete & Save Workout'}
            </span>
          </Button>
          <Button
            id="finish-copy-markdown-btn"
            variant="secondary"
            fullWidth
            onClick={handleCopyMarkdown}
          >
            {copied ? (
              <Check className="w-4 h-4 text-emeraldset-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copied ? 'Copied Markdown Log' : 'Copy Markdown Log'}</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Sets
            </p>
            <p
              id="finish-stat-sets"
              className="font-mono text-xl font-bold text-white tabular-nums mt-0.5"
            >
              {stats.completedWorkingSets}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Reps
            </p>
            <p
              id="finish-stat-reps"
              className="font-mono text-xl font-bold text-white tabular-nums mt-0.5"
            >
              {stats.totalReps}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Volume
            </p>
            <p
              id="finish-stat-volume"
              className="font-mono text-lg font-bold text-cadence-400 tabular-nums mt-0.5"
            >
              {stats.totalVolume.toLocaleString()} {stats.volumeUnit}
            </p>
          </div>
        </div>

        {/* End-of-Workout Preset Diff Prompt */}
        {preset && presetDiff.hasChanges && (
          <div
            id="preset-diff-card"
            className="p-3.5 rounded-2xl bg-obsidian-950 border border-cadence-500/35 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cadence-400">
              <GitCompare className="w-4 h-4" />
              <span>Changes vs. Saved {preset.name}</span>
            </div>
            <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
              {presetDiff.changes.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                id="preset-diff-today-only"
                type="button"
                onClick={() => setUpdatePreset(false)}
                className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                  !updatePreset
                    ? 'bg-cadence-500 text-obsidian-950 border-cadence-500'
                    : 'bg-obsidian-900 text-slate-300 border-white/10'
                }`}
              >
                Today Only
              </button>
              <button
                id="preset-diff-update-saved"
                type="button"
                onClick={() => setUpdatePreset(true)}
                className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                  updatePreset
                    ? 'bg-cadence-500 text-obsidian-950 border-cadence-500'
                    : 'bg-obsidian-900 text-slate-300 border-white/10'
                }`}
              >
                Update Preset
              </button>
            </div>
          </div>
        )}

        {prs.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-cadence-500/10 border border-cadence-500/35 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cadence-400">
              <Award className="w-4 h-4" />
              <span>New Personal Records</span>
            </div>
            <ul className="space-y-1 text-xs text-slate-200">
              {prs.map((pr) => (
                <li
                  key={`${pr.exerciseId}-${pr.type}`}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="font-semibold truncate">{pr.exerciseName}</span>
                  <span className="font-mono font-bold text-cadence-400 shrink-0">
                    {pr.valueLabel}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <label
            htmlFor="finish-session-notes"
            className="block text-xs font-semibold text-slate-300 mb-1"
          >
            Session Notes (optional)
          </label>
          <textarea
            id="finish-session-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Energy, pump, elbow/shoulder feel, next-session target..."
            className="w-full p-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
          />
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Markdown Preview
          </p>
          <pre
            id="finish-markdown-preview"
            className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap leading-relaxed"
          >
            {markdownPreview}
          </pre>
        </div>
      </div>
    </Modal>
  );
}
