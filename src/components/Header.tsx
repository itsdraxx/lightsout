import React from 'react';
import { Volume2, VolumeX, Settings, Database, Upload } from 'lucide-react';

interface HeaderProps {
  customLogo: string | null;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenHostTools: () => void;
  totalDrivers: number;
}

export const Header: React.FC<HeaderProps> = ({
  customLogo,
  soundEnabled,
  onToggleSound,
  onOpenHostTools,
  totalDrivers,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#E10600] bg-white/95 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Reserved Logo Slot + Brand Title */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={onOpenHostTools}
            title="Upload Communize Logo"
            className="group relative flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-[#E10600]/45 bg-[#F7F8FA] transition hover:border-[#E10600] hover:bg-red-50/40"
          >
            {customLogo ? (
              <img
                src={customLogo}
                alt="Communize Logo"
                className="h-full w-full object-contain p-1"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center leading-none">
                <span className="font-display text-[10px] font-bold tracking-wider text-[#E10600]">
                  LOGO
                </span>
                <Upload className="mt-0.5 h-3 w-3 text-slate-400 group-hover:text-[#E10600]" />
              </div>
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-block h-4 w-1.5 -skew-x-12 bg-[#E10600] rounded-[1px]" />
              <h1 className="truncate font-display text-lg sm:text-2xl font-black italic tracking-tight text-[#15151E] uppercase">
                COMMUNIZE <span className="text-[#E10600]">F1</span> REACTION TEST
              </h1>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                <Database className="h-3 w-3" />
                AUTO-CACHED ({totalDrivers})
              </span>
              <span className="hidden sm:inline text-slate-400">·</span>
              <span className="hidden sm:inline uppercase tracking-wider text-[11px]">
                PARTY PIT WALL EDITION
              </span>
            </div>
          </div>
        </div>

        {/* Right: Sound & Host Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition active:scale-95 border ${
              soundEnabled
                ? 'border-[#E10600]/25 bg-red-50 text-[#E10600] hover:bg-red-100'
                : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" />
            ) : (
              <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'SOUND ON' : 'MUTED'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenHostTools}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs sm:text-sm font-bold text-[#15151E] shadow-xs transition hover:bg-slate-50 active:scale-95"
          >
            <Settings className="h-4 w-4 sm:h-5 sm:w-5 text-slate-600" />
            <span className="hidden md:inline">HOST TOOLS</span>
          </button>
        </div>
      </div>
    </header>
  );
};
