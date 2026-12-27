import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, updateAppSetting } from './db/database';
import { ensureDatabaseSeeded, getActiveEquipmentProfile } from './db/seed';
import type {
  AppSettingsSnapshot,
  NavTab,
  WorkoutPreset,
} from './types/workout';
import {
  exportFullBackupJSON,
  makeExportFilename,
  triggerFileDownload,
} from './utils/exporters';
import { AppShell } from './components/layout/AppShell';
import { Toast, type ToastState } from './components/ui/Toast';
import { TodayView } from './features/today/TodayView';
import { ActiveSessionView } from './features/session/ActiveSessionView';
import { PresetsView } from './features/presets/PresetsView';
import { LibraryView } from './features/library/LibraryView';
import { HistoryView } from './features/history/HistoryView';
import { SettingsView } from './features/settings/SettingsView';
import { EquipmentProfilesModal } from './features/settings/EquipmentProfilesModal';
import {
  startBlankGymSession,
  startQuickLogSession,
  startSessionFromPreset,
} from './features/session/sessionActions';

const RUNNER_FLAG_KEY = 'cadence_viewing_runner';

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [profilesModalOpen, setProfilesModalOpen] = useState(false);
  const [viewingRunner, setViewingRunner] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(RUNNER_FLAG_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [autoOpenGymPicker, setAutoOpenGymPicker] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'success') => {
      setToast({ message, tone });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const setRunnerVisible = useCallback((visible: boolean) => {
    setViewingRunner(visible);
    try {
      sessionStorage.setItem(RUNNER_FLAG_KEY, visible ? '1' : '0');
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  useEffect(() => {
    ensureDatabaseSeeded()
      .then(() => setReady(true))
      .catch((err) => {
        console.error('Failed to seed database', err);
        showToast('Failed to initialize offline storage', 'error');
        setReady(true);
      });
  }, [showToast]);

  const exercises = useLiveQuery(() => db.exercises.toArray(), []) ?? [];
  const presets = useLiveQuery(() => db.presets.toArray(), []) ?? [];
  const sessions = useLiveQuery(() => db.sessions.toArray(), []) ?? [];
  const settingRows = useLiveQuery(() => db.appSettings.toArray(), []) ?? [];
  const equipmentProfiles =
    useLiveQuery(() => db.equipmentProfiles.toArray(), []) ?? [];

  const settings = useMemo<AppSettingsSnapshot>(() => {
    const map = new Map(settingRows.map((r) => [r.key, r.value]));
    const bwRaw = Number(map.get('userBodyweightLb'));
    const wkRaw = Number(map.get('workoutsSinceBackup'));
    return {
      defaultUnit: map.get('defaultUnit') === 'kg' ? 'kg' : 'lb',
      restTimerSound: map.get('restTimerSound') !== false,
      restTimerVibration: map.get('restTimerVibration') !== false,
      lastBackupAt:
        typeof map.get('lastBackupAt') === 'string'
          ? (map.get('lastBackupAt') as string)
          : undefined,
      userBodyweightLb: !Number.isNaN(bwRaw) && bwRaw > 0 ? bwRaw : 150,
      activeProfileId:
        typeof map.get('activeProfileId') === 'string'
          ? (map.get('activeProfileId') as string)
          : 'profile-home',
      workoutsSinceBackup: !Number.isNaN(wkRaw) && wkRaw >= 0 ? wkRaw : 0,
      keepScreenAwake: map.get('keepScreenAwake') === true,
      dismissedInstallBanner: map.get('dismissedInstallBanner') === true,
    };
  }, [settingRows]);

  const activeProfile = useMemo(
    () => getActiveEquipmentProfile(equipmentProfiles, settings.activeProfileId),
    [equipmentProfiles, settings.activeProfileId]
  );

  const activeSession = useMemo(
    () => sessions.find((s) => s.status === 'in_progress'),
    [sessions]
  );

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const handleStartPreset = async (preset: WorkoutPreset) => {
    if (activeSession) {
      setRunnerVisible(true);
      showToast('Resumed your active workout in progress', 'info');
      return;
    }
    await startSessionFromPreset(preset, exerciseMap, settings.defaultUnit, {
      userBodyweightLb: settings.userBodyweightLb,
      equipmentProfileId:
        preset.location === 'gym' ? 'profile-gym' : settings.activeProfileId,
    });
    setRunnerVisible(true);
    showToast(`Started ${preset.name}`);
  };

  const handleStartBlankGym = async () => {
    if (activeSession) {
      setRunnerVisible(true);
      showToast('Resumed your active workout in progress', 'info');
      return;
    }
    await startBlankGymSession({
      userBodyweightLb: settings.userBodyweightLb,
      equipmentProfileId: 'profile-gym',
    });
    setAutoOpenGymPicker(true);
    setRunnerVisible(true);
  };

  const handleStartQuickLog = async () => {
    if (activeSession) {
      setRunnerVisible(true);
      showToast('Resumed your active workout in progress', 'info');
      return;
    }
    await startQuickLogSession({
      userBodyweightLb: settings.userBodyweightLb,
      equipmentProfileId: settings.activeProfileId,
    });
    setAutoOpenGymPicker(false);
    setRunnerVisible(true);
    showToast('Quick Log started (no auto rest timer)', 'info');
  };

  const handleQuickBackup = async () => {
    try {
      const payload = await exportFullBackupJSON();
      triggerFileDownload(
        JSON.stringify(payload, null, 2),
        makeExportFilename('cadence-backup', 'json'),
        'application/json'
      );
      showToast('Full JSON backup saved');
    } catch {
      showToast('Failed to export backup', 'error');
    }
  };

  if (!ready) {
    return (
      <div className="min-h-[100dvh] bg-obsidian-950 flex items-center justify-center text-slate-400 text-sm">
        Initializing Cadence offline database...
      </div>
    );
  }

  const isViewingRunner = viewingRunner && Boolean(activeSession);

  return (
    <>
      <Toast toast={toast} />
      <AppShell
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setRunnerVisible(false);
          setActiveTab(tab);
        }}
        activeSession={activeSession}
        isViewingActiveRunner={isViewingRunner}
        onResumeActiveSession={() => setRunnerVisible(true)}
        workoutsSinceBackup={settings.workoutsSinceBackup}
        dismissedInstallBanner={settings.dismissedInstallBanner}
        onDismissInstallBanner={() =>
          updateAppSetting('dismissedInstallBanner', true)
        }
        onQuickBackup={handleQuickBackup}
      >
        {isViewingRunner && activeSession ? (
          <ActiveSessionView
            session={activeSession}
            presets={presets}
            allSessions={sessions}
            exercises={exercises}
            equipmentProfiles={equipmentProfiles}
            settings={settings}
            autoOpenAddGymPicker={autoOpenGymPicker}
            onConsumeAutoOpenPicker={() => setAutoOpenGymPicker(false)}
            onMinimize={() => setRunnerVisible(false)}
            onFinished={() => {
              setRunnerVisible(false);
              setActiveTab('history');
            }}
            onToast={showToast}
          />
        ) : activeTab === 'today' ? (
          <TodayView
            presets={presets}
            exercises={exercises}
            sessions={sessions}
            activeSession={activeSession}
            activeProfile={activeProfile}
            preferredUnit={settings.defaultUnit}
            userBodyweightLb={settings.userBodyweightLb}
            onStartPreset={handleStartPreset}
            onStartBlankGym={handleStartBlankGym}
            onStartQuickLog={handleStartQuickLog}
            onOpenProfiles={() => setProfilesModalOpen(true)}
            onResumeActive={() => setRunnerVisible(true)}
          />
        ) : activeTab === 'presets' ? (
          <PresetsView
            presets={presets}
            exercises={exercises}
            defaultUnit={settings.defaultUnit}
            onStartPreset={handleStartPreset}
            onToast={showToast}
          />
        ) : activeTab === 'gear' ? (
          <LibraryView exercises={exercises} onToast={showToast} />
        ) : activeTab === 'settings' ? (
          <SettingsView
            settings={settings}
            equipmentProfiles={equipmentProfiles}
            counts={{
              exercises: exercises.length,
              presets: presets.length,
              sessions: sessions.length,
            }}
            onToast={showToast}
          />
        ) : (
          <HistoryView
            sessions={sessions}
            exercises={exercises}
            preferredUnit={settings.defaultUnit}
            userBodyweightLb={settings.userBodyweightLb}
            onToast={showToast}
          />
        )}
      </AppShell>

      <EquipmentProfilesModal
        open={profilesModalOpen}
        profiles={equipmentProfiles}
        activeProfileId={settings.activeProfileId}
        onClose={() => setProfilesModalOpen(false)}
        onToast={showToast}
      />
    </>
  );
}
