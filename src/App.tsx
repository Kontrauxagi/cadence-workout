import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/database';
import { ensureDatabaseSeeded } from './db/seed';
import type {
  AppSettingsSnapshot,
  NavTab,
  WorkoutPreset,
} from './types/workout';
import { AppShell } from './components/layout/AppShell';
import { Toast, type ToastState } from './components/ui/Toast';
import { TodayView } from './features/today/TodayView';
import { ActiveSessionView } from './features/session/ActiveSessionView';
import { PresetsView } from './features/presets/PresetsView';
import { LibraryView } from './features/library/LibraryView';
import { HistoryView } from './features/history/HistoryView';
import { SettingsView } from './features/settings/SettingsView';
import {
  startBlankGymSession,
  startSessionFromPreset,
} from './features/session/sessionActions';

const RUNNER_FLAG_KEY = 'ironlog_viewing_runner';

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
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

  const settings = useMemo<AppSettingsSnapshot>(() => {
    const map = new Map(settingRows.map((r) => [r.key, r.value]));
    return {
      defaultUnit: map.get('defaultUnit') === 'kg' ? 'kg' : 'lb',
      restTimerSound: map.get('restTimerSound') !== false,
      restTimerVibration: map.get('restTimerVibration') !== false,
      lastBackupAt:
        typeof map.get('lastBackupAt') === 'string'
          ? (map.get('lastBackupAt') as string)
          : undefined,
    };
  }, [settingRows]);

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
    await startSessionFromPreset(preset, exerciseMap, settings.defaultUnit);
    setRunnerVisible(true);
    showToast(`Started ${preset.name}`);
  };

  const handleStartBlankGym = async () => {
    if (activeSession) {
      setRunnerVisible(true);
      showToast('Resumed your active workout in progress', 'info');
      return;
    }
    await startBlankGymSession();
    setAutoOpenGymPicker(true);
    setRunnerVisible(true);
  };

  if (!ready) {
    return (
      <div className="min-h-[100dvh] bg-obsidian-950 flex items-center justify-center text-slate-400 text-sm">
        Initializing offline workout database...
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
      >
        {isViewingRunner && activeSession ? (
          <ActiveSessionView
            session={activeSession}
            allSessions={sessions}
            exercises={exercises}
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
            preferredUnit={settings.defaultUnit}
            onStartPreset={handleStartPreset}
            onStartBlankGym={handleStartBlankGym}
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
            onToast={showToast}
          />
        )}
      </AppShell>
    </>
  );
}
