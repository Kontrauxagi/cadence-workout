import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_GEMINI_MODEL, db, updateAppSetting } from './db/database';
import { ensureDatabaseSeeded, getActiveEquipmentProfile } from './db/seed';
import type {
  AppSettingsSnapshot,
  Exercise,
  NavTab,
  ScannedMachineProfile,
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
import { MachineSetupBasicsModal } from './features/library/MachineSetupBasicsModal';
import { HistoryView } from './features/history/HistoryView';
import { SettingsView } from './features/settings/SettingsView';
import { EquipmentProfilesModal } from './features/settings/EquipmentProfilesModal';
import { ScanMachineModal } from './features/scanner/ScanMachineModal';
import { PendingScansModal } from './features/scanner/PendingScansModal';
import {
  addExerciseToSession,
  startBlankGymSession,
  startQuickLogSession,
  startSessionFromPreset,
} from './features/session/sessionActions';

const RUNNER_FLAG_KEY = 'cadence_viewing_runner';

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [profilesModalOpen, setProfilesModalOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerDefaultExerciseId, setScannerDefaultExerciseId] = useState<
    string | undefined
  >(undefined);
  const [pendingModalOpen, setPendingModalOpen] = useState(false);
  const [setupBasicsOpen, setSetupBasicsOpen] = useState(false);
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
  const machineProfiles =
    useLiveQuery(() => db.machineProfiles.toArray(), []) ?? [];
  const pendingScans =
    useLiveQuery(() => db.pendingScans.toArray(), []) ?? [];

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
      geminiApiKey:
        typeof map.get('geminiApiKey') === 'string' &&
        (map.get('geminiApiKey') as string).trim().length > 0
          ? (map.get('geminiApiKey') as string)
          : undefined,
      geminiModel:
        typeof map.get('geminiModel') === 'string' &&
        (map.get('geminiModel') as string).trim().length > 0
          ? (map.get('geminiModel') as string)
          : DEFAULT_GEMINI_MODEL,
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

  const openScanner = useCallback((defaultExerciseId?: string) => {
    setScannerDefaultExerciseId(defaultExerciseId);
    setScannerOpen(true);
  }, []);

  const handleSavedMachineProfile = useCallback(
    async (profile: ScannedMachineProfile, exercise: Exercise) => {
      if (viewingRunner && activeSession) {
        const alreadyInSession = activeSession.blocks.some(
          (b) => b.exerciseId === exercise.id
        );
        if (!alreadyInSession) {
          await addExerciseToSession(
            activeSession,
            exercise,
            settings.defaultUnit,
            settings.userBodyweightLb
          );
          const refreshed = await db.sessions.get(activeSession.id);
          if (refreshed) {
            const updatedBlocks = refreshed.blocks.map((b) =>
              b.exerciseId === exercise.id
                ? { ...b, machineProfileId: profile.id }
                : b
            );
            await db.sessions.put({ ...refreshed, blocks: updatedBlocks });
          }
          showToast(`Saved & added ${exercise.name} to workout`);
          return;
        }
      }
      showToast(`Saved ${profile.nickname || profile.detectedName} to My Gym`);
    },
    [
      viewingRunner,
      activeSession,
      settings.defaultUnit,
      settings.userBodyweightLb,
      showToast,
    ]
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
            machineProfiles={machineProfiles}
            settings={settings}
            autoOpenAddGymPicker={autoOpenGymPicker}
            onConsumeAutoOpenPicker={() => setAutoOpenGymPicker(false)}
            onOpenScanner={openScanner}
            onOpenSetupBasics={() => setSetupBasicsOpen(true)}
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
            pendingScans={pendingScans}
            preferredUnit={settings.defaultUnit}
            userBodyweightLb={settings.userBodyweightLb}
            onStartPreset={handleStartPreset}
            onStartBlankGym={handleStartBlankGym}
            onStartQuickLog={handleStartQuickLog}
            onOpenProfiles={() => setProfilesModalOpen(true)}
            onOpenPendingScans={() => setPendingModalOpen(true)}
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
          <LibraryView
            exercises={exercises}
            machineProfiles={machineProfiles}
            pendingScans={pendingScans}
            onOpenScanner={openScanner}
            onOpenPendingScans={() => setPendingModalOpen(true)}
            onOpenSetupBasics={() => setSetupBasicsOpen(true)}
            onToast={showToast}
          />
        ) : activeTab === 'settings' ? (
          <SettingsView
            settings={settings}
            equipmentProfiles={equipmentProfiles}
            counts={{
              exercises: exercises.length,
              presets: presets.length,
              sessions: sessions.length,
              machineProfiles: machineProfiles.length,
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

      <ScanMachineModal
        open={scannerOpen}
        onClose={() => {
          setScannerOpen(false);
          setScannerDefaultExerciseId(undefined);
        }}
        exercises={exercises}
        settings={settings}
        defaultExerciseId={scannerDefaultExerciseId}
        onGoToSettings={() => {
          setRunnerVisible(false);
          setActiveTab('settings');
        }}
        onSavedProfile={handleSavedMachineProfile}
        onToast={showToast}
      />

      <PendingScansModal
        open={pendingModalOpen}
        onClose={() => setPendingModalOpen(false)}
        pendingScans={pendingScans}
        exercises={exercises}
        settings={settings}
        onGoToSettings={() => {
          setRunnerVisible(false);
          setActiveTab('settings');
        }}
        onSavedProfile={handleSavedMachineProfile}
        onToast={showToast}
      />

      <MachineSetupBasicsModal
        open={setupBasicsOpen}
        onClose={() => setSetupBasicsOpen(false)}
      />
    </>
  );
}
