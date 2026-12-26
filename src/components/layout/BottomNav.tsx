import {
  CalendarCheck2,
  ClipboardList,
  Dumbbell,
  History,
  Settings,
} from 'lucide-react';
import type { NavTab } from '../../types/workout';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  hasActiveSession: boolean;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof CalendarCheck2 }[] = [
  { id: 'today', label: 'Today', icon: CalendarCheck2 },
  { id: 'presets', label: 'Presets', icon: ClipboardList },
  { id: 'gear', label: 'Gear', icon: Dumbbell },
  { id: 'history', label: 'History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  hasActiveSession,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 inset-x-0 z-30 bg-obsidian-950/95 backdrop-blur-md border-t border-white/10 pb-safe"
    >
      <div className="max-w-xl mx-auto grid grid-cols-5 px-1 pt-1.5">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              id={`nav-tab-${id}`}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                isActive
                  ? 'text-amberfit-400'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
                {id === 'today' && hasActiveSession && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-emeraldset-400"
                  />
                )}
              </div>
              <span className="text-[11px] font-semibold tracking-tight leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
