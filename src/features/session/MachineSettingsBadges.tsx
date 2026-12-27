import { useState } from 'react';
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import { db } from '../../db/database';
import type {
  MachineAdjustment,
  ScannedMachineProfile,
} from '../../types/workout';
import { generateId } from '../../utils/calculations';

interface MachineSettingsBadgesProps {
  exerciseId: string;
  exerciseName: string;
  profiles: ScannedMachineProfile[];
  selectedProfileId?: string;
  onSelectProfile: (profileId: string) => void;
  onToast?: (msg: string) => void;
}

export function MachineSettingsBadges({
  exerciseId,
  exerciseName,
  profiles,
  selectedProfileId,
  onSelectProfile,
  onToast,
}: MachineSettingsBadgesProps) {
  const activeProfile =
    profiles.find((p) => p.id === selectedProfileId) ?? profiles[0];

  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [draftVal, setDraftVal] = useState('');
  const [addingManual, setAddingManual] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newSetting, setNewSetting] = useState('');
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');

  const ensureProfileForManualAdd = async (): Promise<ScannedMachineProfile> => {
    if (activeProfile) return activeProfile;
    const now = new Date().toISOString();
    const created: ScannedMachineProfile = {
      id: generateId('mp'),
      exerciseId,
      detectedName: exerciseName,
      confidence: 'high',
      adjustments: [],
      formCues: [],
      commonMistakes: [],
      createdAt: now,
      updatedAt: now,
    };
    await db.machineProfiles.put(created);
    onSelectProfile(created.id);
    return created;
  };

  const handleSaveChipSetting = async (idx: number) => {
    if (!activeProfile) return;
    const updatedAdjustments = activeProfile.adjustments.map((adj, i) =>
      i === idx ? { ...adj, mySetting: draftVal.trim() || undefined } : adj
    );
    await db.machineProfiles.put({
      ...activeProfile,
      adjustments: updatedAdjustments,
      updatedAt: new Date().toISOString(),
    });
    setEditingIdx(null);
    onToast?.('Saved machine setting offline');
  };

  const handleRemoveChip = async (idx: number) => {
    if (!activeProfile) return;
    const updatedAdjustments = activeProfile.adjustments.filter((_, i) => i !== idx);
    await db.machineProfiles.put({
      ...activeProfile,
      adjustments: updatedAdjustments,
      updatedAt: new Date().toISOString(),
    });
    setEditingIdx(null);
  };

  const handleAddManualChip = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    if (!label) return;
    const target = await ensureProfileForManualAdd();
    const nextAdj: MachineAdjustment = {
      label,
      guidance: 'Personal saved machine adjustment',
      mySetting: newSetting.trim() || undefined,
    };
    await db.machineProfiles.put({
      ...target,
      adjustments: [...target.adjustments, nextAdj],
      updatedAt: new Date().toISOString(),
    });
    setNewLabel('');
    setNewSetting('');
    setAddingManual(false);
    onToast?.(`Pinned ${label}`);
  };

  const handleSaveNickname = async () => {
    if (!activeProfile) return;
    await db.machineProfiles.put({
      ...activeProfile,
      nickname: nicknameDraft.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setEditingNickname(false);
    onToast?.('Machine nickname saved');
  };

  return (
    <div
      data-machine-settings-badges={exerciseId}
      className="space-y-2"
    >
      {/* Machine Nickname & Multi-Profile Switcher */}
      {activeProfile && (
        <div className="flex items-center gap-1.5 flex-wrap">
          {editingNickname ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                aria-label="Machine nickname"
                value={nicknameDraft}
                onChange={(e) => setNicknameDraft(e.target.value)}
                placeholder="e.g., Near turf"
                className="min-h-[34px] px-2.5 rounded-lg bg-obsidian-950 border border-cadence-500/40 text-xs text-white focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                aria-label="Save nickname"
                onClick={handleSaveNickname}
                className="min-h-[34px] min-w-[34px] rounded-lg bg-cadence-500 text-obsidian-950 flex items-center justify-center"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Cancel nickname edit"
                onClick={() => setEditingNickname(false)}
                className="min-h-[34px] min-w-[34px] rounded-lg bg-obsidian-900 text-slate-400 flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setNicknameDraft(activeProfile.nickname ?? '');
                setEditingNickname(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-obsidian-950 border border-white/10 text-[11px] font-semibold text-slate-200 hover:border-cadence-500/40 inline-flex items-center gap-1"
            >
              <span>
                {activeProfile.nickname
                  ? activeProfile.nickname
                  : activeProfile.detectedName}
              </span>
              <Pencil className="w-2.5 h-2.5 text-slate-400" />
            </button>
          )}

          {profiles.length > 1 && (
            <select
              aria-label="Switch saved machine profile"
              value={activeProfile.id}
              onChange={(e) => onSelectProfile(e.target.value)}
              className="min-h-[30px] px-2 rounded-lg bg-obsidian-900 border border-white/10 text-[11px] text-cadence-300 font-semibold"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nickname || p.detectedName}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Pinned Setting Chips */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {activeProfile?.adjustments.map((adj, idx) => {
          if (editingIdx === idx) {
            return (
              <div
                key={`${adj.label}-${idx}`}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-obsidian-950 border border-cadence-500/60"
              >
                <span className="text-[11px] font-bold text-slate-300">
                  {adj.label}:
                </span>
                <input
                  type="text"
                  data-inline-setting-input={adj.label}
                  aria-label={`Edit ${adj.label} setting`}
                  value={draftVal}
                  onChange={(e) => setDraftVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveChipSetting(idx);
                    if (e.key === 'Escape') setEditingIdx(null);
                  }}
                  className="w-16 min-h-[28px] px-1.5 rounded-md bg-obsidian-900 border border-white/15 text-xs font-mono text-white focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  data-action="save-inline-setting"
                  aria-label={`Save ${adj.label}`}
                  onClick={() => handleSaveChipSetting(idx)}
                  className="min-h-[28px] min-w-[28px] rounded-md bg-cadence-500 text-obsidian-950 flex items-center justify-center"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${adj.label}`}
                  onClick={() => handleRemoveChip(idx)}
                  className="min-h-[28px] min-w-[28px] rounded-md text-slate-400 hover:text-red-400 flex items-center justify-center"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          }

          return (
            <button
              key={`${adj.label}-${idx}`}
              type="button"
              data-setting-chip={adj.label}
              onClick={() => {
                setDraftVal(adj.mySetting ?? '');
                setEditingIdx(idx);
              }}
              title={adj.guidance}
              className={`min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                adj.mySetting
                  ? 'bg-cadence-500/15 border-cadence-500/40 text-cadence-300'
                  : 'bg-obsidian-950 border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <span className="text-slate-300">{adj.label}:</span>
              <span className="font-mono font-bold text-white">
                {adj.mySetting || '—'}
              </span>
            </button>
          );
        })}

        {addingManual ? (
          <form
            onSubmit={handleAddManualChip}
            className="flex items-center gap-1.5 flex-wrap w-full pt-1"
          >
            <input
              type="text"
              required
              placeholder="Knob (e.g., Seat)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="flex-1 min-w-[100px] min-h-[36px] px-2.5 rounded-lg bg-obsidian-950 border border-white/15 text-xs text-white"
              autoFocus
            />
            <input
              type="text"
              placeholder="Value (e.g., 4)"
              value={newSetting}
              onChange={(e) => setNewSetting(e.target.value)}
              className="w-24 min-h-[36px] px-2.5 rounded-lg bg-obsidian-950 border border-white/15 text-xs font-mono text-white"
            />
            <button
              type="submit"
              className="min-h-[36px] px-3 rounded-lg bg-cadence-500 text-obsidian-950 text-xs font-bold"
            >
              Pin
            </button>
            <button
              type="button"
              onClick={() => setAddingManual(false)}
              className="min-h-[36px] px-2 rounded-lg text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            data-action="add-my-setting-chip"
            onClick={() => setAddingManual(true)}
            className="min-h-[32px] px-2.5 py-1 rounded-xl bg-obsidian-950 border border-dashed border-white/15 text-[11px] font-semibold text-slate-400 hover:text-cadence-300 hover:border-cadence-500/40 inline-flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>{activeProfile ? 'Pin Setting' : 'Add My Settings'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
