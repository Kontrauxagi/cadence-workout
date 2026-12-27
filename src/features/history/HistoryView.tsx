import { useMemo, useRef, useState } from 'react';
import {
  Award,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  Upload,
  Video,
} from 'lucide-react';
import type {
  Exercise,
  WeightUnit,
  WorkoutSession,
} from '../../types/workout';
import {
  calculateSessionStats,
  computeExercisePersonalBests,
  detectSessionPRs,
} from '../../utils/calculations';
import {
  exportFullBackupJSON,
  formatSessionsMarkdownRollup,
  generateSessionsCSV,
  importFullBackupJSON,
  makeExportFilename,
  triggerFileDownload,
} from '../../utils/exporters';
import { Button } from '../../components/ui/Button';
import { MuscleVolumeCard } from './MuscleVolumeCard';
import { SessionDetailModal } from './SessionDetailModal';

type HistoryFilter = 'all' | 'day-a' | 'day-b' | 'gym' | 'filmed';

const FILTER_TABS: { id: HistoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'day-a', label: 'Day A' },
  { id: 'day-b', label: 'Day B' },
  { id: 'gym', label: 'Gym' },
  { id: 'filmed', label: 'Filmed' },
];

interface HistoryViewProps {
  sessions: WorkoutSession[];
  exercises: Exercise[];
  preferredUnit: WeightUnit;
  userBodyweightLb?: number;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

export function HistoryView({
  sessions,
  exercises,
  preferredUnit,
  userBodyweightLb = 150,
  onToast,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );
  const [markdownDrawerText, setMarkdownDrawerText] = useState<string | null>(
    null
  );
  const importRef = useRef<HTMLInputElement | null>(null);

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const completedSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.status === 'completed')
        .sort((a, b) =>
          (b.completedAt ?? b.startedAt).localeCompare(
            a.completedAt ?? a.startedAt
          )
        ),
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    return completedSessions.filter((s) => {
      if (filter === 'day-a' && s.presetId !== 'preset-day-a') return false;
      if (filter === 'day-b' && s.presetId !== 'preset-day-b') return false;
      if (filter === 'gym' && s.location !== 'gym') return false;
      if (filter === 'filmed' && !s.sets.some((st) => st.isFilmed)) return false;
      if (fromDate && s.dateISO < fromDate) return false;
      if (toDate && s.dateISO > toDate) return false;
      return true;
    });
  }, [completedSessions, filter, fromDate, toDate]);

  const personalBests = useMemo(() => {
    const map = computeExercisePersonalBests(
      completedSessions,
      exerciseMap,
      undefined,
      userBodyweightLb
    );
    return Array.from(map.values())
      .filter((pb) => pb.maxWeight > 0)
      .sort((a, b) => b.maxSessionVolume - a.maxSessionVolume)
      .slice(0, 6);
  }, [completedSessions, exerciseMap, userBodyweightLb]);

  const selectedSession = useMemo(
    () => completedSessions.find((s) => s.id === selectedSessionId) ?? null,
    [completedSessions, selectedSessionId]
  );

  const handleCopyRollupMarkdown = async () => {
    if (filteredSessions.length === 0) {
      onToast('No completed sessions in current filter', 'error');
      return;
    }
    const md = formatSessionsMarkdownRollup(
      filteredSessions,
      exerciseMap,
      preferredUnit
    );
    setMarkdownDrawerText(md);
    try {
      await navigator.clipboard.writeText(md);
      onToast(`Copied Markdown roll-up (${filteredSessions.length} sessions)`);
    } catch {
      onToast('Generated Markdown roll-up below');
    }
  };

  const handleDownloadCSV = () => {
    if (filteredSessions.length === 0) {
      onToast('No completed sessions to export', 'error');
      return;
    }
    const csv = generateSessionsCSV(filteredSessions, exerciseMap);
    triggerFileDownload(
      csv,
      makeExportFilename('cadence-history', 'csv'),
      'text/csv;charset=utf-8'
    );
    onToast('Downloaded Google Sheets CSV');
  };

  const handleExportJSON = async () => {
    const payload = await exportFullBackupJSON();
    triggerFileDownload(
      JSON.stringify(payload, null, 2),
      makeExportFilename('cadence-backup', 'json'),
      'application/json'
    );
    onToast('Full JSON backup exported');
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const counts = await importFullBackupJSON(parsed);
      onToast(
        `Restored ${counts.sessions} sessions, ${counts.presets} presets, ${counts.exercises} exercises`
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : 'Invalid backup file',
        'error'
      );
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  return (
    <section id="history-view" className="space-y-4">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-cadence-400">
          Logs, Muscle Volume &amp; Exports
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          History
        </h1>
      </header>

      {/* Rolling 7-Day Fractional Muscle Volume */}
      <MuscleVolumeCard sessions={completedSessions} exerciseMap={exerciseMap} />

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              id={`history-filter-${tab.id}`}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-colors ${
                active
                  ? 'bg-cadence-500 text-obsidian-950'
                  : 'bg-obsidian-900 text-slate-300 border border-white/10 hover:bg-obsidian-800'
              }`}
            >
              {tab.id === 'filmed' && <Video className="w-3 h-3" />}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Export & Backup Toolbar */}
      <div className="surface-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Export &amp; Backup Suite
          </h2>
          <span className="text-[11px] font-mono text-slate-400">
            {filteredSessions.length} session
            {filteredSessions.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="history-from-date"
              className="block text-[10px] font-semibold text-slate-400 mb-0.5"
            >
              From Date
            </label>
            <input
              id="history-from-date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full min-h-[40px] px-2.5 rounded-xl bg-obsidian-950 border border-white/10 text-xs font-mono text-white"
            />
          </div>
          <div>
            <label
              htmlFor="history-to-date"
              className="block text-[10px] font-semibold text-slate-400 mb-0.5"
            >
              To Date
            </label>
            <input
              id="history-to-date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full min-h-[40px] px-2.5 rounded-xl bg-obsidian-950 border border-white/10 text-xs font-mono text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            id="history-copy-markdown-btn"
            variant="primary"
            size="sm"
            className="whitespace-nowrap px-2.5 text-xs"
            onClick={handleCopyRollupMarkdown}
          >
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span>Copy Markdown</span>
          </Button>
          <Button
            id="history-download-csv-btn"
            variant="secondary"
            size="sm"
            className="whitespace-nowrap px-2.5 text-xs"
            onClick={handleDownloadCSV}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span>Download CSV</span>
          </Button>
          <Button
            id="history-export-json-btn"
            variant="secondary"
            size="sm"
            className="whitespace-nowrap px-2.5 text-xs"
            onClick={handleExportJSON}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Backup JSON</span>
          </Button>
          <Button
            id="history-import-json-btn"
            variant="secondary"
            size="sm"
            className="whitespace-nowrap px-2.5 text-xs"
            onClick={() => importRef.current?.click()}
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Restore JSON</span>
          </Button>
        </div>

        <input
          ref={importRef}
          id="history-import-json-input"
          type="file"
          accept="application/json,.json"
          onChange={handleImportJSON}
          className="hidden"
        />

        {markdownDrawerText && (
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-slate-400">
                Markdown Roll-Up Preview
              </span>
              <button
                type="button"
                onClick={() => setMarkdownDrawerText(null)}
                className="text-[11px] text-cadence-400 font-semibold"
              >
                Hide
              </button>
            </div>
            <pre
              id="history-markdown-rollup-preview"
              className="p-3 rounded-2xl bg-obsidian-950 border border-white/10 text-[11px] font-mono text-slate-300 max-h-56 overflow-auto whitespace-pre-wrap"
            >
              {markdownDrawerText}
            </pre>
          </div>
        )}
      </div>

      {/* Personal Bests Strip */}
      {personalBests.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
            <Award className="w-3.5 h-3.5 text-cadence-400" />
            <span>Personal Bests</span>
          </div>
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {personalBests.map((pb) => {
              const ex = exerciseMap.get(pb.exerciseId);
              return (
                <div
                  key={pb.exerciseId}
                  className="min-w-[168px] p-3 rounded-2xl surface-card shrink-0"
                >
                  <p className="text-xs font-bold text-white truncate">
                    {ex?.name ?? pb.exerciseId}
                  </p>
                  <p className="font-mono text-sm font-bold text-cadence-400 mt-1 tabular-nums">
                    Max {pb.maxWeight} {pb.maxWeightUnit}
                  </p>
                  {pb.bestE1RM && (
                    <p className="font-mono text-[11px] text-slate-300 tabular-nums">
                      e1RM: {Math.round(pb.bestE1RM)} {pb.maxWeightUnit}
                    </p>
                  )}
                  <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                    Vol: {Math.round(pb.maxSessionVolume).toLocaleString()}{' '}
                    {pb.maxWeightUnit}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Chronological Session Feed */}
      <div className="space-y-3">
        {filteredSessions.length === 0 ? (
          <div className="surface-card rounded-3xl p-6 text-center space-y-1.5">
            <p className="text-base font-bold text-white">No workouts match</p>
            <p className="text-sm text-slate-400">
              Completed Day A, Day B, Gym, and Quick-Log sessions will appear here.
            </p>
          </div>
        ) : (
          filteredSessions.map((session) => {
            const stats = calculateSessionStats(
              session,
              exerciseMap,
              preferredUnit,
              userBodyweightLb
            );
            const prs = detectSessionPRs(
              session,
              completedSessions,
              exerciseMap,
              userBodyweightLb
            );
            const filmedCount = session.sets.filter((s) => s.isFilmed).length;

            return (
              <button
                key={session.id}
                type="button"
                data-history-session-id={session.id}
                onClick={() => setSelectedSessionId(session.id)}
                className="w-full surface-card rounded-3xl p-4 text-left hover:border-white/20 active:scale-[0.99] transition-all space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-cadence-400">
                        {session.dateISO}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/5 text-[10px] font-bold uppercase text-slate-300">
                        {session.mode === 'quick_log'
                          ? 'Quick Log'
                          : session.location}
                      </span>
                      {prs.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-cadence-500/15 border border-cadence-500/30 text-[10px] font-bold text-cadence-400 inline-flex items-center gap-1">
                          <Award className="w-3 h-3" />
                          {prs.length} PR
                        </span>
                      )}
                      {filmedCount > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-white/10 text-[10px] font-bold text-slate-200 inline-flex items-center gap-1">
                          <Video className="w-3 h-3 text-cadence-400" />
                          {filmedCount}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white mt-1 truncate">
                      {session.title}
                    </h3>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-500 shrink-0 mt-1" />
                </div>

                <div className="flex items-center gap-3 flex-wrap text-xs font-mono tabular-nums text-slate-300">
                  <span>{stats.completedWorkingSets} sets</span>
                  <span className="text-slate-600">•</span>
                  <span>{stats.totalReps} reps</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-emeraldset-400 font-bold">
                    {stats.totalVolume.toLocaleString()} {stats.volumeUnit}
                  </span>
                  {stats.cardioMinutes > 0 && (
                    <>
                      <span className="text-slate-600">•</span>
                      <span>{stats.cardioMinutes}m cardio</span>
                    </>
                  )}
                </div>

                <p className="text-xs text-slate-400 truncate">
                  {session.blocks
                    .map((b) => exerciseMap.get(b.exerciseId)?.name ?? b.exerciseId)
                    .join(' • ')}
                </p>
              </button>
            );
          })
        )}
      </div>

      <SessionDetailModal
        session={selectedSession}
        allSessions={completedSessions}
        exerciseMap={exerciseMap}
        preferredUnit={preferredUnit}
        onClose={() => setSelectedSessionId(null)}
        onToast={onToast}
      />
    </section>
  );
}
