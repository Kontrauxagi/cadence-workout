import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { db, updateAppSetting } from '../../db/database';
import type { EquipmentProfile } from '../../types/workout';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface EquipmentProfilesModalProps {
  open: boolean;
  profiles: EquipmentProfile[];
  activeProfileId: string;
  onClose: () => void;
  onToast: (message: string) => void;
}

export function EquipmentProfilesModal({
  open,
  profiles,
  activeProfileId,
  onClose,
  onToast,
}: EquipmentProfilesModalProps) {
  const [selectedId, setSelectedId] = useState(activeProfileId);
  const [newBellText, setNewBellText] = useState('');

  useEffect(() => {
    if (open) setSelectedId(activeProfileId);
  }, [open, activeProfileId]);

  const current = profiles.find((p) => p.id === selectedId) ?? profiles[0];

  const handleAddBell = async () => {
    if (!current) return;
    const val = Number(newBellText);
    if (Number.isNaN(val) || val <= 0) return;
    const existing = current.discreteDumbbellWeightsLb ?? [];
    if (!existing.includes(val)) {
      await db.equipmentProfiles.put({
        ...current,
        discreteDumbbellWeightsLb: [...existing, val].sort((a, b) => a - b),
      });
      onToast(`Added ${val} lb to ${current.name}`);
    }
    setNewBellText('');
  };

  const handleRemoveBell = async (w: number) => {
    if (!current) return;
    await db.equipmentProfiles.put({
      ...current,
      discreteDumbbellWeightsLb: (current.discreteDumbbellWeightsLb ?? []).filter(
        (x) => x !== w
      ),
    });
  };

  return (
    <Modal
      id="equipment-profiles-modal"
      open={open}
      onClose={onClose}
      title="Equipment Profiles"
      subtitle="Smart +/− weight steppers snap across owned home dumbbells and auto-learn any new weight you type."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {profiles.map((p) => {
            const active = p.id === activeProfileId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={async () => {
                  setSelectedId(p.id);
                  await updateAppSetting('activeProfileId', p.id);
                  onToast(`Active location: ${p.name}`);
                }}
                className={`min-h-[54px] px-3 py-2 rounded-2xl text-left border transition-colors ${
                  active
                    ? 'bg-cadence-500/15 border-cadence-500 text-white'
                    : 'bg-obsidian-900 border-white/10 text-slate-300'
                }`}
              >
                <p className="text-sm font-bold">{p.name}</p>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  {p.location} {active ? '• Active' : ''}
                </p>
              </button>
            );
          })}
        </div>

        {current?.location === 'home' && (
          <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-white/10 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Owned Home Dumbbell Weights (lb)
            </p>
            <div className="flex flex-wrap gap-2">
              {(current.discreteDumbbellWeightsLb ?? []).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => handleRemoveBell(w)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian-900 border border-white/10 font-mono text-xs font-bold text-slate-100 hover:border-red-500/40"
                >
                  <span>{w} lb</span>
                  <Trash2 className="w-3 h-3 text-slate-500" />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="decimal"
                placeholder="e.g., 15"
                value={newBellText}
                onChange={(e) => setNewBellText(e.target.value)}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-obsidian-900 border border-white/10 text-sm font-mono text-white"
              />
              <Button variant="primary" size="sm" onClick={handleAddBell}>
                <Plus className="w-4 h-4" />
                Add
              </Button>
            </div>
          </div>
        )}

        {current?.location === 'gym' && (
          <div className="p-3.5 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2.5 text-xs text-slate-300">
            <p className="font-bold uppercase tracking-wider text-slate-400">
              Commercial Gym Inventory
            </p>
            <p>
              <strong className="text-white">Bar Tare Weights:</strong>{' '}
              <span className="font-mono">
                {(current.availableBarTareWeightsLb ?? []).join(', ')} lb
              </span>
            </p>
            <p>
              <strong className="text-white">Plate Pairs:</strong>{' '}
              <span className="font-mono">
                {(current.availablePlatesLb ?? []).join(', ')} lb
              </span>
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
