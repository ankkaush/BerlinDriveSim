import { useTranslation } from 'react-i18next';
import { finishPractice, leavePractice, startPractice, usePracticeStore } from '../app/practice';
import { reset } from '../app/actions';
import { MANOEUVRES } from '../content/manoeuvres/layouts';
import { keepFocus } from './controls/press';
import { AwardNote } from './Progress';

const BUTTON = 'rounded-md border border-white/20 px-2 py-1 text-left text-sm hover:bg-white/10';
const PANEL = 'pointer-events-auto w-80 max-w-full rounded-lg bg-slate-950/90 p-2 text-white';

export function PracticeMenu({ onChoose }: { onChoose: () => void }) {
  const { t } = useTranslation();
  const choose = (action: () => void) => () => {
    action();
    onChoose();
  };
  return (
    <div className={`${PANEL} flex flex-col gap-1`}>
      <p className="px-1 text-xs text-white/60">{t('practice.title')}</p>
      {MANOEUVRES.map((id) => (
        <button key={id} type="button" className={BUTTON} onMouseDown={keepFocus} onClick={choose(() => startPractice(id))}>
          {t(`manoeuvre.${id}.title`)}
        </button>
      ))}
      <button type="button" className={BUTTON} onMouseDown={keepFocus} onClick={choose(leavePractice)}>
        {t('practice.back')}
      </button>
    </div>
  );
}

export function PracticePanel() {
  const { t, i18n } = useTranslation();
  const { active, result, braking, stillMoving } = usePracticeStore();
  if (!active) return null;
  const errors = result?.filter((c) => !c.ok).length ?? 0;
  return (
    <div className={`${PANEL} max-h-[55vh] space-y-2 overflow-y-auto`}>
      <p className="text-sm font-semibold">{t(`manoeuvre.${active}.title`)}</p>
      {/* The examiner speaks German; English learners get the meaning underneath. */}
      <p className="text-xs" lang="de">
        <span className="text-white/60">{t('practice.examiner')}: </span>
        {t(`manoeuvre.${active}.german`)}
      </p>
      {!i18n.language.startsWith('de') && (
        <p className="text-xs text-white/60">{t(`manoeuvre.${active}.say`)}</p>
      )}
      {!result && <p className="text-xs text-white/80">{t(`manoeuvre.${active}.task`)}</p>}
      {braking && (
        <p role="alert" className="rounded-md bg-red-600 p-2 text-center text-xl font-bold" lang="de">
          {t('practice.brake', { lng: 'de' })}
          {!i18n.language.startsWith('de') && (
            <span className="block text-xs font-normal">{t('practice.brake')}</span>
          )}
        </p>
      )}
      {stillMoving && <p className="text-xs text-amber-300">{t('practice.moving')}</p>}
      {result && (
        <div role="status" className="space-y-1">
          <p className={`text-sm font-semibold ${errors ? 'text-amber-300' : 'text-emerald-300'}`}>
            {errors ? t('practice.errors', { count: errors }) : t('practice.clean')}
          </p>
          <ul className="space-y-0.5 text-xs">
            {result.map((c) => (
              <li key={c.id} className="flex gap-1.5">
                <span className={c.ok ? 'text-emerald-300' : 'text-amber-300'}>{c.ok ? '✓' : '✗'}</span>
                <span>
                  {t(`check.${c.id}`, { value: c.value })}
                  {c.basis === 'simulator' && <span className="text-white/50"> ({t('practice.own')})</span>}
                </span>
              </li>
            ))}
          </ul>
          <AwardNote />
          <p className="text-[11px] text-white/60">{t('practice.note')}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {!result && active !== 'hardBrake' && (
          <button type="button" className={`${BUTTON} bg-amber-500/20`} onMouseDown={keepFocus} onClick={finishPractice}>
            {t('practice.finish')}
          </button>
        )}
        <button type="button" className={BUTTON} onMouseDown={keepFocus} onClick={reset}>
          {t('practice.restart')}
        </button>
        <button type="button" className={BUTTON} onMouseDown={keepFocus} onClick={leavePractice}>
          {t('practice.exit')}
        </button>
      </div>
    </div>
  );
}
