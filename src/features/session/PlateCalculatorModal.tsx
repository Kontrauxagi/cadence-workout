import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { WeightUnit } from '../../types/workout';
import {
  calculatePlatesForTarget,
  calculateTotalFromPlates,
} from '../../utils/plateMath';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface PlateCalculatorModalProps {
  open: boolean;
  onClose: () => void;
  initialBaseWeight: number;
  initialTargetTotal?: number;
  availableBarWeights?: number[];
  availablePlates?: number[];
  unit: WeightUnit;
  onApply: (platesPerSideWeight: number, baseWeight: number) => void;
}

export function PlateCalculatorModal({
  open,
  onClose,
  initialBaseWeight,
  initialTargetTotal = 135,
  availableBarWeights = [45, 33, 55, 22, 11],
  availablePlates = [45, 35, 25, 10, 5, 2.5],
  unit,
  onApply,
}: PlateCalculatorModalProps) {
  const [tab, setTab] = useState<'target' | 'reverse'>('target');
  const [baseWeight, setBaseWeight] = useState(initialBaseWeight);
  const [targetTotal, setTargetTotal] = useState(initialTargetTotal);
  const [tappedPlates, setTappedPlates] = useState<number[]>([]);

  useEffect(() => {
    if (!open) return;
    setBaseWeight(initialBaseWeight);
    setTargetTotal(Math.max(initialBaseWeight, initialTargetTotal));
    setTappedPlates([]);
  }, [open, initialBaseWeight, initialTargetTotal]);

  const sortedPlates = useMemo(
    () => [...availablePlates].sort((a, b) => b - a),
    [availablePlates]
  );

  const forward = useMemo(
    () => calculatePlatesForTarget(targetTotal, baseWeight, sortedPlates),
    [targetTotal, baseWeight, sortedPlates]
  );

  const reverseTotal = useMemo(
    () => calculateTotalFromPlates(tappedPlates, baseWeight),
    [tappedPlates, baseWeight]
  );

  const loadedIronWeight =
    tab === 'target'
      ? Math.max(0, forward.achievableTotal - baseWeight)
      : Math.max(0, reverseTotal - baseWeight);

  return (
    <Modal
      id="plate-calculator-modal"
      open={open}
      onClose={onClose}
      title="Bidirectional Plate Calculator"
      subtitle={`All loads in ${unit}. Apply inserts plates + base tare weight into the active set.`}
      footer={
        <Button
          id="plate-calc-apply-btn"
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => {
            onApply(loadedIronWeight, baseWeight);
            onClose();
          }}
        >
          Apply {loadedIronWeight} {unit} plates + {baseWeight} {unit} base ={' '}
          {baseWeight + loadedIronWeight} {unit}
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-obsidian-950 border border-white/10">
          <button
            id="plate-tab-target"
            type="button"
            onClick={() => setTab('target')}
            className={`min-h-[42px] rounded-xl text-xs font-bold transition-colors ${
              tab === 'target'
                ? 'bg-cadence-500 text-obsidian-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Target → Plates
          </button>
          <button
            id="plate-tab-reverse"
            type="button"
            onClick={() => setTab('reverse')}
            className={`min-h-[42px] rounded-xl text-xs font-bold transition-colors ${
              tab === 'reverse'
                ? 'bg-cadence-500 text-obsidian-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Tap Plates → Total
          </button>
        </div>

        {/* Bar / Sled Tare Weight */}
        <div className="space-y-2">
          <label
            htmlFor="plate-base-weight-input"
            className="block text-xs font-semibold text-slate-300"
          >
            Bar / Sled Tare Weight ({unit})
          </label>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(new Set([initialBaseWeight, ...availableBarWeights]))
              .filter((w) => w >= 0)
              .sort((a, b) => a - b)
              .slice(0, 7)
              .map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setBaseWeight(w)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-mono font-bold transition-colors ${
                    baseWeight === w
                      ? 'bg-cadence-500 text-obsidian-950'
                      : 'bg-obsidian-900 border border-white/10 text-slate-300 hover:bg-obsidian-800'
                  }`}
                >
                  {w}
                </button>
              ))}
          </div>
          <input
            id="plate-base-weight-input"
            type="number"
            inputMode="decimal"
            min={0}
            value={baseWeight}
            onChange={(e) => setBaseWeight(Math.max(0, Number(e.target.value) || 0))}
            className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-sm font-mono text-white"
          />
        </div>

        {tab === 'target' ? (
          <div className="space-y-3">
            <div>
              <label
                htmlFor="plate-target-total-input"
                className="block text-xs font-semibold text-slate-300 mb-1"
              >
                Target Total Load ({unit})
              </label>
              <input
                id="plate-target-total-input"
                type="number"
                inputMode="decimal"
                step={2.5}
                value={targetTotal}
                onChange={(e) => setTargetTotal(Math.max(0, Number(e.target.value) || 0))}
                className="w-full min-h-[48px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-xl font-mono font-bold text-center text-white"
              />
            </div>

            <div className="p-4 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Load Per Side
              </p>
              {forward.perSide.length === 0 ? (
                <p className="text-sm text-slate-400">Empty bar / sled only</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {forward.perSide.map((item) => (
                    <span
                      key={item.plate}
                      className="px-3 py-1.5 rounded-xl bg-cadence-500/15 border border-cadence-500/40 font-mono text-sm font-bold text-cadence-300"
                    >
                      {item.plate} × {item.countPerSide}
                    </span>
                  ))}
                </div>
              )}
              <p
                id="plate-target-summary"
                className="text-xs font-mono text-slate-300 pt-1"
              >
                Total: {forward.achievableTotal} {unit}
                {forward.remainderTotal !== 0
                  ? ` (diff ${forward.remainderTotal > 0 ? '+' : ''}${forward.remainderTotal} ${unit})`
                  : ''}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-300">
                Tap plates loaded on ONE side:
              </p>
              <button
                type="button"
                onClick={() => setTappedPlates([])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-cadence-400 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {sortedPlates.map((plate) => (
                <button
                  key={plate}
                  type="button"
                  data-plate-chip={plate}
                  onClick={() => setTappedPlates((prev) => [...prev, plate])}
                  className="min-h-[48px] rounded-xl bg-obsidian-900 border border-white/10 hover:border-cadence-500/50 font-mono text-base font-bold text-white active:scale-95 transition-all"
                >
                  +{plate}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Per Side Stack
              </p>
              {tappedPlates.length === 0 ? (
                <p className="text-xs text-slate-500">Tap plates above to add</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {tappedPlates.map((p, idx) => (
                    <button
                      key={`${p}-${idx}`}
                      type="button"
                      onClick={() =>
                        setTappedPlates((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="px-2.5 py-1 rounded-lg bg-cadence-500/15 border border-cadence-500/40 font-mono text-xs font-bold text-cadence-300"
                    >
                      {p} ×
                    </button>
                  ))}
                </div>
              )}
              <p
                id="plate-reverse-total"
                className="font-mono text-xl font-extrabold text-cadence-400 pt-1 tabular-nums"
              >
                Total: {reverseTotal} {unit}
              </p>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
