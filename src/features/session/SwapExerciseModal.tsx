import { useMemo, useState } from 'react';
import { ArrowRightLeft, RefreshCw, Search, Sparkles } from 'lucide-react';
import { filterExercisesByQuery, QUICK_SWAP_MAP } from '../../db/seed';
import { findStationTakenSubstitutes } from '../../utils/stationSwap';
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
  const [stationTakenOnly, setStationTakenOnly] = useState(false);

  const { stationTaken, suggested, others } = useMemo(() => {
    const active = exercises.filter(
      (e) => !e.isArchived && e.id !== currentExercise?.id
    );
    const filtered = filterExercisesByQuery(active, query);

    const ranked = findStationTakenSubstitutes(currentExercise, filtered, 18);
    const stationTakenIds = new Set(ranked.map((r) => r.exercise.id));

    const suggestedIds = currentExercise
      ? QUICK_SWAP_MAP[currentExercise.id] ?? []
      : [];

    const suggestedList: Exercise[] = [];
    const otherList: Exercise[] = [];

    for (const ex of filtered) {
      if (stationTakenIds.has(ex.id)) continue;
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

    return { stationTaken: ranked, suggested: suggestedList, others: otherList };
  }, [exercises, currentExercise, query]);

  const handleClose = () => {
    setQuery('');
    setStationTakenOnly(false);
    onClose();
  };

  return (
    <Modal
      id="swap-exercise-modal"
      open={open}
      onClose={handleClose}
      title={`Swap ${currentExercise?.name ?? 'Exercise'}`}
      subtitle="Session-only swap — your saved preset stays untouched unless you update it at finish."
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="swap-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or alias (OHP, RDL, MAG)..."
              className="w-full min-h-[44px] pl-10 pr-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
            />
          </div>
          <button
            id="swap-station-taken-toggle"
            type="button"
            aria-pressed={stationTakenOnly}
            onClick={() => setStationTakenOnly((v) => !v)}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 border transition-colors ${
              stationTakenOnly
                ? 'bg-cadence-500 text-obsidian-950 border-cadence-500'
                : 'bg-obsidian-900 text-cadence-300 border-cadence-500/35 hover:bg-cadence-500/15'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Station Taken</span>
          </button>
        </div>

        {stationTaken.length > 0 && (
          <div id="swap-station-taken-list" className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cadence-400">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Station Taken — Same-Muscle Alternatives</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                {stationTaken.length}
              </span>
            </div>
            <div className="space-y-2">
              {stationTaken.map(({ exercise: ex, isAlternativeEquipment, sharedMuscles }) => (
                <button
                  key={ex.id}
                  type="button"
                  data-swap-exercise-id={ex.id}
                  onClick={() => {
                    setQuery('');
                    setStationTakenOnly(false);
                    onSelectReplacement(ex);
                  }}
                  className="w-full min-h-[58px] p-3.5 rounded-2xl bg-cadence-500/10 border border-cadence-500/35 hover:bg-cadence-500/15 text-left flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-sm font-bold text-white truncate">
                        {ex.name}
                      </p>
                      {isAlternativeEquipment && (
                        <span className="px-1.5 py-0.5 rounded bg-obsidian-950/80 border border-white/10 text-[10px] font-bold uppercase text-emeraldset-400">
                          {ex.category}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5 truncate capitalize">
                      {ex.category} • {sharedMuscles.slice(0, 3).join(', ')}
                    </p>
                  </div>
                  <ArrowRightLeft className="w-4 h-4 text-cadence-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {!stationTakenOnly && suggested.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emeraldset-400">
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
                  className="w-full min-h-[56px] p-3.5 rounded-2xl bg-emeraldset-500/10 border border-emeraldset-500/35 hover:bg-emeraldset-500/15 text-left flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {ex.name}
                    </p>
                    <p className="text-xs text-slate-300 mt-0.5 truncate">
                      {ex.category} • {ex.muscleGroups.join(', ')}
                    </p>
                  </div>
                  <ArrowRightLeft className="w-4 h-4 text-emeraldset-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {!stationTakenOnly && (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              All Other Exercises ({others.length})
            </p>
            {others.length === 0 ? (
              <p className="text-sm text-slate-400 py-4 text-center">
                No matching exercises found.
              </p>
            ) : (
              <div className="space-y-2">
                {others.slice(0, 80).map((ex) => (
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
        )}
      </div>
    </Modal>
  );
}
