import { useMemo, useState } from 'react';
import { Award, Check, Copy, Download, Pencil, Trash2 } from 'lucide-react';
import { db } from '../../db/database';
import type {
  Exercise,
  SetLog,
  WeightUnit,
  WorkoutSession,
} from '../../types/workout';
import {
  calculateSessionStats,
  calculateSetVolume,
  detectSessionPRs,
} from '../../utils/calculations';
import {
  formatSessionMarkdown,
  generateSessionsCSV,
  triggerFileDownload,
} from '../../utils/exporters';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';

interface SessionDetailModalProps {
  session: WorkoutSession | null;
  allSessions: WorkoutSession[];
  exerciseMap: Map<string, Exercise>;
  preferredUnit: WeightUnit;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function SessionDetailModal({
  session,
  allSessions,
  exerciseMap,
  preferredUnit,
  onClose,
  onToast,
}: SessionDetailModalProps) {
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);

  const stats = useMemo(
    () =>
      session
        ? calculateSessionStats(session, exerciseMap, preferredUnit)
        : null,
    [session, exerciseMap, preferredUnit]
  );

  const prs = useMemo(
    () =>
      session ? detectSessionPRs(session, allSessions, exerciseMap) : [],
    [session, allSessions, exerciseMap]
  );

  const markdown = useMemo(
    () =>
      session
        ? formatSessionMarkdown(session, exerciseMap, preferredUnit)
        : '',
    [session, exerciseMap, preferredUnit]
  );

  if (!session || !stats) return null;

  const sortedBlocks = [...session.blocks].sort((a, b) => a.order - b.order);

  const handleUpdateSet = async (setId: string, patch: Partial<SetLog>) => {
    const next: WorkoutSession = {
      ...session,
      sets: session.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
    };
    await db.sessions.put(next);
  };

  const handleUpdateNotes = async (sessionNotes: string) => {
    await db.sessions.put({
      ...session,
      sessionNotes: sessionNotes || undefined,
    });
  };

