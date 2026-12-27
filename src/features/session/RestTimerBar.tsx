import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, SkipForward, Timer } from 'lucide-react';
import { formatSecondsMMSS } from '../../utils/calculations';
import { triggerHaptic } from '../../utils/haptics';

export interface ActiveRestTimer {
  endTimeMs: number;
  totalSec: number;
  exerciseName: string;
}

interface RestTimerBarProps {
  timer: ActiveRestTimer | null;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  onAdjustSeconds: (deltaSec: number) => void;
  onDismiss: () => void;
}

function playRestCompleteChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Ignore audio block when browser restricts autoplay
  }
}

export function RestTimerBar({
  timer,
  soundEnabled,
  vibrationEnabled,
  onAdjustSeconds,
  onDismiss,
}: RestTimerBarProps) {
  const [remainingSec, setRemainingSec] = useState(0);
  const completedRef = useRef<number | null>(null);

  useEffect(() => {
    if (!timer) {
      setRemainingSec(0);
      return;
    }

    const sync = () => {
      const diffMs = timer.endTimeMs - Date.now();
      const nextSec = Math.max(0, Math.ceil(diffMs / 1000));
      setRemainingSec(nextSec);

      if (diffMs <= 0 && completedRef.current !== timer.endTimeMs) {
        completedRef.current = timer.endTimeMs;
        if (soundEnabled) playRestCompleteChime();
        if (vibrationEnabled) {
          triggerHaptic([120, 80, 120]);
        }
      }
    };

    sync();
    const interval = window.setInterval(sync, 250);
    const onVisibility = () => sync();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [timer, soundEnabled, vibrationEnabled]);

  if (!timer) return null;

  const isDone = remainingSec <= 0;
  const pct =
    timer.totalSec > 0
      ? Math.min(100, Math.max(0, ((timer.totalSec - remainingSec) / timer.totalSec) * 100))
      : 100;

  return (
    <div
      id="rest-timer-bar"
      role="region"
      aria-label="Rest Timer"
      className="fixed bottom-0 inset-x-0 z-40 px-3 pb-safe pt-2 bg-gradient-to-t from-obsidian-950 via-obsidian-950/95 to-transparent pointer-events-none"
    >
      <div
        className={`max-w-xl mx-auto pointer-events-auto rounded-2xl border shadow-2xl overflow-hidden transition-colors ${
          isDone
            ? 'bg-emeraldset-600/20 border-emeraldset-500/50 backdrop-blur-md'
            : 'bg-obsidian-850/95 border-cadence-500/35 backdrop-blur-md'
        }`}
      >
        <div className="h-1 bg-white/5 w-full">
          <div
            className={`h-full transition-all duration-300 ${
              isDone ? 'bg-emeraldset-400' : 'bg-cadence-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isDone
                  ? 'bg-emeraldset-500 text-obsidian-950'
                  : 'bg-cadence-500/15 text-cadence-400'
              }`}
            >
              <Timer className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span
                  id="rest-timer-countdown"
                  className={`font-mono text-xl font-bold tabular-nums leading-none ${
                    isDone ? 'text-emeraldset-400' : 'text-white'
                  }`}
                >
                  {isDone ? 'READY' : formatSecondsMMSS(remainingSec)}
                </span>
                <span className="text-[11px] font-medium text-slate-400 truncate">
                  {isDone ? 'Next set!' : timer.exerciseName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isDone && (
              <>
                <button
                  id="rest-timer-minus-15"
                  type="button"
                  onClick={() => onAdjustSeconds(-15)}
                  className="min-h-[44px] px-2.5 rounded-xl bg-obsidian-800 border border-white/10 text-xs font-bold text-slate-200 hover:bg-obsidian-700 inline-flex items-center gap-0.5"
                >
                  <Minus className="w-3 h-3" />
                  15s
                </button>
                <button
                  id="rest-timer-plus-15"
                  type="button"
                  onClick={() => onAdjustSeconds(15)}
                  className="min-h-[44px] px-2.5 rounded-xl bg-obsidian-800 border border-white/10 text-xs font-bold text-slate-200 hover:bg-obsidian-700 inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  15s
                </button>
              </>
            )}
            <button
              id="rest-timer-skip"
              type="button"
              onClick={onDismiss}
              className="min-h-[44px] px-3 rounded-xl bg-white/10 text-xs font-bold text-white hover:bg-white/15 inline-flex items-center gap-1"
            >
              <SkipForward className="w-3.5 h-3.5" />
              {isDone ? 'Done' : 'Skip'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
