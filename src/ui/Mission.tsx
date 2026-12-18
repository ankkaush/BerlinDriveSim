import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { reset } from '../app/actions';
import { leaveMission, startMission } from '../app/mission';
import { useMissionStore, type MissionMode } from '../app/missionStore';
import { canSpeak, onVoicesChanged, speakGerman } from '../app/voice';
import { SCENARIOS } from '../content/scenarios';
import { keepFocus } from './controls/press';
import { AwardNote } from './Progress';

const BUTTON = 'rounded-md border border-white/20 px-2 py-1 text-left text-sm hover:bg-white/10';
const PANEL = 'pointer-events-auto w-80 max-w-full rounded-lg bg-slate-950/90 p-2 text-white';
const MODES: MissionMode[] = ['learn', 'exam'];

export function MissionMenu({ onChoose }: { onChoose: () => void }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<MissionMode>(useMissionStore.getState().mode);
  return (
    <div className={`${PANEL} flex flex-col gap-1`}>
      <div className="flex gap-1">
        {MODES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            className={`${BUTTON} flex-1 ${mode === m ? 'bg-amber-500/30' : ''}`}
            onMouseDown={keepFocus}
            onClick={() => setMode(m)}
          >
            {t(`mission.${m}`)}
          </button>
        ))}
      </div>
      <p className="px-1 text-xs text-white/60">{t(`mission.${mode}Note`)}</p>
      {SCENARIOS.map(({ id }) => (
        <button
          key={id}
          type="button"
          className={BUTTON}
          onMouseDown={keepFocus}
          onClick={() => {
            startMission(id, mode);
            onChoose();
          }}
        >
          {t(`mission.${id}.title`)}
          <span className="block text-xs text-white/60">{t(`mission.${id}.goal`)}</span>
        </button>
      ))}
      <button
        type="button"
        className={BUTTON}
        onMouseDown={keepFocus}
        onClick={() => {
          leaveMission();
          onChoose();
        }}
      >
        {t('mission.free')}
      </button>
    </div>
  );
}

export function MissionPanel() {
  const { t, i18n } = useTranslation();
  const { active, mode, instruction, coach, debrief, voice } = useMissionStore();
  const speech = useSyncExternalStore(onVoicesChanged, canSpeak);
  const german = instruction
    ? t(`examiner.${instruction.say}`, { lng: 'de', ...('exit' in instruction && { exit: instruction.exit }) })
    : null;

  useEffect(() => {
    if (voice && german) speakGerman(german);
  }, [voice, german, instruction]);

  if (!active) return null;
  const translate = mode === 'learn' && !i18n.language.startsWith('de');
  return (
    <div className={`${PANEL} max-h-[45vh] space-y-2 overflow-y-auto`}>
      <p className="text-xs text-white/60">{t(`mission.${active}.title`)}</p>
      {instruction && (
        <div role="status">
          <p className="text-[11px] uppercase tracking-wide text-white/60">{t('mission.examiner')}</p>
          <p className="text-base font-semibold" lang="de">
            {german}
          </p>
          {translate && (
            <p className="text-xs text-white/60">
              {t(`examiner.${instruction.say}`, { ...('exit' in instruction && { exit: instruction.exit }) })}
            </p>
          )}
        </div>
      )}
      {mode === 'learn' && coach.length > 0 && (
        <ul className="space-y-1 text-xs text-sky-200">
          {coach.map((key) => (
            <li key={key}>{t(`coach.${key}`)}</li>
          ))}
        </ul>
      )}
      {debrief && (
        <div className="space-y-1 text-xs">
          <p className="text-sm font-semibold">{t('mission.done')}</p>
          <p>{t('mission.time', { seconds: debrief.seconds })}</p>
          <p>{t('mission.detours', { count: debrief.detours })}</p>
          {debrief.serious && <p className="font-semibold text-amber-300">{t('mission.serious')}</p>}
          {debrief.events.length === 0 && <p className="text-emerald-300">{t('mission.clean')}</p>}
          <ul className="space-y-1">
            {debrief.events.map(({ type, count }) => (
              <li key={type}>
                <span className="font-semibold">
                  {count} × {t(`event.${type}.title`)}
                </span>
                <span className="block text-white/70">{t(`event.${type}.detail`)}</span>
              </li>
            ))}
          </ul>
          <AwardNote />
          <p className="text-[11px] text-white/60">{t('mission.note')}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {speech && (
          <button type="button" aria-pressed={voice} className={BUTTON} onMouseDown={keepFocus} onClick={() => useMissionStore.setState({ voice: !voice })}>
            {t(voice ? 'mission.voiceOn' : 'mission.voiceOff')}
          </button>
        )}
        {german && speech && (
          <button type="button" className={BUTTON} onMouseDown={keepFocus} onClick={() => speakGerman(german)}>
            {t('mission.repeat')}
          </button>
        )}
        <button type="button" className={BUTTON} onMouseDown={keepFocus} onClick={reset}>
          {t('mission.restart')}
        </button>
        <button type="button" className={BUTTON} onMouseDown={keepFocus} onClick={leaveMission}>
          {t('mission.exit')}
        </button>
      </div>
    </div>
  );
}
