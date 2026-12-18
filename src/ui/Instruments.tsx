import { useTranslation } from 'react-i18next';
import { useHudStore } from '../app/hudStore';

const GEARS = ['P', 'R', 'N', 'D'] as const;

/** On-screen readout, mainly for the outside view and narrow windows. */
export function Instruments() {
  const { t } = useTranslation();
  const { speedKmh, gear, handbrake, message } = useHudStore();
  const hint = gear === 'P' ? 'selectGear' : handbrake ? 'releaseHandbrake' : null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-20 flex flex-col items-center gap-2 text-white">
      <div className="flex items-center gap-4 rounded-lg bg-slate-950/75 px-4 py-2">
        <p aria-label={t('hud.speed')} className="min-w-24 text-right tabular-nums">
          <span data-testid="speed" className="text-3xl font-semibold">
            {speedKmh}
          </span>{' '}
          <span className="text-xs text-white/70">km/h</span>
        </p>
        <p aria-label={`${t('hud.gear')} ${gear}`} className="flex gap-1.5 font-semibold">
          {GEARS.map((g) => (
            <span key={g} className={g === gear ? 'text-amber-300' : 'text-white/35'}>
              {g}
            </span>
          ))}
        </p>
        <p
          title={t('hud.handbrake')}
          className={`grid size-7 place-items-center rounded-full border-2 text-xs font-bold ${
            handbrake ? 'border-red-500 text-red-500' : 'border-white/15 text-white/15'
          }`}
        >
          P
        </p>
      </div>
      <p role="status" className="min-h-6 text-sm">
        {message ? (
          <span className="rounded-md bg-red-700/90 px-3 py-1">{t(`message.${message}`)}</span>
        ) : hint ? (
          <span className="rounded-md bg-slate-950/75 px-3 py-1">{t(`hint.${hint}`)}</span>
        ) : null}
      </p>
    </div>
  );
}
