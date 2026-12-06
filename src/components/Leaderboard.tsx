import React, { useState } from 'react';
import { Trophy, Trash2, Search, Download, Timer, Users } from 'lucide-react';
import { formatSeconds, getPaceTier } from '../types';
import type { DriverResult } from '../types';

interface LeaderboardProps {
  sortedResults: DriverResult[];
  latestResultId: string | null;
  onDeleteEntry: (id: string) => void;
  onExportCSV: () => void;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  sortedResults,
  latestResultId,
  onDeleteEntry,
  onExportCSV,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const validResults = sortedResults.filter(
    (r) => r.status === 'valid' && r.reactionMs !== null
  );
  const fastestMs = validResults[0]?.reactionMs ?? null;
  const averageMs =
    validResults.length > 0
      ? Math.round(
          validResults.reduce((acc, r) => acc + (r.reactionMs ?? 0), 0) / validResults.length
        )
      : null;

  const filtered = searchQuery.trim()
    ? sortedResults.filter((r) =>
        r.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : sortedResults;

  // Map each item to its true rank among sortedResults
  const positionMap = new Map<string, number | 'DNF'>();
  let validCounter = 0;
  sortedResults.forEach((item) => {
    if (item.status === 'valid' && item.reactionMs !== null) {
      validCounter += 1;
      positionMap.set(item.id, validCounter);
    } else {
      positionMap.set(item.id, 'DNF');
    }
  });

  return (
    <section className="f1-card overflow-hidden">
      {/* Timing Tower Header */}
      <div className="border-b border-slate-200 bg-[#15151E] px-4 py-4 sm:px-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E10600] shadow-md shadow-red-600/30">
              <Trophy className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-black italic tracking-wide uppercase">
                PARTY TIMING TOWER · RANKINGS
              </h2>
              <p className="text-xs text-slate-400">
                Live cached standings — persists across refreshes &amp; reloads
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sortedResults.length > 0 && (
              <button
                type="button"
                onClick={onExportCSV}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                EXPORT CSV
              </button>
            )}
          </div>
        </div>

        {/* Party Telemetry Summary Strip */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
          <div className="rounded-xl bg-white/8 px-3 py-2.5 border border-white/10">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold tracking-wider text-slate-400 uppercase">
              <Users className="h-3.5 w-3.5 text-[#E10600]" />
              DRIVERS
            </div>
            <div className="mt-0.5 font-mono-tabular text-lg sm:text-2xl font-extrabold text-white">
              {sortedResults.length}
            </div>
          </div>

          <div className="rounded-xl bg-white/8 px-3 py-2.5 border border-white/10">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold tracking-wider text-slate-400 uppercase">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              P1 FASTEST
            </div>
            <div className="mt-0.5 font-mono-tabular text-lg sm:text-2xl font-extrabold text-white">
              {fastestMs !== null ? `${formatSeconds(fastestMs)}s` : '—'}
            </div>
          </div>

          <div className="rounded-xl bg-white/8 px-3 py-2.5 border border-white/10">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold tracking-wider text-slate-400 uppercase">
              <Timer className="h-3.5 w-3.5 text-emerald-400" />
              AVG PACE
            </div>
            <div className="mt-0.5 font-mono-tabular text-lg sm:text-2xl font-extrabold text-white">
              {averageMs !== null ? `${formatSeconds(averageMs)}s` : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Search bar when list grows */}
      {sortedResults.length > 5 && (
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-2.5 sm:px-6">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find driver on leaderboard..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm font-semibold text-[#15151E] focus:border-[#E10600] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Leaderboard List */}
      {sortedResults.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#E10600]">
            <Trophy className="h-6 w-6" />
          </div>
          <p className="font-display text-lg font-bold text-[#15151E] uppercase">
            THE GRID IS EMPTY
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Enter the first guest&apos;s name above and complete a Lights Out test to set P1!
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {/* Table Header (desktop/tablet) */}
          <div className="hidden sm:grid sm:grid-cols-12 items-center gap-3 bg-slate-50 px-6 py-2.5 text-[11px] font-extrabold tracking-wider text-slate-500 uppercase">
            <div className="col-span-1">POS</div>
            <div className="col-span-4">DRIVER</div>
            <div className="col-span-3">REACTION</div>
            <div className="col-span-2">GAP</div>
            <div className="col-span-2 text-right">PACE / ACTION</div>
          </div>

          {filtered.map((entry) => {
            const pos = positionMap.get(entry.id) ?? 'DNF';
            const isP1 = pos === 1;
            const isP2 = pos === 2;
            const isP3 = pos === 3;
            const isLatest = entry.id === latestResultId;
            const tier = getPaceTier(entry.reactionMs);
            const gapMs =
              entry.reactionMs !== null && fastestMs !== null ? entry.reactionMs - fastestMs : null;

            return (
              <div
                key={entry.id}
                className={`flex flex-wrap sm:grid sm:grid-cols-12 items-center justify-between gap-3 px-4 py-3.5 sm:px-6 transition ${
                  isLatest ? 'new-entry-flash bg-red-50/45' : 'hover:bg-slate-50/80'
                }`}
              >
                {/* Position Badge */}
                <div className="flex items-center gap-3 sm:col-span-5 min-w-0">
                  <span
                    className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-lg font-display text-sm font-black italic ${
                      isP1
                        ? 'bg-[#E10600] text-white shadow-sm shadow-red-600/30'
                        : isP2
                          ? 'bg-[#15151E] text-white'
                          : isP3
                            ? 'bg-amber-600 text-white'
                            : pos === 'DNF'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {pos === 'DNF' ? 'DNF' : `P${pos}`}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-base sm:text-lg font-extrabold text-[#15151E]">
                        {entry.name}
                      </span>
                      {isLatest && (
                        <span className="shrink-0 rounded-md bg-[#E10600] px-1.5 py-0.5 text-[10px] font-extrabold tracking-wider text-white uppercase">
                          NEW
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 sm:hidden mt-0.5">
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase"
                        style={{ backgroundColor: tier.bg, color: tier.color }}
                      >
                        {tier.shortLabel}
                      </span>
                      {gapMs !== null && (
                        <span className="font-mono-tabular text-xs font-semibold text-slate-500">
                          {isP1 ? 'LEADER' : `+${formatSeconds(gapMs)}s`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Reaction Time */}
                <div className="sm:col-span-3 text-right sm:text-left">
                  {entry.reactionMs !== null ? (
                    <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                      <span className="font-mono-tabular text-lg sm:text-xl font-extrabold text-[#15151E]">
                        {formatSeconds(entry.reactionMs)}s
                      </span>
                      <span className="font-mono-tabular text-xs font-semibold text-slate-400">
                        ({entry.reactionMs} ms)
                      </span>
                    </div>
                  ) : (
                    <span className="font-display text-sm font-black text-red-600 uppercase">
                      JUMP START
                    </span>
                  )}
                </div>

                {/* Gap (Desktop/Tablet) */}
                <div className="hidden sm:block sm:col-span-2">
                  {gapMs === null ? (
                    <span className="text-xs font-bold text-slate-400">—</span>
                  ) : isP1 ? (
                    <span className="inline-block rounded-md bg-red-50 px-2 py-0.5 font-display text-xs font-black text-[#E10600] uppercase">
                      LEADER
                    </span>
                  ) : (
                    <span className="font-mono-tabular text-sm font-bold text-slate-600">
                      +{formatSeconds(gapMs)}s
                    </span>
                  )}
                </div>

                {/* Pace Badge & Delete */}
                <div className="flex items-center justify-end gap-2 sm:col-span-2">
                  <span
                    className="hidden md:inline-block rounded-md px-2 py-1 text-[11px] font-extrabold uppercase tracking-wide"
                    style={{ backgroundColor: tier.bg, color: tier.color }}
                  >
                    {tier.shortLabel}
                  </span>

                  {confirmDeleteId === entry.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteEntry(entry.id);
                        setConfirmDeleteId(null);
                      }}
                      onBlur={() => setConfirmDeleteId(null)}
                      className="rounded-lg bg-[#E10600] px-2.5 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                    >
                      Remove?
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(entry.id)}
                      aria-label={`Remove ${entry.name}`}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-[#E10600] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
