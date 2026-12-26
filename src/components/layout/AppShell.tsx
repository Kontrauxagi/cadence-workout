import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Play, WifiOff } from 'lucide-react';
import type { NavTab, WorkoutSession } from '../../types/workout';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeSession?: WorkoutSession;
  isViewingActiveRunner: boolean;
  onResumeActiveSession: () => void;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onSelectTab,
  activeSession,
  isViewingActiveRunner,
  onResumeActiveSession,
  children,
}: AppShellProps) {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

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
          className="bg-obsidian-800 border-b border-white/10 px-4 py-2 pt-safe text-xs font-semibold text-amberfit-400 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode — All workouts saved locally to device</span>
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
        className={`flex-1 w-full max-w-xl mx-auto px-4 pt-4 ${
          isViewingActiveRunner ? 'pb-36' : 'pb-28'
        }`}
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
