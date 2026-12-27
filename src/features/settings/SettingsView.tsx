import { useRef, useState } from 'react';
import {
  Bell,
  Building2,
  Download,
  HardDrive,
  Scale,
  Upload,
  User,
  Vibrate,
} from 'lucide-react';
import { setDefaultUnit, updateAppSetting } from '../../db/database';
import type { AppSettingsSnapshot, EquipmentProfile } from '../../types/workout';
import {
  exportFullBackupJSON,
  importFullBackupJSON,
  makeExportFilename,
  triggerFileDownload,
} from '../../utils/exporters';
import { Button } from '../../components/ui/Button';
import { EquipmentProfilesModal } from './EquipmentProfilesModal';

interface SettingsViewProps {
  settings: AppSettingsSnapshot;
  equipmentProfiles: EquipmentProfile[];
  counts: { exercises: number; presets: number; sessions: number };
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function SettingsView({
  settings,
  equipmentProfiles,
  counts,
  onToast,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [profilesOpen, setProfilesOpen] = useState(false);

  const activeProfile = equipmentProfiles.find(
    (p) => p.id === settings.activeProfileId
  );

  const handleExportJSON = async () => {
    setBusy(true);
    try {
      const payload = await exportFullBackupJSON();
      triggerFileDownload(
        JSON.stringify(payload, null, 2),
        makeExportFilename('cadence-backup', 'json'),
        'application/json'
      );
      onToast('Full JSON backup downloaded');
    } catch {
      onToast('Failed to export JSON backup', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const summary = await importFullBackupJSON(parsed);
      onToast(
        `Restored ${summary.sessions} sessions, ${summary.presets} presets, ${summary.exercises} exercises`
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Invalid JSON backup file',
        'error'
      );
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section id="settings-view" className="space-y-4">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-cadence-400">
          Preferences &amp; Backup
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Settings
        </h1>
      </header>

      {/* Weight Unit */}
      <div className="surface-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center gap-2.5">
          <Scale className="w-4 h-4 text-cadence-400" />
          <h2 className="text-sm font-bold text-white">Default Weight Unit</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(['lb', 'kg'] as const).map((unit) => {
            const active = settings.defaultUnit === unit;
            return (
              <button
                key={unit}
                id={`setting-unit-${unit}`}
                type="button"
                onClick={async () => {
                  await setDefaultUnit(unit);
                  onToast(`Default unit set to ${unit.toUpperCase()}`);
                }}
                className={`min-h-[46px] rounded-2xl font-mono text-sm font-bold uppercase transition-colors ${
                  active
                    ? 'bg-cadence-500 text-obsidian-950'
                    : 'bg-obsidian-900 border border-white/10 text-slate-300 hover:bg-obsidian-800'
                }`}
              >
                {unit} ({unit === 'lb' ? 'Pounds' : 'Kilograms'})
              </button>
            );
          })}
        </div>
      </div>

      {/* Bodyweight & Equipment Profiles */}
      <div className="surface-card rounded-3xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-white">
          Bodyweight &amp; Equipment Profiles
        </h2>

        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-obsidian-900 border border-white/10">
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-200">
            <User className="w-4 h-4 text-cadence-400" />
            Bodyweight (lb)
          </span>
          <input
            id="setting-bodyweight-lb"
            type="number"
            inputMode="decimal"
            min={50}
            max={600}
            value={settings.userBodyweightLb}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (!Number.isNaN(val) && val > 0) {
                updateAppSetting('userBodyweightLb', val);
              }
            }}
            className="w-24 min-h-[40px] px-2.5 rounded-xl bg-obsidian-950 border border-white/10 text-right font-mono text-sm font-bold text-white"
          />
        </div>
        <p className="text-[11px] text-slate-400 px-1">
          Used for <span className="font-mono">assisted_bw</span> (Assisted Dip /
          Pull-Up inverted PRs) and <span className="font-mono">weighted_bw</span>{' '}
          effective load calculations.
        </p>

        <button
          id="open-equipment-profiles-btn"
          type="button"
          onClick={() => setProfilesOpen(true)}
          className="w-full min-h-[50px] px-3.5 rounded-2xl bg-obsidian-900 border border-white/10 flex items-center justify-between gap-3 hover:border-cadence-500/40"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-200">
            <Building2 className="w-4 h-4 text-cadence-400" />
            Active Profile
          </span>
          <span className="text-xs font-bold text-cadence-400">
            {activeProfile?.name ?? 'Home Bedroom'} →
          </span>
        </button>
      </div>

      {/* Rest Timer Alerts */}
      <div className="surface-card rounded-3xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-white">Rest Timer Alerts</h2>

        <button
          id="setting-timer-sound"
          type="button"
          onClick={() =>
            updateAppSetting('restTimerSound', !settings.restTimerSound)
          }
          className="w-full min-h-[50px] px-3.5 rounded-2xl bg-obsidian-900 border border-white/10 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-200">
            <Bell className="w-4 h-4 text-cadence-400" />
            Completion Chime
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold ${
              settings.restTimerSound
                ? 'bg-emeraldset-500/20 text-emeraldset-400'
                : 'bg-white/5 text-slate-400'
            }`}
          >
            {settings.restTimerSound ? 'ON' : 'OFF'}
          </span>
        </button>

        <button
          id="setting-timer-vibration"
          type="button"
          onClick={() =>
            updateAppSetting('restTimerVibration', !settings.restTimerVibration)
          }
          className="w-full min-h-[50px] px-3.5 rounded-2xl bg-obsidian-900 border border-white/10 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-200">
            <Vibrate className="w-4 h-4 text-cadence-400" />
            Haptic Vibration
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold ${
              settings.restTimerVibration
                ? 'bg-emeraldset-500/20 text-emeraldset-400'
                : 'bg-white/5 text-slate-400'
            }`}
          >
            {settings.restTimerVibration ? 'ON' : 'OFF'}
          </span>
        </button>
      </div>

      {/* Offline Storage & Full JSON Backup */}
      <div className="surface-card rounded-3xl p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HardDrive className="w-4 h-4 text-emeraldset-400" />
            <h2 className="text-sm font-bold text-white">
              Offline Database &amp; JSON Backup
            </h2>
          </div>
          <span className="text-[11px] font-mono text-emeraldset-400">
            IndexedDB v2
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-obsidian-950 border border-white/5">
            <p className="font-mono text-base font-bold text-white tabular-nums">
              {counts.sessions}
            </p>
            <p className="text-[11px] text-slate-400">Sessions</p>
          </div>
          <div className="p-2.5 rounded-xl bg-obsidian-950 border border-white/5">
            <p className="font-mono text-base font-bold text-white tabular-nums">
              {counts.presets}
            </p>
            <p className="text-[11px] text-slate-400">Presets</p>
          </div>
          <div className="p-2.5 rounded-xl bg-obsidian-950 border border-white/5">
            <p className="font-mono text-base font-bold text-white tabular-nums">
              {counts.exercises}
            </p>
            <p className="text-[11px] text-slate-400">Exercises</p>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Last backup:{' '}
          <span className="text-slate-200 font-mono">
            {settings.lastBackupAt
              ? new Date(settings.lastBackupAt).toLocaleString()
              : 'Never'}
          </span>
          {settings.workoutsSinceBackup > 0 && (
            <span className="text-cadence-400 ml-1">
              ({settings.workoutsSinceBackup} since backup)
            </span>
          )}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <Button
            id="settings-export-json-btn"
            variant="primary"
            disabled={busy}
            onClick={handleExportJSON}
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </Button>
          <Button
            id="settings-import-json-btn"
            variant="secondary"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            <span>Restore JSON Backup</span>
          </Button>
        </div>

        <input
          ref={fileInputRef}
          id="settings-import-json-input"
          type="file"
          accept="application/json,.json"
          onChange={handleImportFile}
          className="hidden"
        />
      </div>

      <EquipmentProfilesModal
        open={profilesOpen}
        profiles={equipmentProfiles}
        activeProfileId={settings.activeProfileId}
        onClose={() => setProfilesOpen(false)}
        onToast={onToast}
      />
    </section>
  );
}
