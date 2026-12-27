import { useState } from 'react';
import { KeyRound, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  AppSettingsSnapshot,
  Exercise,
  PendingMachineScan,
  ScannedMachineProfile,
} from '../../types/workout';
import {
  analyzeMachinePhoto,
  type VisionScanResult,
} from '../../services/visionScanner';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { ScanResultReview } from './ScanResultReview';

interface PendingScansModalProps {
  open: boolean;
  onClose: () => void;
  pendingScans: PendingMachineScan[];
  exercises: Exercise[];
  settings: AppSettingsSnapshot;
  onGoToSettings: () => void;
  onSavedProfile: (profile: ScannedMachineProfile, exercise: Exercise) => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function PendingScansModal({
  open,
  onClose,
  pendingScans,
  exercises,
  settings,
  onGoToSettings,
  onSavedProfile,
  onToast,
}: PendingScansModalProps) {
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<{
    scan: PendingMachineScan;
    result: VisionScanResult;
  } | null>(null);

  const handleAnalyzeScan = async (scan: PendingMachineScan) => {
    if (!settings.geminiApiKey) {
      onToast('Add your Gemini API key in Settings first', 'info');
      return;
    }
    setAnalyzingId(scan.id);
    await db.pendingScans.update(scan.id, {
      status: 'analyzing',
      errorMessage: undefined,
    });
    try {
      const result = await analyzeMachinePhoto({
        imageDataUrl: scan.imageDataUrl,
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        userNote: scan.userNote,
      });
      await db.pendingScans.update(scan.id, { status: 'queued' });
      setReviewing({ scan, result });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to analyze photo.';
      await db.pendingScans.update(scan.id, {
        status: 'failed',
        errorMessage: msg,
      });
      onToast(msg, 'error');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    await db.pendingScans.delete(id);
    onToast('Queued photo removed');
  };

  return (
    <Modal
      id="pending-scans-modal"
      open={open}
      onClose={() => {
        setReviewing(null);
        onClose();
      }}
      title={reviewing ? 'Review Machine Guide' : 'Queued Machine Photos'}
      subtitle={
        reviewing
          ? 'Verify knob settings and save offline forever.'
          : `${pendingScans.length} saved offline in IndexedDB.`
      }
    >
      {reviewing ? (
        <ScanResultReview
          imageDataUrl={reviewing.scan.imageDataUrl}
          initialResult={reviewing.result}
          initialNickname={reviewing.scan.userNote}
          exercises={exercises}
          pendingScanId={reviewing.scan.id}
          defaultExerciseId={reviewing.scan.linkedExerciseId}
          onBack={() => setReviewing(null)}
          onToast={onToast}
          onSaved={(profile, exercise) => {
            setReviewing(null);
            onSavedProfile(profile, exercise);
            if (pendingScans.length <= 1) onClose();
          }}
        />
      ) : (
        <div className="space-y-3">
          {!settings.geminiApiKey && (
            <div className="p-3 rounded-2xl bg-cadence-500/10 border border-cadence-500/35 flex items-center justify-between gap-2 text-xs text-slate-200">
              <span className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-cadence-400 shrink-0" />
                Add a Gemini API key to analyze queued photos.
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToSettings();
                }}
                className="font-bold text-cadence-400 whitespace-nowrap"
              >
                Settings →
              </button>
            </div>
          )}

          {pendingScans.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">
              All queued photos have been analyzed or removed.
            </p>
          ) : (
            pendingScans.map((scan) => {
              const busy = analyzingId === scan.id;
              return (
                <div
                  key={scan.id}
                  data-pending-scan-id={scan.id}
                  className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2.5"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={scan.imageDataUrl}
                      alt={scan.userNote || 'Queued gym machine'}
                      className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-bold text-white truncate">
                        {scan.userNote || 'Unnamed Machine Photo'}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400">
                        {new Date(scan.createdAt).toLocaleString()}
                      </p>
                      {scan.errorMessage && (
                        <p className="text-[11px] text-red-300 leading-snug">
                          {scan.errorMessage}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busy || !settings.geminiApiKey}
                      onClick={() => handleAnalyzeScan(scan)}
                      className="flex-1"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {busy
                          ? 'Analyzing...'
                          : scan.status === 'failed'
                          ? 'Retry Analyze'
                          : 'Analyze Now'}
                      </span>
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      aria-label="Delete queued photo"
                      onClick={() => handleDelete(scan.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </Modal>
  );
}