  const handleDelete = async () => {
    await db.sessions.delete(session.id);
    onToast('Workout deleted from History');
    setEditing(false);
    onClose();
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      onToast('Session Markdown copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Clipboard unavailable; see Markdown preview below', 'error');
    }
  };

  const handleDownloadCSV = () => {
    const csv = generateSessionsCSV([session], exerciseMap);
    triggerFileDownload(
      csv,
      `ironlog-session-${session.dateISO}.csv`,
      'text/csv;charset=utf-8'
    );
    onToast('Session CSV downloaded');
  };

  return (
    <Modal
      id="session-detail-modal"
      open={Boolean(session)}
      onClose={() => {
        setEditing(false);
        onClose();
      }}
      title={session.title}
      subtitle={`${session.dateISO} • ${session.location.toUpperCase()}`}
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            id="detail-copy-markdown-btn"
            variant="primary"
            size="sm"
            onClick={handleCopyMarkdown}
            className="flex-1"
          >
            {copied ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
          </Button>
          <Button
            id="detail-download-csv-btn"
            variant="secondary"
            size="sm"
            onClick={handleDownloadCSV}
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </Button>
          <Button
            id="detail-toggle-edit-btn"
            variant="secondary"
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            <Pencil className="w-4 h-4" />
            <span>{editing ? 'Done' : 'Edit'}</span>
          </Button>
          <Button
            id="detail-delete-session-btn"
            variant="danger"
            size="sm"
            onClick={handleDelete}
            aria-label="Delete session"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Top Metrics */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-center">
            <p className="text-[11px] uppercase font-bold text-slate-400">Sets</p>
            <p className="font-mono text-lg font-bold text-white tabular-nums">
              {stats.completedWorkingSets}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-center">
            <p className="text-[11px] uppercase font-bold text-slate-400">Reps</p>
            <p className="font-mono text-lg font-bold text-white tabular-nums">
              {stats.totalReps}
            </p>
          </div>
          <div className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-center">
            <p className="text-[11px] uppercase font-bold text-slate-400">
              Volume
            </p>
            <p className="font-mono text-base font-bold text-emeraldset-400 tabular-nums">
              {stats.totalVolume.toLocaleString()} {stats.volumeUnit}
            </p>
          </div>
        </div>

        {prs.length > 0 && (
          <div className="p-3 rounded-2xl bg-amberfit-500/10 border border-amberfit-500/30 space-y-1">
            <p className="text-xs font-bold text-amberfit-400 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              Personal Records Achieved
            </p>
            {prs.map((pr) => (
              <p
                key={`${pr.exerciseId}-${pr.type}`}
                className="text-xs text-slate-200 flex justify-between"
              >
                <span>{pr.exerciseName}</span>
                <span className="font-mono font-bold text-amberfit-400">
                  {pr.valueLabel}
                </span>
              </p>
            ))}
          </div>
        )}

        {/* Set-by-set Breakdown */}
        <div className="space-y-3">
          {sortedBlocks.map((block) => {
            const ex = exerciseMap.get(block.exerciseId);
            const swappedFrom = block.swappedFromExerciseId
              ? exerciseMap.get(block.swappedFromExerciseId)
              : undefined;
            const sets = session.sets.filter(
              (s) => s.sessionExerciseId === block.id
            );

            return (
              <div
                key={block.id}
                className="p-3.5 rounded-2xl bg-obsidian-950 border border-white/10 space-y-2"
              >
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {ex?.name ?? block.exerciseId}
                  </h3>
                  {swappedFrom && (
                    <p className="text-[11px] text-amberfit-400">
                      Swapped from {swappedFrom.name}
                    </p>
                  )}
                  {block.machineSettingNote && (
                    <p className="text-xs text-slate-400 mt-0.5">
                      Setup: {block.machineSettingNote}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  {sets.map((s) => {
                    if (ex?.isCardio) {
                      const mins =
                        s.durationSec !== undefined
                          ? Math.round((s.durationSec / 60) * 10) / 10
                          : 0;
                      return (
                        <div
                          key={s.id}
                          className="text-xs font-mono text-slate-200 flex flex-wrap items-center gap-x-3 gap-y-1 bg-obsidian-900 rounded-xl px-3 py-2"
                        >
                          <span>{mins} min</span>
                          {s.speed !== undefined && <span>Speed {s.speed}</span>}
                          {s.inclinePct !== undefined && (
                            <span>Incline {s.inclinePct}%</span>
                          )}
                          {s.distance !== undefined && (
                            <span>Dist {s.distance}</span>
                          )}
                        </div>
                      );
                    }

                    const vol = calculateSetVolume(
                      s,
                      ex?.loadMode ?? 'bilateral_single',
                      false
                    );

                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 text-xs bg-obsidian-900 rounded-xl px-3 py-2"
                      >
                        <span className="font-mono font-bold text-slate-400 w-10">
                          #{s.setNumber}
                          {s.side !== 'both' ? s.side : ''}
                        </span>
                        {editing ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="number"
                              inputMode="decimal"
                              step="0.5"
                              value={s.weight ?? ''}
                              onChange={(e) =>
                                handleUpdateSet(s.id, {
                                  weight:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                })
                              }
                              aria-label="Edit weight"
                              className="w-20 min-h-[36px] px-2 rounded-lg bg-obsidian-950 border border-white/10 font-mono text-white text-center"
                            />
                            <span className="text-slate-400">{s.unit} ×</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              value={s.reps ?? ''}
                              onChange={(e) =>
                                handleUpdateSet(s.id, {
                                  reps:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                })
                              }
                              aria-label="Edit reps"
                              className="w-16 min-h-[36px] px-2 rounded-lg bg-obsidian-950 border border-white/10 font-mono text-white text-center"
                            />
                          </div>
                        ) : (
                          <span className="font-mono text-slate-100 flex-1">
                            {s.weight ?? 0} {s.unit} × {s.reps ?? 0} reps
                          </span>
                        )}
                        <span className="font-mono text-emeraldset-400 tabular-nums shrink-0">
                          {vol} {s.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Session Notes */}
        {editing ? (
          <div>
            <label
              htmlFor="detail-edit-notes"
              className="block text-xs font-semibold text-slate-300 mb-1"
            >
              Session Notes
            </label>
            <textarea
              id="detail-edit-notes"
              rows={2}
              value={session.sessionNotes ?? ''}
              onChange={(e) => handleUpdateNotes(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-obsidian-950 border border-white/10 text-sm text-white"
            />
          </div>
        ) : (
          session.sessionNotes && (
            <p className="text-xs text-slate-300 bg-obsidian-950 border border-white/10 rounded-xl p-3">
              <span className="font-bold text-slate-200">Notes:</span>{' '}
              {session.sessionNotes}
            </p>
          )
        )}

        {/* Markdown Output Box */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Markdown Output
          </p>
          <pre
            id="detail-markdown-output"
            className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap leading-relaxed"
          >
            {markdown}
          </pre>
        </div>
      </div>
    </Modal>
  );
}
