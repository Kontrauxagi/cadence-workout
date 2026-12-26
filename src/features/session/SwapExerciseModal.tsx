import { useMemo, useState } from 'react';
import { ArrowRightLeft, Search, Sparkles } from 'lucide-react';
import { QUICK_SWAP_MAP } from '../../db/seed';
import type { Exercise } from '../../types/workout';
import { Modal } from '../../components/ui/Modal';

interface SwapExerciseModalProps {
  open: boolean;
  currentExercise: Exercise | null;
  exercises: Exercise[];
  onClose: () => void;
  onSelectReplacement: (exercise: Exercise) => void;
}

export function SwapExerciseModal({
  open,
  currentExercise,
  exercises,
  onClose,
  onSelectReplacement,
}: SwapExerciseModalProps) {
  const [query, setQuery] = useState('');

  const { suggested, others } = useMemo(() => {
    const active = exercises.filter(
      (e) => !e.isArchived && e.id !== currentExercise?.id
    );
    const q = query.trim().toLowerCase();
    const filtered = q
      ? active.filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            e.muscleGroups.some((m) => m.toLowerCase().includes(q))
        )
      : active;

    const suggestedIds = currentExercise
      ? QUICK_SWAP_MAP[currentExercise.id] ?? []
      : [];
    const suggestedList: Exercise[] = [];
    const otherList: Exercise[] = [];

    for (const ex of filtered) {
      if (suggestedIds.includes(ex.id)) {
        suggestedList.push(ex);
      } else {
        otherList.push(ex);
      }
    }

    suggestedList.sort(
      (a, b) => suggestedIds.indexOf(a.id) - suggestedIds.indexOf(b.id)
    );
    otherList.sort((a, b) => a.name.localeCompare(b.name));

    return { suggested: suggestedList, others: otherList };
  }, [exercises, currentExercise, query]);

  return (
    <Modal
      id="swap-exercise-modal"
      open={open}
      onClose={() => {
        setQuery('');
        onClose();
      }}
      title={`Swap ${currentExercise?.name ?? 'Exercise'}`}
      subtitle="Session-only swap — your saved Day A / Day B preset remains unchanged."
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="swap-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search replacement exercise or muscle..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amberfit-500/60"
          />
        </div>

        {suggested.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amberfit-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Recommended Quick Swaps</span>
            </div>
            <div className="space-y-2">
              {suggested.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  data-swap-exercise-id={ex.id}
                  onClick={() => {
                    setQuery('');
                    onSelectReplacement(ex);
                  }}
                  className="w-full min-h-[56px] p-3.5 rounded-2xl bg-amberfit-500/10 border border-amberfit-500/35 hover:bg-amberfit-500/15 text-left flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {ex.name}
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5 truncate">
                      {ex.category} • {ex.muscleGroups.join(', ')}
                    </p>
                  </div>
                  <ArrowRightLeft className="w-4 h-4 text-amberfit-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            All Exercises
          </p>
          {others.length === 0 ? (
            <p className="text-sm text-slate-400 py-4 text-center">
              No matching exercises found.
            </p>
          ) : (
            <div className="space-y-2">
              {others.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  data-swap-exercise-id={ex.id}
                  onClick={() => {
                    setQuery('');
                    onSelectReplacement(ex);
                  }}
                  className="w-full min-h-[52px] p-3 rounded-2xl bg-obsidian-900 border border-white/10 hover:bg-obsidian-800 text-left flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-100 truncate">
                      {ex.name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                      {ex.category} • {ex.muscleGroups.join(', ')}
                    </p>
                  </div>
                  <ArrowRightLeft className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
