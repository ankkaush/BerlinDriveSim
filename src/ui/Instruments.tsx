import { useTranslation } from 'react-i18next';
import { useHudStore } from '../app/hudStore';

const GEARS = ['P', 'R', 'N', 'D'] as const;

function Arrow({ side }: { side: 'left' | 'right' }) {
  const lit = useHudStore((s) => s.indicator === side && s.indicatorLit);
  return (
    <span aria-hidden data-testid={`lamp-${side}`} className={lit ? 'text-green-400' : 'text-white/15'}>
      {side === 'left' ? '◀' : '▶'}
    </span>
  );
}

/** Dashboard readout, visible in every view and window size. */
export function Instruments() {
  const { t } = useTranslation();
  const speedKmh = useHudStore((s) => s.speedKmh);
  const gear = useHudStore((s) => s.gear);
  const handbrake = useHudStore((s) => s.handbrake);
  const message = useHudStore((s) => s.message);
  const hint = gear === 'P' ? 'selectGear' : handbrake ? 'releaseHandbrake' : null;
  return (
    <div className="flex flex-col items-center gap-1.5 text-white">
      <div className="flex items-center gap-3 rounded-lg bg-slate-950/75 px-3 py-1.5">
        <Arrow side="left" />
        <p className="min-w-20 text-right tabular-nums">
          <span className="sr-only">{t('hud.speed')} </span>
          <span data-testid="speed" className="text-2xl font-semibold">
            {speedKmh}
          </span>{' '}
          <span className="text-xs text-white/70">km/h</span>
        </p>
        <p className="flex gap-1.5 font-semibold">
          <span className="sr-only">{`${t('hud.gear')} ${gear}`}</span>
          {GEARS.map((g) => (
            <span key={g} aria-hidden className={g === gear ? 'text-amber-300' : 'text-white/35'}>
              {g}
            </span>
          ))}
        </p>
        <p
          title={t('hud.handbrake')}
          className={`grid size-6 place-items-center rounded-full border-2 text-xs font-bold ${
            handbrake ? 'border-red-500 text-red-500' : 'border-white/15 text-white/15'
          }`}
        >
          P
        </p>
        <Arrow side="right" />
      </div>
      <p role="status" className="min-h-5 text-center text-sm">
        {message ? (
          <span className="rounded-md bg-red-700/90 px-3 py-0.5">{t(`message.${message}`)}</span>
        ) : hint ? (
          <span className="rounded-md bg-slate-950/75 px-3 py-0.5">{t(`hint.${hint}`)}</span>
        ) : null}
      </p>
    </div>
  );
}
