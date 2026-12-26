import { useMemo, useState } from 'react';
import { Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  Exercise,
  WeightUnit,
  WorkoutPreset,
} from '../../types/workout';
import { Button } from '../../components/ui/Button';
import { PresetEditorModal } from './PresetEditorModal';

interface PresetsViewProps {
  presets: WorkoutPreset[];
  exercises: Exercise[];
  defaultUnit: WeightUnit;
  onStartPreset: (preset: WorkoutPreset) => Promise<void>;
  onToast: (message: string) => void;
}

export function PresetsView({
  presets,
  exercises,
  defaultUnit,
  onStartPreset,
  onToast,
}: PresetsViewProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<WorkoutPreset | null>(null);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const sortedPresets = useMemo(() => {
    return [...presets].sort((a, b) => {
      if (a.id === 'preset-day-a') return -1;
      if (b.id === 'preset-day-a') return 1;
      if (a.id === 'preset-day-b') return -1;
      if (b.id === 'preset-day-b') return 1;
      return a.name.localeCompare(b.name);
    });
  }, [presets]);

  const handleDeletePreset = async (preset: WorkoutPreset) => {
    await db.presets.delete(preset.id);
    onToast(`Deleted ${preset.name}`);
  };

  return (
    <section id="presets-manager-view" className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amberfit-400">
            Routines &amp; Templates
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Presets
          </h1>
        </div>
        <Button
          id="new-preset-btn"
          variant="primary"
          size="sm"
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Preset</span>
        </Button>
      </header>

      <div className="space-y-3.5">
        {sortedPresets.map((preset) => {
          const isBuiltIn =
            preset.id === 'preset-day-a' || preset.id === 'preset-day-b';
          return (
            <article
              key={preset.id}
              data-preset-id={preset.id}
              className="surface-card rounded-3xl p-4 space-y-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-amberfit-500/15 border border-amberfit-500/30 font-mono text-xs font-bold text-amberfit-400">
                      {preset.code}
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      {preset.location}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-white mt-1">
                    {preset.name}
                  </h2>
                  {preset.subtitle && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      {preset.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(preset);
                      setEditorOpen(true);
                    }}
                    aria-label={`Edit ${preset.name}`}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-obsidian-900 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {!isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => handleDeletePreset(preset)}
                      aria-label={`Delete ${preset.name}`}
                      className="min-h-[44px] min-w-[44px] rounded-xl bg-obsidian-900 border border-white/10 text-slate-400 hover:text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <ol className="space-y-1.5 border-t border-white/5 pt-3">
                {preset.items.map((item, idx) => {
                  const ex = exerciseMap.get(item.exerciseId);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-200 truncate">
                        <span className="text-slate-500 font-mono mr-1.5">
                          {idx + 1}.
                        </span>
                        {ex?.name ?? item.exerciseId}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400 shrink-0">
                        {item.targetSets}×{item.targetRepRange}
                        {item.defaultWeight !== undefined
                          ? ` • ${item.defaultWeight}${item.unit}`
                          : ''}
                      </span>
                    </li>
                  );
                })}
              </ol>

              <Button
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => onStartPreset(preset)}
              >
                <Play className="w-3.5 h-3.5 fill-current text-amberfit-400" />
                <span>Start {preset.name}</span>
              </Button>
            </article>
          );
        })}
      </div>

      <PresetEditorModal
        open={editorOpen}
        editingPreset={editing}
        exercises={exercises}
        defaultUnit={defaultUnit}
        onClose={() => setEditorOpen(false)}
        onSaved={(preset, isNew) =>
          onToast(isNew ? `Created ${preset.name}` : `Updated ${preset.name}`)
        }
      />
    </section>
  );
}
