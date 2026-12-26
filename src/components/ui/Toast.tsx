import { CheckCircle2, AlertCircle } from 'lucide-react';

export interface ToastState {
  message: string;
  tone?: 'success' | 'error' | 'info';
}

export function Toast({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;
  const isError = toast.tone === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] max-w-sm w-[calc(100%-2rem)] pointer-events-none"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl text-sm font-semibold shadow-xl border backdrop-blur-md ${
          isError
            ? 'bg-red-950/90 text-red-100 border-red-500/40'
            : 'bg-obsidian-800/95 text-slate-100 border-emeraldset-500/35'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emeraldset-400 shrink-0" />
        )}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
