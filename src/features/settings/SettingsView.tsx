import { useRef, useState } from 'react';
import {
  Bell,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Loader2,
  Scale,
  Sparkles,
  Trash2,
  Upload,
  User,
  Vibrate,
} from 'lucide-react';
import {
  deleteAppSetting,
  setDefaultUnit,
  updateAppSetting,
} from '../../db/database';
import type { AppSettingsSnapshot, EquipmentProfile } from '../../types/workout';
import { testGeminiApiKey } from '../../services/visionScanner';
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
  counts: {
    exercises: number;
    presets: number;
    sessions: number;
    machineProfiles?: number;
  };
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

  // Gemini Vision API key state
  const [showKey, setShowKey] = useState(false);
  const [keyDraft, setKeyDraft] = useState(settings.geminiApiKey ?? '');
  const [testingKey, setTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const activeProfile = equipmentProfiles.find(
    (p) => p.id === settings.activeProfileId
  );

  const handleSaveKey = async (val: string) => {
    setKeyDraft(val);
    setKeyStatus(null);
    const trimmed = val.trim();
    if (trimmed) {
      await updateAppSetting('geminiApiKey', trimmed);
    } else {
      await deleteAppSetting('geminiApiKey');
    }
  };

  const handleTestKey = async () => {
    const trimmed = (keyDraft || settings.geminiApiKey || '').trim();
    if (!trimmed) {
      setKeyStatus({ ok: false, message: 'Paste your Gemini API key first.' });
      return;
    }
    setTestingKey(true);
    setKeyStatus(null);
    try {
      await updateAppSetting('geminiApiKey', trimmed);
      const res = await testGeminiApiKey(trimmed);
      setKeyStatus(res);
      onToast(res.message, res.ok ? 'success' : 'error');
    } finally {
      setTestingKey(false);
    }
  };

  const handleClearKey = async () => {
    setKeyDraft('');
    setKeyStatus(null);
    await deleteAppSetting('geminiApiKey');
    onToast('Gemini API key removed from this device');
  };

  const handleExportJSON = async () => {
    setBusy(true);
    try {
      const payload = await exportFullBackupJSON();
      triggerFileDownload(
        JSON.stringify(payload, null, 2),
        makeExportFilename('cadence-backup', 'json'),
        'application/json'
      );
      onToast('Full JSON backup downloaded (API key excluded)');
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
          Preferences, AI Scanner &amp; Backup
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Settings
        </h1>
      </header>

      {/* AI Machine Scanner (Personal Gemini API Key) */}
      <div
        id="gemini-settings-card"
        className="surface-card rounded-3xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-cadence-400" />
            <h2 className="text-sm font-bold text-white">
              AI Machine Scanner (Gemini Vision)
            </h2>
          </div>
          {settings.geminiApiKey && (
            <span className="px-2 py-0.5 rounded-full bg-emeraldset-500/20 text-[10px] font-bold text-emeraldset-400 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Saved
            </span>
          )}
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Stored strictly on this device in IndexedDB. Never sent to any Cadence
          backend and <strong className="text-slate-200">never included</strong>{' '}
          in JSON backups.
        </p>

        <div className="space-y-2">
          <label
            htmlFor="setting-gemini-api-key"
            className="block text-[11px] font-semibold text-slate-300"
          >
            Personal Gemini API Key
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="setting-gemini-api-key"
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                value={keyDraft}
                onChange={(e) => handleSaveKey(e.target.value)}
                placeholder="Paste AIza... key from Google AI Studio"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-obsidian-950 border border-white/10 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
              />
            </div>
            <button
              id="toggle-gemini-key-visibility"
              type="button"
              aria-label={showKey ? 'Hide API key' : 'Show API key'}
              onClick={() => setShowKey((v) => !v)}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-obsidian-900 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center"
            >
              {showKey ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="setting-gemini-model"
            className="block text-[11px] font-semibold text-slate-300"
          >
            Vision Model
          </label>
          <select
            id="setting-gemini-model"
            value={settings.geminiModel}
            onChange={(e) => updateAppSetting('geminiModel', e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian-950 border border-white/10 text-xs font-mono text-white"
          >
            <option value="gemini-3.8-flash">
              gemini-3.8-flash (Default — Highest Accuracy)
            </option>
            <option value="gemini-3.5-flash-lite">
              gemini-3.5-flash-lite (Fast &amp; Low Cost)
            </option>
            <option value="gemini-2.5-flash-lite">
              gemini-2.5-flash-lite (Legacy Lite)
            </option>
          </select>
        </div>

        {keyStatus && (
          <p
            id="gemini-key-status"
            className={`text-xs rounded-xl px-3 py-2 border ${
              keyStatus.ok
                ? 'bg-emeraldset-500/10 border-emeraldset-500/35 text-emeraldset-300'
                : 'bg-red-500/10 border-red-500/35 text-red-300'
            }`}
          >
            {keyStatus.message}
          </p>
        )}

        <div className="flex items-center gap-2">
          <Button
            id="test-gemini-key-btn"
            variant="primary"
            size="sm"
            disabled={testingKey}
            onClick={handleTestKey}
            className="flex-1"
          >
            {testingKey ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>{testingKey ? 'Testing...' : 'Test Key'}</span>
          </Button>
          {settings.geminiApiKey && (
            <Button
              id="clear-gemini-key-btn"
              variant="danger"
              size="sm"
              onClick={handleClearKey}
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </div>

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
            IndexedDB v3
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="p-2 rounded-xl bg-obsidian-950 border border-white/5">
            <p className="font-mono text-base font-bold text-white tabular-nums">
              {counts.sessions}
            </p>
            <p className="text-[10px] text-slate-400">Sessions</p>
          </div>
          <div className="p-2 rounded-xl bg-obsidian-950 border border-white/5">
            <p className="font-mono text-base font-bold text-white tabular-nums">
              {counts.presets}
            </p>
            <p className="text-[10px] text-slate-400">Presets</p>
          </div>
          <div className="p-2 rounded-xl bg-obsidian-950 border border-white/5">
            <p className="font-mono text-base font-bold text-white tabular-nums">
              {counts.exercises}
            </p>
            <p className="text-[10px] text-slate-400">Exercises</p>
          </div>
          <div className="p-2 rounded-xl bg-obsidian-950 border border-white/5">
            <p className="font-mono text-base font-bold text-cadence-400 tabular-nums">
              {counts.machineProfiles ?? 0}
            </p>
            <p className="text-[10px] text-slate-400">Saved Gym</p>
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
