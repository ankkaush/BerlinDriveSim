import { useEffect, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { shift, toggleHandbrake } from '../../app/actions';
import { useHudStore } from '../../app/hudStore';
import { pedalDepth, releaseVirtualInput, virtualInput } from '../../input/virtualInput';
import { BUTTON, IDLE, keepFocus } from './press';

const GEARS = ['P', 'R', 'N', 'D'] as const;

/** Press and hold. The fill shows how far the car's pedal actually is. */
function Pedal({ kind }: { kind: 'brake' | 'throttle' }) {
  const { t } = useTranslation();
  const amount = useHudStore((s) => s[kind]);
  const press = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    virtualInput[kind] = pedalDepth((event.clientY - box.top) / box.height);
  };
  const end = () => {
    virtualInput[kind] = 0;
  };
  return (
    <button
      type="button"
      data-testid={kind}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        press(event);
      }}
      onPointerMove={(event) => {
        if (virtualInput[kind] > 0) press(event);
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      className={`${BUTTON} ${IDLE} relative h-24 overflow-hidden text-xs sm:h-32 ${
        kind === 'brake' ? 'w-16 sm:w-20' : 'w-12 sm:w-14'
      }`}
    >
      <span
        aria-hidden
        className={`absolute inset-x-0 bottom-0 ${kind === 'brake' ? 'bg-red-500/70' : 'bg-sky-500/70'}`}
        style={{ height: `${amount * 100}%` }}
      />
      <span className="relative">{t(`control.${kind}`)}</span>
    </button>
  );
}

export function DriveControls() {
  const { t } = useTranslation();
  const gear = useHudStore((s) => s.gear);
  const handbrake = useHudStore((s) => s.handbrake);
  useEffect(() => releaseVirtualInput, []);
  return (
    <div className="pointer-events-auto flex items-end gap-2">
      <div className="flex flex-col gap-1">
        {GEARS.map((g) => (
          <button
            key={g}
            type="button"
            aria-label={`${t('hud.gear')} ${g}`}
            aria-pressed={g === gear}
            onMouseDown={keepFocus}
            onClick={() => shift(g)}
            className={`${BUTTON} h-7 w-10 text-sm font-semibold sm:h-8 ${
              g === gear ? 'border-amber-300 bg-amber-400 text-slate-950' : IDLE
            }`}
          >
            {g}
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-pressed={handbrake}
        aria-label={t('control.handbrake')}
        title={t('control.handbrake')}
        onMouseDown={keepFocus}
        onClick={toggleHandbrake}
        className={`${BUTTON} h-16 w-12 text-lg font-bold ${
          handbrake ? 'border-red-400 bg-red-600' : IDLE
        }`}
      >
        (P)
      </button>
      <Pedal kind="brake" />
      <Pedal kind="throttle" />
    </div>
  );
}
