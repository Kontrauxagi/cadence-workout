import { useMemo, useState } from 'react';
import { Camera, Plus, Search } from 'lucide-react';
import { db } from '../../db/database';
import { filterExercisesByQuery } from '../../db/seed';
import type {
  EquipmentCategory,
  Exercise,
  LoadTrackingMode,
} from '../../types/workout';
import { generateId } from '../../utils/calculations';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

type PickerFilter =
  | 'all'
  | 'gym'
  | 'machine'
  | 'cable'
  | 'bench'
  | 'smith'
  | 'dumbbell'
  | 'cardio';

const FILTER_PILLS: { id: PickerFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'gym', label: 'Gym Gear' },
  { id: 'machine', label: 'Machines' },
  { id: 'cable', label: 'Cables' },
  { id: 'bench', label: 'Bench' },
  { id: 'smith', label: 'Smith' },
  { id: 'dumbbell', label: 'Dumbbells' },
  { id: 'cardio', label: 'Cardio' },
];

const GYM_CATEGORIES: EquipmentCategory[] = [
  'machine',
  'cable',
  'bench',
  'smith',
  'cardio',
  'barbell',
];

interface AddExerciseModalProps {
  open: boolean;
  initialFilter?: PickerFilter;
  exercises: Exercise[];
  onClose: () => void;
  onSelectExercise: (exercise: Exercise) => void;
  onOpenScanner?: () => void;
}

