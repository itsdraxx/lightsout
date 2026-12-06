export type TestPhase =
  | 'checkin'
  | 'armed'
  | 'countdown'
  | 'holding'
  | 'lights_out'
  | 'result'
  | 'jump_start';

export interface DriverResult {
  id: string;
  name: string;
  reactionMs: number | null; // null when DNF (jump start recorded)
  status: 'valid' | 'dnf';
  jumpStarts: number;
  timestamp: number;
}

export interface PaceTier {
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
}

export function getPaceTier(reactionMs: number | null): PaceTier {
  if (reactionMs === null) {
    return {
      label: 'JUMP START DNF',
      shortLabel: 'DNF',
      color: '#B91C1C',
      bg: '#FEE2E2',
    };
  }
  if (reactionMs < 180) {
    return {
      label: 'ALIEN REFLEXES',
      shortLabel: 'ALIEN',
      color: '#E10600',
      bg: '#FFE4E6',
    };
  }
  if (reactionMs <= 225) {
    return {
      label: 'F1 POLE PACE',
      shortLabel: 'POLE',
      color: '#E10600',
      bg: '#FEE2E2',
    };
  }
  if (reactionMs <= 275) {
    return {
      label: 'PODIUM CONTENDER',
      shortLabel: 'PODIUM',
      color: '#B45309',
      bg: '#FEF3C7',
    };
  }
  if (reactionMs <= 340) {
    return {
      label: 'POINTS FINISH',
      shortLabel: 'POINTS',
      color: '#0F766E',
      bg: '#CCFBF1',
    };
  }
  if (reactionMs <= 450) {
    return {
      label: 'MIDFIELD PACE',
      shortLabel: 'MIDFIELD',
      color: '#334155',
      bg: '#E2E8F0',
    };
  }
  return {
    label: 'SAFETY CAR PACE',
    shortLabel: 'SAFETY CAR',
    color: '#64748B',
    bg: '#F1F5F9',
  };
}

export function formatSeconds(reactionMs: number): string {
  return (reactionMs / 1000).toFixed(3);
}
