import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  Exercise,
  PresetExerciseItem,
  WeightUnit,
  WorkoutPreset,
} from '../../types/workout';
import { generateId } from '../../utils/calculations';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface PresetEditorModalProps {
  open: boolean;
  editingPreset: WorkoutPreset | null;
  exercises: Exercise[];
  defaultUnit: WeightUnit;
  onClose: () => void;
  onSaved: (preset: WorkoutPreset, isNew: boolean) => void;
}

export function PresetEditorModal({
  open,
  editingPreset,
  exercises,
  defaultUnit,
  onClose,
  onSaved,
}: PresetEditorModalProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [location, setLocation] = useState<'home' | 'gym' | 'any'>('gym');
  const [items, setItems] = useState<PresetExerciseItem[]>([]);
  const [pickerExerciseId, setPickerExerciseId] = useState('');

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const sortedExercises = useMemo(
    () =>
      exercises
        .filter((e) => !e.isArchived)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [exercises]
  );

  useEffect(() => {
    if (!open) return;
    if (editingPreset) {
      setName(editingPreset.name);
      setCode(editingPreset.code);
      setSubtitle(editingPreset.subtitle ?? '');
      setLocation(editingPreset.location);
      setItems(editingPreset.items.map((it) => ({ ...it })));
    } else {
      setName('');
      setCode('G1');
      setSubtitle('');
      setLocation('gym');
      setItems([]);
    }
    setPickerExerciseId(sortedExercises[0]?.id ?? '');
  }, [open, editingPreset, sortedExercises]);

  const moveItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    setItems(copy);
  };

  const updateItem = (id: string, patch: Partial<PresetExerciseItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleAddItem = () => {
    const ex = exerciseMap.get(pickerExerciseId);
    if (!ex) return;
    const nextItem: PresetExerciseItem = {
      id: generateId('pitem'),
      exerciseId: ex.id,
      targetSets: ex.isCardio ? 1 : 3,
      targetRepRange: ex.isCardio ? '15 min' : '10-12',
      defaultWeight: undefined,
      unit: defaultUnit,
      restSec: ex.defaultRestSec,
    };
    setItems((prev) => [...prev, nextItem]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const next: WorkoutPreset = {
      id: editingPreset?.id ?? generateId('preset'),
      code: code.trim().toUpperCase().slice(0, 4) || 'C',
      name: trimmedName,
      subtitle: subtitle.trim() || undefined,
      location,
      items,
      updatedAt: new Date().toISOString(),
    };

    await db.presets.put(next);
    onSaved(next, !editingPreset);
    onClose();
  };

  return (
    <Modal
      id="preset-editor-modal"
      open={open}
      onClose={onClose}
      title={editingPreset ? `Edit ${editingPreset.name}` : 'New Workout Preset'}
      subtitle="Customize exercises, order, target sets/reps, default weights, and rest timers."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-[1fr_80px] gap-2.5">
          <div>
            <label
              htmlFor="preset-name-input"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Preset Name *
            </label>
            <input
              id="preset-name-input"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Gym Lower — Hack & Pendulum"
              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
            />
          </div>
          <div>
            <label
              htmlFor="preset-code-input"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Badge
            </label>
            <input
              id="preset-code-input"
              type="text"
              maxLength={4}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="A"
              className="w-full min-h-[44px] px-2.5 text-center font-mono font-bold uppercase rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="preset-location-select"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Location
            </label>
            <select
              id="preset-location-select"
              value={location}
              onChange={(e) =>
                setLocation(e.target.value as 'home' | 'gym' | 'any')
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
            >
              <option value="home">Home</option>
              <option value="gym">Commercial Gym</option>
              <option value="any">Any</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="preset-subtitle-input"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Subtitle
            </label>
            <input
              id="preset-subtitle-input"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Optional short note"
              className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
            />
          </div>
        </div>

        {/* Preset Exercise Rows */}
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Exercises ({items.length})
          </p>

          {items.length === 0 ? (
            <p className="text-xs text-slate-400 p-4 rounded-2xl bg-obsidian-950 border border-dashed border-white/10 text-center">
              No exercises yet. Pick one below and tap Add.
            </p>
          ) : (
            items.map((item, idx) => {
              const ex = exerciseMap.get(item.exerciseId);
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white truncate">
                      {idx + 1}. {ex?.name ?? item.exerciseId}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveItem(idx, -1)}
                        aria-label="Move exercise up"
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-obsidian-900 border border-white/10 flex items-center justify-center text-slate-300 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => moveItem(idx, 1)}
                        aria-label="Move exercise down"
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-obsidian-900 border border-white/10 flex items-center justify-center text-slate-300 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label="Remove exercise from preset"
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-obsidian-900 border border-white/10 flex items-center justify-center text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                        Sets
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={20}
                        value={item.targetSets}
                        onChange={(e) =>
                          updateItem(item.id, {
                            targetSets: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-full min-h-[40px] px-2 rounded-lg bg-obsidian-900 border border-white/10 text-xs font-mono text-white text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                        Rep Range
                      </label>
                      <input
                        type="text"
                        value={item.targetRepRange}
                        onChange={(e) =>
                          updateItem(item.id, { targetRepRange: e.target.value })
                        }
                        className="w-full min-h-[40px] px-2 rounded-lg bg-obsidian-900 border border-white/10 text-xs font-mono text-white text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                        Weight ({item.unit})
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        value={item.defaultWeight ?? ''}
                        onChange={(e) =>
                          updateItem(item.id, {
                            defaultWeight:
                              e.target.value === ''
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                        placeholder="—"
                        className="w-full min-h-[40px] px-2 rounded-lg bg-obsidian-900 border border-white/10 text-xs font-mono text-white text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">
                        Rest (s)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={600}
                        value={item.restSec}
                        onChange={(e) =>
                          updateItem(item.id, {
                            restSec: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[40px] px-2 rounded-lg bg-obsidian-900 border border-white/10 text-xs font-mono text-white text-center"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Add Exercise Row */}
        <div className="flex items-center gap-2">
          <select
            aria-label="Choose exercise to add to preset"
            value={pickerExerciseId}
            onChange={(e) => setPickerExerciseId(e.target.value)}
            className="flex-1 min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white focus:outline-none focus:border-amberfit-500/60"
          >
            {sortedExercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.category})
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleAddItem}
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </Button>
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
            id="save-preset-btn"
            type="submit"
            variant="primary"
            className="flex-1"
          >
            {editingPreset ? 'Save Preset' : 'Create Preset'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