export function AddExerciseModal({
  open,
  initialFilter = 'all',
  exercises,
  onClose,
  onSelectExercise,
  onOpenScanner,
}: AddExerciseModalProps) {
  const [filter, setFilter] = useState<PickerFilter>(initialFilter);
  const [query, setQuery] = useState('');
  const [creatingNew, setCreatingNew] = useState(false);

  // Inline create exercise state
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<EquipmentCategory>('machine');
  const [newLoadMode, setNewLoadMode] =
    useState<LoadTrackingMode>('bilateral_single');
  const [newMuscles, setNewMuscles] = useState('');
  const [newRestSec, setNewRestSec] = useState(90);
  const [newSetupHint, setNewSetupHint] = useState('');
  const [newCuesText, setNewCuesText] = useState('');

  const filteredExercises = useMemo(() => {
    const byCategory = exercises.filter((ex) => {
      if (ex.isArchived) return false;
      if (filter === 'gym' && !GYM_CATEGORIES.includes(ex.category)) {
        return false;
      }
      if (filter !== 'all' && filter !== 'gym' && ex.category !== filter) {
        return false;
      }
      return true;
    });
    return filterExercisesByQuery(byCategory, query).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [exercises, filter, query]);

  const handleClose = () => {
    setQuery('');
    setCreatingNew(false);
    onClose();
  };

  const handleCreateInline = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) return;

    const exercise: Exercise = {
      id: generateId('ex'),
      name: trimmedName,
      category: newCategory,
      muscleGroups: newMuscles
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean),
      loadMode: newCategory === 'cardio' ? 'bilateral_single' : newLoadMode,
      defaultRestSec: newCategory === 'cardio' ? 0 : Math.max(0, newRestSec),
      setupHint: newSetupHint.trim() || undefined,
      formCues: newCuesText
        .split('\n')
        .map((c) => c.trim())
        .filter(Boolean),
      isCardio: newCategory === 'cardio',
    };

    await db.exercises.put(exercise);
    setNewName('');
    setNewMuscles('');
    setNewSetupHint('');
    setNewCuesText('');
    setCreatingNew(false);
    onSelectExercise(exercise);
  };

  return (
    <Modal
      id="add-exercise-modal"
      open={open}
      onClose={handleClose}
      title={creatingNew ? 'Create New Exercise' : 'Add Exercise'}
      subtitle={
        creatingNew
          ? 'Saved to your Gear Library and immediately added to this workout.'
          : 'Tap any exercise to add it with carry-over defaults, or create a new one inline.'
      }
    >
      {creatingNew ? (
        <form onSubmit={handleCreateInline} className="space-y-3.5">
          <div>
            <label
              htmlFor="inline-ex-name"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Exercise Name *
            </label>
            <input
              id="inline-ex-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Pec Deck Fly Machine"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-cadence-500/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="inline-ex-category"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Category
              </label>
              <select
                id="inline-ex-category"
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as EquipmentCategory)
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-cadence-500/60"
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
                htmlFor="inline-ex-loadmode"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Load Mode
              </label>
              <select
                id="inline-ex-loadmode"
                disabled={newCategory === 'cardio'}
                value={newLoadMode}
                onChange={(e) =>
                  setNewLoadMode(e.target.value as LoadTrackingMode)
                }
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-cadence-500/60 disabled:opacity-50"
              >
                <option value="bilateral_single">Single / Machine</option>
                <option value="bilateral_pair">Dumbbell Pair (×2)</option>
                <option value="unilateral">Unilateral (L / R)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="inline-ex-muscles"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Muscle Groups
              </label>
              <input
                id="inline-ex-muscles"
                type="text"
                value={newMuscles}
                onChange={(e) => setNewMuscles(e.target.value)}
                placeholder="Chest, Triceps"
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-cadence-500/60"
              />
            </div>

            <div>
              <label
                htmlFor="inline-ex-rest"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Default Rest (sec)
              </label>
              <input
                id="inline-ex-rest"
                type="number"
                inputMode="numeric"
                min={0}
                max={600}
                value={newRestSec}
                onChange={(e) => setNewRestSec(Number(e.target.value) || 0)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-cadence-500/60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="inline-ex-setup"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Setup / Machine Hint
            </label>
            <input
              id="inline-ex-setup"
              type="text"
              value={newSetupHint}
              onChange={(e) => setNewSetupHint(e.target.value)}
              placeholder="e.g., Seat 4, Pin 6"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-cadence-500/60"
            />
          </div>

          <div>
            <label
              htmlFor="inline-ex-cues"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Form Cues (one per line)
            </label>
            <textarea
              id="inline-ex-cues"
              rows={3}
              value={newCuesText}
              onChange={(e) => setNewCuesText(e.target.value)}
              placeholder="Control the eccentric&#10;Pause 1s at peak contraction"
              className="w-full p-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-cadence-500/60"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreatingNew(false)}
              className="flex-1"
            >
              Back to List
            </Button>
            <Button type="submit" variant="primary" className="flex-1">
              Save &amp; Add
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="add-exercise-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search machine, cable, dumbbell, or cardio..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {FILTER_PILLS.map((pill) => {
              const active = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  className={`min-h-[38px] px-3 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-cadence-500 text-obsidian-950'
                      : 'bg-obsidian-900 text-slate-300 border border-white/10 hover:bg-obsidian-800'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {onOpenScanner && (
            <button
              id="add-modal-scan-machine-btn"
              type="button"
              onClick={onOpenScanner}
              className="w-full min-h-[48px] px-3.5 rounded-2xl bg-cadence-500/15 border border-cadence-500/45 text-cadence-300 font-bold text-sm flex items-center justify-center gap-2 hover:bg-cadence-500/20 transition-colors"
            >
              <Camera className="w-4 h-4 text-cadence-400" />
              <span>Scan Machine with Camera</span>
            </button>
          )}

          <button
            id="inline-create-exercise-btn"
            type="button"
            onClick={() => {
              setNewName(query.trim());
              setCreatingNew(true);
            }}
            className="w-full min-h-[48px] px-3.5 rounded-2xl bg-cadence-500/10 border border-cadence-500/35 text-cadence-400 font-semibold text-sm flex items-center justify-center gap-2 hover:bg-cadence-500/15 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>
              Create New Exercise{query.trim() ? `: "${query.trim()}"` : ''}
            </span>
          </button>

          <div className="space-y-2">
            {filteredExercises.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">
                No exercises match your filter. Tap Create New Exercise above.
              </p>
            ) : (
              filteredExercises.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  data-add-exercise-id={ex.id}
                  onClick={() => {
                    setQuery('');
                    onSelectExercise(ex);
                  }}
                  className="w-full min-h-[54px] p-3.5 rounded-2xl bg-obsidian-900 border border-white/10 hover:bg-obsidian-800 text-left flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {ex.name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      <span className="capitalize">{ex.category}</span>
                      {ex.muscleGroups.length > 0 &&
                        ` • ${ex.muscleGroups.join(', ')}`}
                      {ex.loadMode === 'unilateral' && ' • L/R'}
                      {ex.loadMode === 'bilateral_pair' && ' • Pair'}
                    </p>
                  </div>
                  <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-cadence-400 shrink-0">
                    <Plus className="w-4 h-4" />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
