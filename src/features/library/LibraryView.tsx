import { useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import type { EquipmentCategory, Exercise } from '../../types/workout';
import { Button } from '../../components/ui/Button';
import { ExerciseFormModal } from './ExerciseFormModal';

type CategoryFilter = 'all' | EquipmentCategory;

const CATEGORY_PILLS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'machine', label: 'Machines' },
  { id: 'cable', label: 'Cables' },
  { id: 'bench', label: 'Bench' },
  { id: 'smith', label: 'Smith' },
  { id: 'dumbbell', label: 'Dumbbells' },
  { id: 'cardio', label: 'Cardio' },
  { id: 'barbell', label: 'Barbell' },
  { id: 'bodyweight', label: 'Bodyweight' },
];

const LOAD_MODE_LABELS: Record<Exercise['loadMode'], string> = {
  bilateral_single: 'Single',
  bilateral_pair: 'Pair ×2',
  unilateral: 'L / R',
};

interface LibraryViewProps {
  exercises: Exercise[];
  onToast: (message: string) => void;
}

export function LibraryView({ exercises, onToast }: LibraryViewProps) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises
      .filter((ex) => {
        if (ex.isArchived) return false;
        if (category !== 'all' && ex.category !== category) return false;
        if (!q) return true;
        return (
          ex.name.toLowerCase().includes(q) ||
          ex.category.toLowerCase().includes(q) ||
          ex.muscleGroups.some((m) => m.toLowerCase().includes(q)) ||
          (ex.setupHint?.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [exercises, category, query]);

  return (
    <section id="gear-library-view" className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amberfit-400">
            Exercise &amp; Gear Catalog
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Gear Library
          </h1>
        </div>
        <Button
          id="new-exercise-btn"
          variant="primary"
          size="sm"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          <span>New Exercise</span>
        </Button>
      </header>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="library-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exercises, machines, or muscles..."
          className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-obsidian-900 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amberfit-500/60"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {CATEGORY_PILLS.map((pill) => {
          const active = category === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setCategory(pill.id)}
              className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-amberfit-500 text-obsidian-950'
                  : 'bg-obsidian-900 text-slate-300 border border-white/10 hover:bg-obsidian-800'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-400 px-1">
        Showing {filtered.length} of {exercises.filter((e) => !e.isArchived).length}{' '}
        exercises
      </p>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="surface-card rounded-2xl p-6 text-center text-sm text-slate-400">
            No exercises match your search. Tap <strong className="text-white">New Exercise</strong> to add custom gym gear.
          </div>
        ) : (
          filtered.map((ex) => (
            <article
              key={ex.id}
              data-library-exercise-id={ex.id}
              className="surface-card rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-white leading-snug">
                    {ex.name}
                  </h2>
                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                    <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] font-semibold capitalize text-slate-300">
                      {ex.category}
                    </span>
                    {!ex.isCardio && (
                      <span className="px-2 py-0.5 rounded-md bg-amberfit-500/15 text-[11px] font-bold text-amberfit-400">
                        {LOAD_MODE_LABELS[ex.loadMode]}
                      </span>
                    )}
                    {!ex.isCardio && (
                      <span className="text-[11px] font-mono text-slate-400">
                        Rest {ex.defaultRestSec}s
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditing(ex);
                    setModalOpen(true);
                  }}
                  aria-label={`Edit ${ex.name}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-obsidian-900 border border-white/10 text-slate-300 hover:text-white hover:bg-obsidian-800 flex items-center justify-center shrink-0"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              {ex.muscleGroups.length > 0 && (
                <p className="text-xs text-slate-400">
                  {ex.muscleGroups.join(' • ')}
                </p>
              )}

              {ex.setupHint && (
                <p className="text-xs text-slate-300 bg-obsidian-950/70 border border-white/5 rounded-xl px-3 py-2">
                  <span className="font-semibold text-slate-200">Setup:</span>{' '}
                  {ex.setupHint}
                </p>
              )}

              {ex.formCues.length > 0 && (
                <ul className="space-y-1 text-xs text-slate-400 list-disc pl-4 leading-relaxed">
                  {ex.formCues.map((cue, idx) => (
                    <li key={idx}>{cue}</li>
                  ))}
                </ul>
              )}
            </article>
          ))
        )}
      </div>

      <ExerciseFormModal
        open={modalOpen}
        editingExercise={editing}
        onClose={() => setModalOpen(false)}
        onSaved={(ex, isNew) =>
          onToast(isNew ? `Added ${ex.name}` : `Updated ${ex.name}`)
        }
      />
    </section>
  );
}
