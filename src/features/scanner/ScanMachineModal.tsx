import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Clock,
  Crop,
  ImagePlus,
  KeyRound,
  Loader2,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { db } from '../../db/database';
import type {
  AppSettingsSnapshot,
  Exercise,
  PendingMachineScan,
  ScannedMachineProfile,
} from '../../types/workout';
import { generateId } from '../../utils/calculations';
import {
  compressImageFile,
  cropImageDataUrl,
  type CropRectPct,
} from '../../utils/imageProcessor';
import {
  analyzeMachinePhoto,
  type VisionScanResult,
} from '../../services/visionScanner';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { ScanResultReview } from './ScanResultReview';

interface ScanMachineModalProps {
  open: boolean;
  onClose: () => void;
  exercises: Exercise[];
  settings: AppSettingsSnapshot;
  defaultExerciseId?: string;
  onGoToSettings: () => void;
  onSavedProfile: (profile: ScannedMachineProfile, exercise: Exercise) => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

const FULL_CROP: CropRectPct = { x: 0, y: 0, width: 100, height: 100 };

export function ScanMachineModal({
  open,
  onClose,
  exercises,
  settings,
  defaultExerciseId,
  onGoToSettings,
  onSavedProfile,
  onToast,
}: ScanMachineModalProps) {
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<'capture' | 'preview' | 'review'>('capture');
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [croppedDataUrl, setCroppedDataUrl] = useState<string | null>(null);
  const [showCrop, setShowCrop] = useState(false);
  const [cropTop, setCropTop] = useState(0);
  const [cropBottom, setCropBottom] = useState(0);
  const [cropLeft, setCropLeft] = useState(0);
  const [cropRight, setCropRight] = useState(0);
  const [userNote, setUserNote] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [visionResult, setVisionResult] = useState<VisionScanResult | null>(null);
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

  const resetState = () => {
    setStep('capture');
    setImageDataUrl(null);
    setCroppedDataUrl(null);
    setShowCrop(false);
    setCropTop(0);
    setCropBottom(0);
    setCropLeft(0);
    setCropRight(0);
    setUserNote('');
    setAnalyzing(false);
    setErrorText(null);
    setVisionResult(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorText(null);
    try {
      const compressed = await compressImageFile(file, {
        maxEdge: 1024,
        quality: 0.75,
      });
      setImageDataUrl(compressed.dataUrl);
      setCroppedDataUrl(compressed.dataUrl);
      setCropTop(0);
      setCropBottom(0);
      setCropLeft(0);
      setCropRight(0);
      setShowCrop(false);
      setStep('preview');
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Unable to process image.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const getCurrentCropRect = (): CropRectPct => ({
    x: cropLeft,
    y: cropTop,
    width: Math.max(20, 100 - cropLeft - cropRight),
    height: Math.max(20, 100 - cropTop - cropBottom),
  });

  const getFinalImageDataUrl = async (): Promise<string> => {
    if (!imageDataUrl) throw new Error('No photo captured yet.');
    const hasCrop = cropTop > 0 || cropBottom > 0 || cropLeft > 0 || cropRight > 0;
    if (!hasCrop) return croppedDataUrl ?? imageDataUrl;
    const cropped = await cropImageDataUrl(imageDataUrl, getCurrentCropRect(), 1024, 0.75);
    setCroppedDataUrl(cropped.dataUrl);
    return cropped.dataUrl;
  };

  const handleSaveForLater = async () => {
    try {
      const finalUrl = await getFinalImageDataUrl();
      const pending: PendingMachineScan = {
        id: generateId('scan'),
        imageDataUrl: finalUrl,
        userNote: userNote.trim() || undefined,
        linkedExerciseId: defaultExerciseId,
        createdAt: new Date().toISOString(),
        status: 'queued',
      };
      await db.pendingScans.put(pending);
      onToast('Photo saved offline — ready to analyze later', 'info');
      handleClose();
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Failed to save photo offline.'
      );
    }
  };

  const handleAnalyzeNow = async () => {
    if (!settings.geminiApiKey) {
      onToast('Paste a Gemini API key in Settings first', 'info');
      return;
    }
    setAnalyzing(true);
    setErrorText(null);
    try {
      const finalUrl = await getFinalImageDataUrl();
      const result = await analyzeMachinePhoto({
        imageDataUrl: finalUrl,
        apiKey: settings.geminiApiKey,
        model: settings.geminiModel,
        userNote: userNote.trim() || undefined,
      });
      setVisionResult(result);
      setStep('review');
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Vision analysis failed. You can save the photo for later.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const hasApiKey = Boolean(settings.geminiApiKey);
  const canAnalyzeNow = isOnline && hasApiKey;
  const activeCropRect = showCrop ? getCurrentCropRect() : FULL_CROP;

  return (
    <Modal
      id="scan-machine-modal"
      open={open}
      onClose={handleClose}
      title={
        step === 'review'
          ? 'Review Machine Guide'
          : step === 'preview'
          ? 'Crop & Confirm Photo'
          : 'Scan Machine'
      }
      subtitle={
        step === 'review'
          ? 'Check the breakdown, add your personal knob numbers, and save offline forever.'
          : 'Snap the whole machine or its side instructional placard.'
      }
    >
      {step === 'capture' && (
        <div className="space-y-4">
          {!isOnline && (
            <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 flex items-center gap-2.5 text-xs text-cadence-300">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                You&apos;re offline — photos you snap will queue safely in
                IndexedDB for later analysis.
              </span>
            </div>
          )}

          {!hasApiKey && (
            <div className="p-3.5 rounded-2xl bg-cadence-500/10 border border-cadence-500/35 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-slate-200 leading-relaxed">
                <KeyRound className="w-4 h-4 text-cadence-400 shrink-0 mt-0.5" />
                <span>
                  No Gemini API key saved yet. You can still snap &amp; queue
                  photos offline now, then add your key in Settings.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onGoToSettings();
                }}
                className="text-xs font-bold text-cadence-400 whitespace-nowrap hover:underline"
              >
                Settings →
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 pt-1">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="min-h-[120px] rounded-3xl bg-cadence-500/12 border-2 border-dashed border-cadence-500/45 hover:bg-cadence-500/18 flex flex-col items-center justify-center gap-2 text-cadence-300 transition-colors"
            >
              <Camera className="w-8 h-8" />
              <span className="text-base font-bold text-white">Take Photo</span>
              <span className="text-xs text-slate-400">
                Opens rear camera (compressed locally)
              </span>
            </button>

            <button
              type="button"
              onClick={() => galleryRef.current?.click()}
              className="min-h-[52px] rounded-2xl bg-obsidian-900 border border-white/10 hover:bg-obsidian-800 flex items-center justify-center gap-2 text-sm font-semibold text-slate-200"
            >
              <ImagePlus className="w-4 h-4 text-cadence-400" />
              <span>Choose Existing Photo</span>
            </button>
          </div>

          <input
            ref={cameraRef}
            id="scan-camera-input"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelected}
            className="hidden"
          />
          <input
            ref={galleryRef}
            id="scan-gallery-input"
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            className="hidden"
          />

          {errorText && (
            <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
              {errorText}
            </p>
          )}
        </div>
      )}

      {step === 'preview' && imageDataUrl && (
        <div className="space-y-4">
          {/* Preview with visual crop overlay */}
          <div className="relative rounded-2xl overflow-hidden bg-obsidian-950 border border-white/10">
            <img
              src={imageDataUrl}
              alt="Captured gym machine preview"
              className="w-full max-h-64 object-contain mx-auto block"
            />
            {showCrop && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
              >
                <div
                  className="absolute border-2 border-cadence-400 shadow-[0_0_0_9999px_rgba(0,0,0,0.62)]"
                  style={{
                    left: `${activeCropRect.x}%`,
                    top: `${activeCropRect.y}%`,
                    width: `${activeCropRect.width}%`,
                    height: `${activeCropRect.height}%`,
                  }}
                />
              </div>
            )}
          </div>

          {/* Optional Privacy Crop Toggle & Sliders */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                id="scan-crop-toggle"
                type="button"
                onClick={() => setShowCrop((v) => !v)}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${
                  showCrop
                    ? 'bg-cadence-500 text-obsidian-950 border-cadence-500'
                    : 'bg-obsidian-900 border-white/10 text-slate-200'
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                <span>{showCrop ? 'Hide Privacy Crop' : 'Crop Bystanders'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCropTop(0);
                  setCropBottom(0);
                  setCropLeft(0);
                  setCropRight(0);
                }}
                className="text-xs font-semibold text-slate-400 hover:text-white"
              >
                Reset Crop
              </button>
            </div>

            {showCrop && (
              <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 grid grid-cols-2 gap-3 text-[11px] text-slate-300">
                <label className="space-y-1">
                  <span>Top ({cropTop}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={cropTop}
                    onChange={(e) => setCropTop(Number(e.target.value))}
                    className="w-full accent-lime-400"
                  />
                </label>
                <label className="space-y-1">
                  <span>Bottom ({cropBottom}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={cropBottom}
                    onChange={(e) => setCropBottom(Number(e.target.value))}
                    className="w-full accent-lime-400"
                  />
                </label>
                <label className="space-y-1">
                  <span>Left ({cropLeft}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={cropLeft}
                    onChange={(e) => setCropLeft(Number(e.target.value))}
                    className="w-full accent-lime-400"
                  />
                </label>
                <label className="space-y-1">
                  <span>Right ({cropRight}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={cropRight}
                    onChange={(e) => setCropRight(Number(e.target.value))}
                    className="w-full accent-lime-400"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Optional context note */}
          <div>
            <label
              htmlFor="scan-user-note-input"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Optional Note (helps AI &amp; your queue)
            </label>
            <input
              id="scan-user-note-input"
              type="text"
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
              placeholder='e.g., "Weird back extension near cables"'
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cadence-500/60"
            />
          </div>

          {errorText && (
            <p className="text-xs text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl p-3">
              {errorText}
            </p>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 pt-1">
            {canAnalyzeNow ? (
              <>
                <Button
                  id="scan-analyze-now-btn"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={analyzing}
                  onClick={handleAnalyzeNow}
                >
                  {analyzing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {analyzing ? 'Analyzing Machine...' : 'Analyze Machine Now'}
                  </span>
                </Button>
                <Button
                  id="scan-save-later-btn"
                  variant="secondary"
                  fullWidth
                  disabled={analyzing}
                  onClick={handleSaveForLater}
                >
                  <Clock className="w-4 h-4" />
                  <span>Save Photo for Later</span>
                </Button>
              </>
            ) : (
              <>
                <Button
                  id="scan-save-later-btn"
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleSaveForLater}
                >
                  <Clock className="w-4 h-4" />
                  <span>Save Photo for Later</span>
                </Button>
                {!hasApiKey && (
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => {
                      handleClose();
                      onGoToSettings();
                    }}
                  >
                    <KeyRound className="w-4 h-4 text-cadence-400" />
                    <span>Add Gemini API Key in Settings</span>
                  </Button>
                )}
              </>
            )}

            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={resetState}
            >
              Retake Photo
            </Button>
          </div>
        </div>
      )}

      {step === 'review' && visionResult && (croppedDataUrl || imageDataUrl) && (
        <ScanResultReview
          imageDataUrl={(croppedDataUrl ?? imageDataUrl)!}
          initialResult={visionResult}
          initialNickname={userNote}
          exercises={exercises}
          defaultExerciseId={defaultExerciseId}
          onBack={() => setStep('preview')}
          onToast={onToast}
          onSaved={(profile, exercise) => {
            onSavedProfile(profile, exercise);
            handleClose();
          }}
        />
      )}
    </Modal>
  );
}
