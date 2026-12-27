import { useEffect, useState } from 'react';
import { Camera, WifiOff } from 'lucide-react';
import type { PendingMachineScan } from '../../types/workout';

interface PendingScansBannerProps {
  pendingScans: PendingMachineScan[];
  onOpenQueue: () => void;
}

export function PendingScansBanner({
  pendingScans,
  onOpenQueue,
}: PendingScansBannerProps) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  if (pendingScans.length === 0) return null;
  const count = pendingScans.length;
  const plural = count === 1 ? 'photo' : 'photos';

  return (
    <button
      id="pending-scans-banner"
      type="button"
      onClick={onOpenQueue}
      className={`w-full min-h-[52px] px-4 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${
        isOnline
          ? 'bg-cadence-500/12 border-cadence-500/40 hover:bg-cadence-500/18'
          : 'bg-obsidian-900 border-white/10 hover:bg-obsidian-800'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isOnline ? (
          <Camera className="w-4 h-4 text-cadence-400 shrink-0" />
        ) : (
          <WifiOff className="w-4 h-4 text-slate-400 shrink-0" />
        )}
        <p className="text-xs font-semibold text-slate-100 leading-snug">
          {isOnline
            ? `You have ${count} saved machine ${plural} ready to analyze`
            : `${count} saved machine ${plural} queued offline`}
        </p>
      </div>
      <span
        id="pending-scans-analyze-btn"
        className={`text-xs font-bold shrink-0 ${
          isOnline ? 'text-cadence-400' : 'text-slate-400'
        }`}
      >
        {isOnline ? 'Analyze Now' : 'View Queue'}
      </span>
    </button>
  );
}
