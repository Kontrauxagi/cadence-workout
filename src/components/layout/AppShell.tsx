import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Download,
  Play,
  ShieldAlert,
  WifiOff,
  X,
} from 'lucide-react';
import type { NavTab, WorkoutSession } from '../../types/workout';
import {
  isIosSafariTab,
  requestPersistentStorage,
} from '../../utils/pwaGuard';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeSession?: WorkoutSession;
  isViewingActiveRunner: boolean;
  onResumeActiveSession: () => void;
  workoutsSinceBackup?: number;
  dismissedInstallBanner?: boolean;
  onDismissInstallBanner?: () => void;
  onQuickBackup?: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  activeSession,
  isViewingActiveRunner,
  onResumeActiveSession,
  workoutsSinceBackup = 0,
  dismissedInstallBanner = false,
  onDismissInstallBanner,
  onQuickBackup,
  children,
}: AppShellProps) {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showSafariInstall, setShowSafariInstall] = useState(false);

  useEffect(() => {
    requestPersistentStorage();
    if (isIosSafariTab() && !dismissedInstallBanner) {
      setShowSafariInstall(true);
    } else {
      setShowSafariInstall(false);
    }
  }, [dismissedInstallBanner]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!activeSession) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  const elapsedMinutes = activeSession
    ? Math.max(
        0,
        Math.floor((nowMs - new Date(activeSession.startedAt).getTime()) / 60000)
      )
    : 0;

  return (
    <div className="min-h-[100dvh] bg-obsidian-950 text-slate-100 flex flex-col">
      {isOffline && (
        <div
          id="offline-status-banner"
          className="bg-obsidian-800 border-b border-white/10 px-4 py-2 pt-safe text-xs font-semibold text-cadence-400 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode — All workouts saved locally to device</span>
        </div>
      )}

      {showSafariInstall && !isViewingActiveRunner && (
        <div
          id="safari-install-banner"
          className="bg-obsidian-900 border-b border-cadence-500/25 px-4 py-2.5 pt-safe"
        >
          <div className="max-w-xl mx-auto flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
              <ShieldAlert className="w-4 h-4 text-cadence-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Add to Home Screen</strong> before
                logging: Safari clears regular tab storage after 7 days of
                inactivity.
              </span>
            </div>
            <button
              type="button"
              aria-label="Dismiss install reminder"
              onClick={() => {
                setShowSafariInstall(false);
                onDismissInstallBanner?.();
              }}
              className="min-h-[36px] min-w-[36px] -mr-2 -mt-1 flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {!isViewingActiveRunner && workoutsSinceBackup >= 7 && onQuickBackup && (
        <div
          id="backup-reminder-banner"
          className="px-4 pt-3 max-w-xl mx-auto w-full"
        >
          <button
            type="button"
            onClick={onQuickBackup}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-2xl bg-cadence-500/12 border border-cadence-500/35 flex items-center justify-between gap-3 text-left hover:bg-cadence-500/18 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Download className="w-4 h-4 text-cadence-400 shrink-0" />
              <span className="text-xs font-semibold text-slate-100 truncate">
                {workoutsSinceBackup} workouts since last backup — tap to save JSON
              </span>
            </div>
            <span className="text-xs font-bold text-cadence-400 shrink-0">
              Backup
            </span>
          </button>
        </div>
      )}

      {activeSession && !isViewingActiveRunner && (
        <div className="sticky top-0 z-20 px-4 pt-3 pb-1 bg-obsidian-950/90 backdrop-blur-md">
          <button
            id="sticky-resume-workout-banner"
            type="button"
            onClick={onResumeActiveSession}
            className="max-w-xl mx-auto w-full min-h-[52px] px-4 py-2.5 rounded-2xl bg-emeraldset-500/15 border border-emeraldset-500/40 text-left flex items-center justify-between gap-3 hover:bg-emeraldset-500/20 active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emeraldset-500 text-obsidian-950 flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 fill-current" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-emeraldset-400 truncate">
                  Resume Active Workout
                </p>
                <p className="text-xs text-slate-300 truncate">
                  {activeSession.title} • Started{' '}
                  {elapsedMinutes === 0
                    ? 'just now'
                    : `${elapsedMinutes} min ago`}
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-emeraldset-400 shrink-0" />
          </button>
        </div>
      )}

      <main
        className={`flex-1 w-full max-w-xl mx-auto px-4 ${
          isOffline || showSafariInstall ? 'pt-3' : 'pt-4 pt-safe'
        } ${isViewingActiveRunner ? 'pb-36' : 'pb-28'}`}
      >
        {children}
      </main>

      {!isViewingActiveRunner && (
        <BottomNav
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          hasActiveSession={Boolean(activeSession)}
        />
      )}
    </div>
  );
}
