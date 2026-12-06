import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Flag,
  UserCheck,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  Trophy,
  Zap,
  Edit3,
} from 'lucide-react';
import { LightsGantry } from './LightsGantry';
import { formatSeconds, getPaceTier } from '../types';
import type { DriverResult, TestPhase } from '../types';
import { soundEngine } from '../utils/sound';

interface ReactionStageProps {
  existingResults: DriverResult[];
  sortedLeaderboard: DriverResult[];
  onRecordResult: (result: DriverResult) => void;
}

const LIGHT_INTERVAL_MS = 950;
const MIN_HOLD_MS = 900;
const MAX_HOLD_MS = 3100;

export const ReactionStage: React.FC<ReactionStageProps> = ({
  existingResults,
  sortedLeaderboard,
  onRecordResult,
}) => {
  const [phase, setPhase] = useState<TestPhase>('checkin');
  const [driverName, setDriverName] = useState('');
  const [activeDriver, setActiveDriver] = useState('');
  const [litPods, setLitPods] = useState(0);
  const [jumpStarts, setJumpStarts] = useState(0);
  const [lastResult, setLastResult] = useState<DriverResult | null>(null);
  const [nameError, setNameError] = useState('');

  const nameInputRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const lightsOutPerfRef = useRef<number>(0);
  const phaseRef = useRef<TestPhase>('checkin');

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const trimmedInput = driverName.trim();
  const duplicateEntry = trimmedInput
    ? existingResults.find((r) => r.name.toLowerCase() === trimmedInput.toLowerCase())
    : undefined;

  const handleLockInDriver = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    soundEngine.unlock();

    const cleaned = driverName.trim();
    if (!cleaned) {
      setNameError('Please enter a driver name first');
      nameInputRef.current?.focus();
      return;
    }

    soundEngine.playUiTick();
    setNameError('');
    setActiveDriver(cleaned);
    setJumpStarts(0);
    setLastResult(null);
    setLitPods(0);
    setPhase('armed');
  };

  const startLightsSequence = useCallback(() => {
    clearAllTimers();
    soundEngine.unlock();

    setPhase('countdown');
    phaseRef.current = 'countdown';
    setLitPods(0);

    // Light up 5 pods sequentially
    for (let i = 0; i < 5; i++) {
      const t = window.setTimeout(() => {
        if (phaseRef.current !== 'countdown') return;
        const nextCount = i + 1;
        setLitPods(nextCount);
        soundEngine.playLightBeep(i);

        if (nextCount === 5) {
          setPhase('holding');
          phaseRef.current = 'holding';

          const holdDelay =
            MIN_HOLD_MS + Math.floor(Math.random() * (MAX_HOLD_MS - MIN_HOLD_MS));
          const outTimer = window.setTimeout(() => {
            if (phaseRef.current !== 'holding') return;
            setLitPods(0);
            setPhase('lights_out');
            phaseRef.current = 'lights_out';
            lightsOutPerfRef.current = performance.now();
            soundEngine.playLightsOutClick();

            // Align timestamp to exact paint frame
            rafRef.current = requestAnimationFrame(() => {
              if (phaseRef.current === 'lights_out') {
                lightsOutPerfRef.current = performance.now();
              }
            });
          }, holdDelay);

          timersRef.current.push(outTimer);
        }
      }, i * LIGHT_INTERVAL_MS + 180);

      timersRef.current.push(t);
    }
  }, [clearAllTimers]);

  const handlePadPointerDown = useCallback(
    (e?: React.PointerEvent) => {
      if (e) {
        e.preventDefault();
      }
      const current = phaseRef.current;

      if (current === 'armed') {
        startLightsSequence();
        return;
      }

      if (current === 'countdown' || current === 'holding') {
        clearAllTimers();
        setLitPods(0);
        setPhase('jump_start');
        phaseRef.current = 'jump_start';
        setJumpStarts((prev) => prev + 1);
        soundEngine.playJumpStartBuzzer();
        return;
      }

      if (current === 'lights_out') {
        const tapNow = performance.now();
        clearAllTimers();
        const elapsed = Math.max(1, Math.round(tapNow - lightsOutPerfRef.current));

        const currentBest = sortedLeaderboard.find(
          (r) => r.status === 'valid' && r.reactionMs !== null
        )?.reactionMs;
        const isNewRecord = currentBest == null || elapsed < currentBest;

        const record: DriverResult = {
          id:
            typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: activeDriver,
          reactionMs: elapsed,
          status: 'valid',
          jumpStarts,
          timestamp: Date.now(),
        };

        soundEngine.playReactionCaptured(isNewRecord);
        setLastResult(record);
        setPhase('result');
        phaseRef.current = 'result';
        onRecordResult(record);
      }
    },
    [activeDriver, clearAllTimers, jumpStarts, onRecordResult, sortedLeaderboard, startLightsSequence]
  );

  // Keyboard support (Spacebar for reaction test on desktop/tablet keyboards)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Space') {
        const current = phaseRef.current;
        if (
          current === 'armed' ||
          current === 'countdown' ||
          current === 'holding' ||
          current === 'lights_out'
        ) {
          e.preventDefault();
          handlePadPointerDown();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePadPointerDown]);

  const handleRetrySameDriver = () => {
    soundEngine.unlock();
    soundEngine.playUiTick();
    clearAllTimers();
    setLitPods(0);
    setPhase('armed');
  };

  const handleRecordDnfAndNext = () => {
    soundEngine.playUiTick();
    const dnfRecord: DriverResult = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: activeDriver,
      reactionMs: null,
      status: 'dnf',
      jumpStarts,
      timestamp: Date.now(),
    };
    onRecordResult(dnfRecord);
    handleNextDriver();
  };

  const handleNextDriver = () => {
    soundEngine.playUiTick();
    clearAllTimers();
    setLitPods(0);
    setDriverName('');
    setActiveDriver('');
    setJumpStarts(0);
    setLastResult(null);
    setNameError('');
    setPhase('checkin');
    window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 60);
  };

  const handleChangeName = () => {
    clearAllTimers();
    setLitPods(0);
    setDriverName(activeDriver);
    setPhase('checkin');
    window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 60);
  };

  // Calculate live rank for the completed result
  const resultRankInfo = (() => {
    if (!lastResult || lastResult.reactionMs === null) return null;
    const validSorted = sortedLeaderboard.filter(
      (r) => r.status === 'valid' && r.reactionMs !== null
    );
    const rankIdx = validSorted.findIndex((r) => r.id === lastResult.id);
    const position = rankIdx >= 0 ? rankIdx + 1 : 1;
    const bestMs = validSorted[0]?.reactionMs ?? lastResult.reactionMs;
    const gapMs = lastResult.reactionMs - bestMs;
    return {
      position,
      totalValid: validSorted.length,
      isLeader: position === 1,
      gapMs,
    };
  })();

  const paceTier = lastResult ? getPaceTier(lastResult.reactionMs) : null;

  return (
    <section className="f1-card overflow-hidden border-t-4 border-t-[#E10600]">
      {/* Top Stage Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <Flag className="h-4 w-4 text-[#E10600]" />
          <span className="font-display text-xs sm:text-sm font-bold tracking-wider text-[#15151E] uppercase">
            {phase === 'checkin' ? 'STEP 1 · DRIVER CHECK-IN' : 'ACTIVE GRID TEST'}
          </span>
        </div>

        {phase !== 'checkin' && (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#15151E] px-3 py-1 text-xs sm:text-sm font-bold text-white">
              <UserCheck className="h-3.5 w-3.5 text-[#E10600]" />
              {activeDriver}
            </span>
            {phase === 'armed' && (
              <button
                type="button"
                onClick={handleChangeName}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100 active:scale-95"
              >
                <Edit3 className="h-3 w-3" />
                Edit
              </button>
            )}
          </div>
        )}
      </div>

      <div className="p-4 sm:p-6 md:p-8 space-y-5 sm:space-y-6">
        {/* Overhead F1 Lights Out Gantry (always visible so the design shines!) */}
        <LightsGantry litPods={litPods} phase={phase} />

        {/* STEP 1: DRIVER NAME CHECK-IN */}
        {phase === 'checkin' && (
          <form
            onSubmit={handleLockInDriver}
            className="mx-auto max-w-xl rounded-2xl border-2 border-slate-200 bg-[#F9FAFC] p-5 sm:p-7 shadow-inner"
          >
            <label
              htmlFor="driver-name-input"
              className="block font-display text-sm sm:text-base font-bold tracking-wide text-[#15151E] uppercase"
            >
              Enter Next Guest / Driver Name
            </label>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Host enters the player&apos;s name, locks them in, and they take one official Lights Out test.
            </p>

            <div className="mt-4 flex flex-col sm:flex-row gap-3">
              <input
                ref={nameInputRef}
                id="driver-name-input"
                type="text"
                value={driverName}
                onChange={(e) => {
                  setDriverName(e.target.value);
                  if (nameError) setNameError('');
                }}
                placeholder="e.g. Aarav, Sarah, Max..."
                maxLength={28}
                autoComplete="off"
                autoCorrect="off"
                enterKeyHint="go"
                className="flex-1 rounded-xl border-2 border-slate-300 bg-white px-4 py-3.5 sm:py-4 text-lg sm:text-xl font-bold text-[#15151E] placeholder:font-normal placeholder:text-slate-400 focus:border-[#E10600] focus:outline-none focus:ring-4 focus:ring-red-500/10"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E10600] px-6 py-3.5 sm:py-4 font-display text-base sm:text-lg font-extrabold tracking-wide text-white shadow-lg shadow-red-600/25 transition hover:bg-[#c80500] active:scale-95 cursor-pointer"
              >
                <span>LOCK IN DRIVER</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            {nameError && (
              <p className="mt-2.5 text-sm font-bold text-[#E10600]">{nameError}</p>
            )}

            {duplicateEntry && !nameError && (
              <p className="mt-2.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 inline-block">
                Heads up: <strong>{duplicateEntry.name}</strong> already has a recorded run (
                {duplicateEntry.reactionMs !== null
                  ? `${formatSeconds(duplicateEntry.reactionMs)}s`
                  : 'DNF'}
                ). Locking in will add a new entry.
              </p>
            )}
          </form>
        )}

        {/* STEP 2: REACTION TOUCH PAD (Armed / Countdown / Holding / Lights Out) */}
        {(phase === 'armed' ||
          phase === 'countdown' ||
          phase === 'holding' ||
          phase === 'lights_out') && (
          <div
            role="button"
            tabIndex={0}
            onPointerDown={handlePadPointerDown}
            className={`reaction-pad relative flex min-h-[220px] sm:min-h-[260px] w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-3 p-6 text-center transition-colors ${
              phase === 'armed'
                ? 'border-[#E10600] bg-white hover:bg-red-50/40 pulse-red-ring'
                : phase === 'lights_out'
                  ? 'border-emerald-500 bg-emerald-50 shadow-[0_0_40px_rgba(16,185,129,0.22)]'
                  : 'border-[#15151E] bg-[#15151E] text-white'
            }`}
          >
            {phase === 'armed' && (
              <>
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-[#E10600]">
                  <Zap className="h-7 w-7 fill-[#E10600]" />
                </div>
                <p className="font-display text-2xl sm:text-3xl font-black italic tracking-tight text-[#15151E] uppercase">
                  TAP ANYWHERE TO START LIGHTS
                </p>
                <p className="mt-2 max-w-md text-sm sm:text-base font-semibold text-slate-500">
                  5 red lights will turn on one by one. Wait for all lights to go{' '}
                  <span className="text-[#E10600] font-bold">OUT</span>, then tap this pad as fast as possible!
                </p>
                <span className="mt-4 hidden sm:inline-block rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
                  Tablet: Tap Pad · Desktop: Click or Press Space
                </span>
              </>
            )}

            {(phase === 'countdown' || phase === 'holding') && (
              <>
                <span className="mb-2 inline-flex items-center gap-2 rounded-full bg-red-600/20 px-4 py-1 text-xs font-bold tracking-widest text-red-400 uppercase border border-red-500/30">
                  {phase === 'countdown' ? 'LIGHTS BUILDING...' : 'HOLD ON THE CLUTCH!'}
                </span>
                <p className="font-display text-2xl sm:text-4xl font-black italic tracking-tight text-white uppercase">
                  {phase === 'countdown' ? 'WATCH THE GANTRY...' : 'WAIT FOR LIGHTS OUT!'}
                </p>
                <p className="mt-2 text-sm sm:text-base font-medium text-slate-400">
                  Do NOT tap yet — touching early triggers a Jump Start penalty!
                </p>
              </>
            )}

            {phase === 'lights_out' && (
              <>
                <p className="font-display text-4xl sm:text-6xl font-black italic tracking-tight text-emerald-700 uppercase">
                  TAP NOW!!
                </p>
                <p className="mt-2 text-base sm:text-lg font-bold text-emerald-800">
                  LIGHTS OUT — GO! GO! GO!
                </p>
              </>
            )}
          </div>
        )}

        {/* JUMP START PENALTY SCREEN */}
        {phase === 'jump_start' && (
          <div className="rounded-2xl border-2 border-[#E10600] bg-red-50 p-6 sm:p-8 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E10600] text-white shadow-lg shadow-red-600/30">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-black italic text-[#E10600] uppercase">
              JUMP START! FALSE START
            </h2>
            <p className="mt-2 text-sm sm:text-base font-semibold text-slate-700">
              <strong>{activeDriver}</strong> reacted before the 5 red lights went out.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRetrySameDriver}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#E10600] px-6 py-4 font-display text-base sm:text-lg font-extrabold text-white shadow-md transition hover:bg-[#c50500] active:scale-95 cursor-pointer"
              >
                <RotateCcw className="h-5 w-5" />
                RETRY ({activeDriver})
              </button>
              <button
                type="button"
                onClick={handleRecordDnfAndNext}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#15151E] bg-white px-6 py-4 font-display text-base sm:text-lg font-bold text-[#15151E] transition hover:bg-slate-100 active:scale-95 cursor-pointer"
              >
                RECORD DNF &amp; NEXT DRIVER
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}

        {/* RESULT SCREEN (One-Test Locked In + Instant Rank + Next Driver CTA) */}
        {phase === 'result' && lastResult && lastResult.reactionMs !== null && paceTier && (
          <div className="rounded-2xl border-2 border-slate-200 bg-gradient-to-b from-white to-slate-50 p-6 sm:p-8 text-center shadow-sm">
            {resultRankInfo?.isLeader && (
              <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-[#E10600] px-4 py-1.5 text-xs sm:text-sm font-extrabold tracking-wider text-white uppercase shadow-md shadow-red-600/25">
                <Trophy className="h-4 w-4" />
                P1 · NEW PARTY RECORD!
              </div>
            )}

            <p className="text-xs sm:text-sm font-bold tracking-widest text-slate-500 uppercase">
              {activeDriver}&apos;S OFFICIAL REACTION TIME
            </p>

            <div className="mt-2 flex items-baseline justify-center gap-2">
              <span className="font-mono-tabular text-5xl sm:text-7xl font-extrabold tracking-tight text-[#15151E]">
                {formatSeconds(lastResult.reactionMs)}
              </span>
              <span className="font-display text-xl sm:text-2xl font-extrabold text-[#E10600]">
                SEC
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
              <span className="font-mono-tabular rounded-lg bg-slate-200/80 px-3 py-1 text-sm font-bold text-slate-700">
                {lastResult.reactionMs} ms
              </span>

              <span
                className="rounded-lg px-3 py-1 text-xs sm:text-sm font-extrabold uppercase tracking-wide"
                style={{ backgroundColor: paceTier.bg, color: paceTier.color }}
              >
                {paceTier.label}
              </span>

              {resultRankInfo && (
                <span className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs sm:text-sm font-extrabold text-[#15151E]">
                  RANK P{resultRankInfo.position} OF {resultRankInfo.totalValid}
                  {!resultRankInfo.isLeader &&
                    ` (+${formatSeconds(resultRankInfo.gapMs)}s off P1)`}
                </span>
              )}
            </div>

            <p className="mt-3 text-xs font-semibold text-emerald-700">
              ✓ Saved to party leaderboard cache below
            </p>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleNextDriver}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#E10600] px-8 py-4 font-display text-lg sm:text-xl font-black tracking-wide text-white shadow-lg shadow-red-600/25 transition hover:bg-[#c50500] active:scale-95 cursor-pointer"
              >
                <span>NEXT DRIVER</span>
                <ArrowRight className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
