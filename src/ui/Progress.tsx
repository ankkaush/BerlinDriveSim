import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { eraseProgress, useProgressStore } from '../app/progressStore';
import { MANOEUVRES } from '../content/manoeuvres/layouts';
import { SCENARIOS } from '../content/scenarios';
import { BADGES, bestFor, level, manoeuvreKey, missionKey, totalXp, XP } from '../rules/progress/progress';
import { keepFocus } from './controls/press';

/** The button in the title card: level and XP at a glance. */
export function ProgressButton({ pressed, onClick }: { pressed: boolean; onClick: () => void }) {
  const { t } = useTranslation();
  const xp = useProgressStore((s) => totalXp(s.progress));
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onMouseDown={keepFocus}
      onClick={onClick}
      className="pointer-events-auto mt-1 w-full rounded-md border border-white/20 px-2 py-0.5 text-left text-xs text-white hover:bg-white/10"
    >
      {t('progress.button', { level: level(xp).level, xp })}
    </button>
  );
}

export function ProgressPanel() {
  const { t } = useTranslation();
  const progress = useProgressStore((s) => s.progress);
  const [confirming, setConfirming] = useState(false);
  const xp = totalXp(progress);
  const at = level(xp);
  const rows = [
    ...SCENARIOS.map(({ id }) => ({
      label: t(`mission.${id}.title`),
      value: `${bestFor(progress, missionKey(id, 'learn'))} / ${bestFor(progress, missionKey(id, 'exam'))}`,
    })),
    ...MANOEUVRES.map((id) => ({
      label: t(`manoeuvre.${id}.title`),
      value: String(bestFor(progress, manoeuvreKey(id))),
    })),
  ];
  return (
    <div className="pointer-events-auto max-h-[60vh] w-80 max-w-full space-y-2 overflow-y-auto rounded-lg bg-slate-950/95 p-3 text-xs text-white">
      <p className="text-sm font-semibold">{t('progress.button', { level: at.level, xp })}</p>
      <progress className="h-1.5 w-full accent-amber-400" value={at.into} max={XP.perLevel} />
      <p className="text-white/60">{t('progress.note')}</p>
      <ul>
        {rows.map((r) => (
          <li key={r.label} className="flex justify-between gap-2">
            <span>{r.label}</span>
            <span className="tabular-nums text-white/70">{r.value}</span>
          </li>
        ))}
      </ul>
      <p className="text-white/60">{t('progress.columns')}</p>
      <ul className="space-y-1">
        {BADGES.map((id) => {
          const has = progress.badges.includes(id);
          return (
            <li key={id} className={`rounded-md border px-2 py-1 ${has ? 'border-amber-400 bg-amber-500/15' : 'border-white/15 text-white/50'}`}>
              <span className="font-semibold">
                {has ? '★' : '☆'} {t(`badge.${id}.title`)}
              </span>
              <span className="block">{t(`badge.${id}.how`)}</span>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        className="rounded-md border border-white/20 px-2 py-1 hover:bg-white/10"
        onMouseDown={keepFocus}
        onClick={() => {
          if (confirming) eraseProgress();
          setConfirming(!confirming);
        }}
      >
        {t(confirming ? 'progress.eraseConfirm' : 'progress.erase')}
      </button>
    </div>
  );
}

/** Shown with a debrief or a manoeuvre result. */
export function AwardNote() {
  const { t } = useTranslation();
  const last = useProgressStore((s) => s.last);
  if (!last) return null;
  return (
    <div className="rounded-md bg-amber-500/15 px-2 py-1 text-xs">
      <p className="font-semibold text-amber-300">
        {last.gained > 0 ? t('progress.gained', { xp: last.gained }) : t(last.worth > 0 ? 'progress.noBetter' : 'progress.none')}
      </p>
      {last.badges.map((id) => (
        <p key={id}>
          ★ {t('progress.newBadge')}: {t(`badge.${id}.title`)}
        </p>
      ))}
    </div>
  );
}
