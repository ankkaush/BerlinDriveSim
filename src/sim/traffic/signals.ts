/**
 * Fixed-time traffic lights. The order of the phases follows StVO §37; the law sets
 * no durations, so the seconds here are simulator choices.
 */
export type SignalColor = 'red' | 'redYellow' | 'green' | 'yellow';
/** Roads along z form one group, roads along x the other. */
export type SignalGroup = 'northSouth' | 'eastWest';

export const SIGNAL_TIMING = {
  redYellow: 1,
  yellow: 3,
  allRed: 2,
  green: { northSouth: 20, eastWest: 14 },
} as const;

const { redYellow, yellow, allRed, green } = SIGNAL_TIMING;
const phaseLength = (g: SignalGroup) => redYellow + green[g] + yellow + allRed;
export const CYCLE_SECONDS = phaseLength('northSouth') + phaseLength('eastWest');

export function signalColor(group: SignalGroup, time: number): SignalColor {
  const start = group === 'northSouth' ? 0 : phaseLength('northSouth');
  const t = (((time - start) % CYCLE_SECONDS) + CYCLE_SECONDS) % CYCLE_SECONDS;
  if (t < redYellow) return 'redYellow';
  if (t < redYellow + green[group]) return 'green';
  if (t < redYellow + green[group] + yellow) return 'yellow';
  return 'red';
}
