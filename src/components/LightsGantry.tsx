import React from 'react';
import type { TestPhase } from '../types';

interface LightsGantryProps {
  litPods: number; // 0 to 5
  phase: TestPhase;
}

const POD_INDICES = [0, 1, 2, 3, 4];

export const LightsGantry: React.FC<LightsGantryProps> = ({ litPods, phase }) => {
  const isJumpStart = phase === 'jump_start';
  const isLightsOut = phase === 'lights_out';

  const statusText = (() => {
    switch (phase) {
      case 'checkin':
        return 'RACE CONTROL · ENTER DRIVER NAME';
      case 'armed':
        return 'GRID READY · TAP PAD TO START SEQUENCE';
      case 'countdown':
        return `FORMATION LIGHTS · ${litPods} / 5`;
      case 'holding':
        return 'ALL LIGHTS ON · HOLD FOR LIGHTS OUT';
      case 'lights_out':
        return 'LIGHTS OUT AND AWAY WE GO!';
      case 'jump_start':
        return 'FIA STEWARDS · JUMP START DETECTED';
      case 'result':
        return 'TELEMETRY LOCKED · TIME RECORDED';
    }
  })();

  return (
    <div className="w-full select-none">
      {/* Overhead Gantry Mounting Struts */}
      <div className="mx-auto flex max-w-2xl justify-between px-10 sm:px-16">
        <div className="h-3 w-4 bg-gradient-to-b from-slate-400 to-slate-700 rounded-t-sm shadow-inner" />
        <div className="h-3 w-4 bg-gradient-to-b from-slate-400 to-slate-700 rounded-t-sm shadow-inner" />
      </div>

      {/* Main Gantry Bar */}
      <div className="gantry-housing relative mx-auto max-w-2xl rounded-2xl p-3 sm:p-5">
        {/* Top White/Red F1 Trim Accent */}
        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2 px-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full ${
                isLightsOut
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : isJumpStart
                    ? 'bg-amber-400 animate-ping'
                    : litPods > 0
                      ? 'bg-[#ff1801] shadow-[0_0_8px_#ff1801]'
                      : 'bg-slate-500'
              }`}
            />
            <span className="font-display text-[11px] sm:text-xs font-bold tracking-[0.18em] text-slate-300 uppercase">
              FIA STARTING GANTRY
            </span>
          </div>
          <span
            className={`font-mono-tabular text-[11px] sm:text-xs font-bold tracking-wider uppercase ${
              isLightsOut
                ? 'text-emerald-400'
                : isJumpStart
                  ? 'text-amber-400'
                  : litPods > 0
                    ? 'text-red-400'
                    : 'text-slate-400'
            }`}
          >
            {statusText}
          </span>
        </div>

        {/* 5 Starting Light Pods */}
        <div className="grid grid-cols-5 gap-2 sm:gap-4 px-1 sm:px-3 py-1">
          {POD_INDICES.map((podIdx) => {
            const isLit = litPods > podIdx;
            return (
              <div
                key={podIdx}
                className="light-pod flex flex-col items-center justify-between gap-2 sm:gap-2.5 rounded-xl py-2.5 sm:py-3.5 px-1.5"
              >
                {/* Top 2 Standby / Amber-Dark Lamps (authentic F1 4-lamp column) */}
                <div className="h-7 w-7 sm:h-10 sm:w-10 md:h-11 md:w-11 rounded-full lamp-off-top" />
                <div className="h-7 w-7 sm:h-10 sm:w-10 md:h-11 md:w-11 rounded-full lamp-off-top" />

                {/* Divider */}
                <div className="h-px w-3/4 bg-white/10 my-0.5" />

                {/* Bottom 2 Twin Red Race Start LEDs */}
                <div
                  className={`h-8 w-8 sm:h-11 sm:w-11 md:h-12 md:w-12 rounded-full ${
                    isLit ? 'lamp-on-red' : 'lamp-off-red'
                  }`}
                />
                <div
                  className={`h-8 w-8 sm:h-11 sm:w-11 md:h-12 md:w-12 rounded-full ${
                    isLit ? 'lamp-on-red' : 'lamp-off-red'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Bottom Red Racing Stripe */}
        <div className="mt-3 h-1 w-full rounded-full bg-gradient-to-r from-[#E10600] via-[#ff3b30] to-[#E10600] opacity-85" />
      </div>
    </div>
  );
};
