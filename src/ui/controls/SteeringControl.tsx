import { useRef, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { indicate } from '../../app/actions';
import { useHudStore } from '../../app/hudStore';
import { session } from '../../app/session';
import { virtualInput } from '../../input/virtualInput';
import { BUTTON, IDLE, keepFocus } from './press';

/** Degrees of drag from centre to full lock. */
const LOCK = 160;

function Indicator({ side }: { side: 'left' | 'right' }) {
  const { t } = useTranslation();
  const active = useHudStore((s) => s.indicator === side);
  const lit = useHudStore((s) => s.indicator === side && s.indicatorLit);
  return (
    <button
      type="button"
      aria-label={t(side === 'left' ? 'control.indicatorLeft' : 'control.indicatorRight')}
      aria-pressed={active}
      onMouseDown={keepFocus}
      onClick={() => indicate(side)}
      className={`${BUTTON} size-11 text-xl ${
        lit ? 'border-green-300 bg-green-500 text-slate-950' : active ? 'border-green-400 bg-slate-950/70' : IDLE
      }`}
    >
      {side === 'left' ? '◀' : '▶'}
    </button>
  );
}

/** The wheel shows the car's actual steering, whichever input is turning it. */
export function SteeringControl() {
  const { t } = useTranslation();
  const steering = useHudStore((s) => s.steering);
  const drag = useRef<{ angle: number; turned: number } | null>(null);

  const angleAt = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    return (Math.atan2(dy, dx) * 180) / Math.PI;
  };
  const end = () => {
    drag.current = null;
    virtualInput.steer = null;
  };

  return (
    <div className="pointer-events-auto flex items-end gap-2">
      <Indicator side="left" />
      <div
        role="slider"
        aria-label={t('control.wheel')}
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={Math.round(steering * 100)}
        data-testid="wheel"
        className="relative size-24 cursor-grab touch-none select-none rounded-full bg-slate-950/55 active:cursor-grabbing sm:size-36"
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          const turned = -session.state.steering * LOCK;
          drag.current = { angle: angleAt(event), turned };
          virtualInput.steer = session.state.steering;
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const angle = angleAt(event);
          const delta = ((angle - drag.current.angle + 540) % 360) - 180;
          const turned = Math.min(LOCK, Math.max(-LOCK, drag.current.turned + delta));
          drag.current = { angle, turned };
          virtualInput.steer = -turned / LOCK; // clockwise steers right
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
      >
        <svg viewBox="-50 -50 100 100" className="size-full" style={{ rotate: `${-steering * LOCK}deg` }}>
          <circle r="43" fill="none" stroke="#c9ced6" strokeWidth="8" />
          <path d="M-40 0H40M0 0V40" stroke="#c9ced6" strokeWidth="7" />
          <circle r="11" fill="#c9ced6" />
          <path d="M0-48V-38" stroke="#f2b843" strokeWidth="6" />
        </svg>
      </div>
      <Indicator side="right" />
    </div>
  );
}
