/** Turn signals, including the self-cancelling stalk every road car has. */
export type Indicator = 'off' | 'left' | 'right';

export interface IndicatorState {
  indicator: Indicator;
  /** Seconds since switched on; drives the flashing. */
  indicatorTime: number;
  /** True once the wheel has turned far enough in the signalled direction. */
  indicatorArmed: boolean;
}

export const INDICATORS_OFF: IndicatorState = {
  indicator: 'off',
  indicatorTime: 0,
  indicatorArmed: false,
};

/** 90 flashes a minute. */
export const FLASH_HZ = 1.5;
/** Steering position (-1..1) that arms the self-cancel, and the one that then releases it. */
const ARM_AT = 0.25;
const RELEASE_AT = 0.08;

/** Pressing the active side again switches off; the other side switches over. */
export function toggleIndicator<S extends IndicatorState>(state: S, side: 'left' | 'right'): S {
  return { ...state, ...INDICATORS_OFF, indicator: state.indicator === side ? 'off' : side };
}

export function stepIndicator(
  state: IndicatorState,
  steering: number,
  dt: number,
): IndicatorState {
  const { indicator, indicatorTime, indicatorArmed } = state;
  if (indicator === 'off') return INDICATORS_OFF;
  const towards = indicator === 'left' ? steering : -steering;
  if (indicatorArmed && towards < RELEASE_AT) return INDICATORS_OFF;
  return {
    indicator,
    indicatorTime: indicatorTime + dt,
    indicatorArmed: indicatorArmed || towards > ARM_AT,
  };
}

export function indicatorLit({ indicator, indicatorTime }: IndicatorState): boolean {
  return indicator !== 'off' && (indicatorTime * FLASH_HZ) % 1 < 0.5;
}
