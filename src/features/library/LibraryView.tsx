import { useMemo, useState } from 'react';
import { Camera, Compass, Pencil, Plus, Search, Bookmark } from 'lucide-react';
import { filterExercisesByQuery } from '../../db/seed';
import type {
  EquipmentCategory,
  Exercise,
  PendingMachineScan,
  ScannedMachineProfile,
} from '../../types/workout';
import { Button } from '../../components/ui/Button';
import { PendingScansBanner } from '../scanner/PendingScansBanner';
import { ExerciseFormModal } from './ExerciseFormModal';

type CategoryFilter = 'all' | 'my_gym' | EquipmentCategory;

const CATEGORY_PILLS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'my_gym', label: 'My Gym' },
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
  plates_plus_base: 'Plates + Base',
  assisted_bw: 'Assisted BW',
  weighted_bw: 'Weighted BW',
};

interface LibraryViewProps {
  exercises: Exercise[];
  machineProfiles: ScannedMachineProfile[];
  pendingScans: PendingMachineScan[];
  onOpenScanner: (defaultExerciseId?: string) => void;
  onOpenPendingScans: () => void;
  onOpenSetupBasics: () => void;
  onToast: (message: string) => void;
}

export function LibraryView({
  exercises,
  machineProfiles,
  pendingScans,
  onOpenScanner,
  onOpenPendingScans,
  onOpenSetupBasics,
  onToast,
}: LibraryViewProps) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);

  const profilesByExercise = useMemo(() => {
    const map = new Map<string, ScannedMachineProfile[]>();
    for (const mp of machineProfiles) {
      const list = map.get(mp.exerciseId) ?? [];
      list.push(mp);
      map.set(mp.exerciseId, list);
    }
    return map;
  }, [machineProfiles]);

  const myGymExerciseCount = useMemo(() => {
    return exercises.filter(
      (ex) => !ex.isArchived && (profilesByExercise.get(ex.id)?.length ?? 0) > 0
    ).length;
  }, [exercises, profilesByExercise]);

  const filtered = useMemo(() => {
    const byCat = exercises.filter((ex) => {
      if (ex.isArchived) return false;
      if (category === 'my_gym') {
        return (profilesByExercise.get(ex.id)?.length ?? 0) > 0;
      }
      if (category !== 'all' && ex.category !== category) return false;
      return true;
    });
    return filterExercisesByQuery(byCat, query).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [exercises, category, query, profilesByExercise]);

  return (
    <section id="gear-library-view" className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-cadence-400">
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

      <div className="grid grid-cols-2 gap-2.5">
        <button
          id="gear-scan-machine-btn"
          type="button"
          onClick={() => onOpenScanner()}
          className="min-h-[46px] px-3.5 rounded-2xl bg-cadence-500/12 border border-cadence-500/40 text-cadence-300 text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-cadence-500/18 transition-colors"
        >
          <Camera className="w-4 h-4 text-cadence-400 shrink-0" />
          <span className="whitespace-nowrap">Scan Machine</span>
        </button>
        <button
          id="open-setup-basics-btn"
          type="button"
          onClick={onOpenSetupBasics}
          className="min-h-[46px] px-3.5 rounded-2xl bg-obsidian-900 border border-white/10 text-slate-200 text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-obsidian-800 transition-colors"
        >
          <Compass className="w-4 h-4 text-cadence-400 shrink-0" />
          <span className="whitespace-nowrap">Setup Basics</span>
        </button>
      </div>

      <PendingScansBanner
        pendingScans={pendingScans}
        onOpenQueue={onOpenPendingScans}
      />

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="library-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search exercises, machines, or muscles..."
          className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl bg-obsidian-900 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {CATEGORY_PILLS.map((pill) => {
          const active = category === pill.id;
          const label =
            pill.id === 'my_gym' ? `My Gym (${myGymExerciseCount})` : pill.label;
          return (
            <button
              key={pill.id}
              id={pill.id === 'my_gym' ? 'library-filter-my-gym' : undefined}
              type="button"
              onClick={() => setCategory(pill.id)}
              className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-cadence-500 text-obsidian-950'
                  : 'bg-obsidian-900 text-slate-300 border border-white/10 hover:bg-obsidian-800'
              }`}
            >
              {label}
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
            {category === 'my_gym' ? (
              <>
                No saved machines yet. Tap{' '}
                <strong className="text-white">Scan Machine</strong> above or pin
                your knob numbers inside a workout.
              </>
            ) : (
              <>
                No exercises match your search. Tap{' '}
                <strong className="text-white">New Exercise</strong> to add custom
                gym gear.
              </>
            )}
          </div>
        ) : (
          filtered.map((ex) => {
            const savedProfiles = profilesByExercise.get(ex.id) ?? [];
            return (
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
                        <span className="px-2 py-0.5 rounded-md bg-cadence-500/15 text-[11px] font-bold text-cadence-400">
                          {LOAD_MODE_LABELS[ex.loadMode]}
                        </span>
                      )}
                      {savedProfiles.length > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emeraldset-500/15 border border-emeraldset-500/30 text-[11px] font-bold text-emeraldset-400">
                          <Bookmark className="w-3 h-3" />
                          My Gym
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

                {savedProfiles.length > 0 && (
                  <div className="space-y-1.5 pt-0.5">
                    {savedProfiles.map((mp) => (
                      <div
                        key={mp.id}
                        className="p-2.5 rounded-xl bg-obsidian-950/80 border border-cadence-500/25 flex items-start gap-2.5"
                      >
                        {mp.thumbnailDataUrl && (
                          <img
                            src={mp.thumbnailDataUrl}
                            alt={mp.nickname || mp.detectedName}
                            className="w-10 h-10 rounded-lg object-cover border border-white/10 shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs font-bold text-cadence-300 truncate">
                            {mp.nickname || mp.detectedName}
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {mp.adjustments
                              .filter((a) => (a.mySetting ?? '').trim().length > 0)
                              .map((a, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-md bg-cadence-500/15 border border-cadence-500/35 text-[11px] font-semibold text-cadence-200 font-mono tabular-nums"
                                >
                                  {a.label}: {a.mySetting}
                                </span>
                              ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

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
            );
          })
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
