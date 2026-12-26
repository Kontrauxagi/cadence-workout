import { useEffect, useState } from 'react';
import { db } from '../../db/database';
import type {
  EquipmentCategory,
  Exercise,
  LoadTrackingMode,
} from '../../types/workout';
import { generateId } from '../../utils/calculations';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface ExerciseFormModalProps {
  open: boolean;
  editingExercise: Exercise | null;
  onClose: () => void;
  onSaved: (exercise: Exercise, isNew: boolean) => void;
}

export function ExerciseFormModal({
  open,
  editingExercise,
  onClose,
  onSaved,
}: ExerciseFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('machine');
  const [loadMode, setLoadMode] = useState<LoadTrackingMode>('bilateral_single');
  const [muscles, setMuscles] = useState('');
  const [restSec, setRestSec] = useState(75);
  const [setupHint, setSetupHint] = useState('');
  const [cuesText, setCuesText] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingExercise) {
      setName(editingExercise.name);
      setCategory(editingExercise.category);
      setLoadMode(editingExercise.loadMode);
      setMuscles(editingExercise.muscleGroups.join(', '));
      setRestSec(editingExercise.defaultRestSec);
      setSetupHint(editingExercise.setupHint ?? '');
      setCuesText(editingExercise.formCues.join('\n'));
    } else {
      setName('');
      setCategory('machine');
      setLoadMode('bilateral_single');
      setMuscles('');
      setRestSec(75);
      setSetupHint('');
      setCuesText('');
    }
  }, [open, editingExercise]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const isCardio = category === 'cardio';
    const next: Exercise = {
      id: editingExercise?.id ?? generateId('ex'),
      name: trimmed,
      category,
      muscleGroups: muscles
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean),
      loadMode: isCardio ? 'bilateral_single' : loadMode,
      defaultRestSec: isCardio ? 0 : Math.max(0, restSec),
      setupHint: setupHint.trim() || undefined,
      formCues: cuesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      isCardio,
      isArchived: editingExercise?.isArchived ?? false,
    };

    await db.exercises.put(next);
    onSaved(next, !editingExercise);
    onClose();
  };

  return (
    <Modal
      id="exercise-form-modal"
      open={open}
      onClose={onClose}
      title={editingExercise ? 'Edit Exercise' : 'New Exercise'}
      subtitle="Saved offline to your Gear Library."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor="ex-form-name"
            className="block text-xs font-semibold text-slate-300 mb-1"
          >
            Exercise Name *
          </label>
          <input
            id="ex-form-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Incline Chest Press Machine"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="ex-form-category"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Equipment Category
            </label>
            <select
              id="ex-form-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
            >
              <option value="machine">Machine</option>
              <option value="cable">Cable</option>
              <option value="bench">Bench</option>
              <option value="smith">Smith</option>
              <option value="dumbbell">Dumbbell</option>
              <option value="barbell">Barbell</option>
              <option value="bodyweight">Bodyweight</option>
              <option value="cardio">Cardio</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ex-form-loadmode"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Load Tracking Mode
            </label>
            <select
              id="ex-form-loadmode"
              disabled={category === 'cardio'}
              value={loadMode}
              onChange={(e) => setLoadMode(e.target.value as LoadTrackingMode)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60 disabled:opacity-50"
            >
              <option value="bilateral_single">Single / Machine (×1)</option>
              <option value="bilateral_pair">Pair of Dumbbells (×2)</option>
              <option value="unilateral">Unilateral (Left / Right)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="ex-form-muscles"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Muscle Groups
            </label>
            <input
              id="ex-form-muscles"
              type="text"
              value={muscles}
              onChange={(e) => setMuscles(e.target.value)}
              placeholder="Quads, Glutes"
              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
            />
          </div>

          <div>
            <label
              htmlFor="ex-form-rest"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Default Rest (sec)
            </label>
            <input
              id="ex-form-rest"
              type="number"
              inputMode="numeric"
              min={0}
              max={600}
              disabled={category === 'cardio'}
              value={restSec}
              onChange={(e) => setRestSec(Number(e.target.value) || 0)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-amberfit-500/60 disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="ex-form-setup"
            className="block text-xs font-semibold text-slate-300 mb-1"
          >
            Setup Hint
          </label>
          <input
            id="ex-form-setup"
            type="text"
            value={setupHint}
            onChange={(e) => setSetupHint(e.target.value)}
            placeholder="e.g., Seat 4, Pin 6 / One hand braced on bed"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
          />
        </div>

        <div>
          <label
            htmlFor="ex-form-cues"
            className="block text-xs font-semibold text-slate-300 mb-1"
          >
            Form Cues (one per line)
          </label>
          <textarea
            id="ex-form-cues"
            rows={4}
            value={cuesText}
            onChange={(e) => setCuesText(e.target.value)}
            placeholder="Keep elbows tucked&#10;Pause 1s at peak contraction&#10;Slow 3s lowering phase"
            className="w-full p-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            id="save-exercise-btn"
            type="submit"
            variant="primary"
            className="flex-1"
          >
            {editingExercise ? 'Save Changes' : 'Create Exercise'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
