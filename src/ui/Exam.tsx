import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { beginExam, leaveExam, nextManoeuvre, openExam } from '../app/exam';
import { useExamStore, type ExamReport } from '../app/examStore';
import { useMissionStore } from '../app/missionStore';
import { usePracticeStore } from '../app/practice';
import { speakGerman } from '../app/voice';
import classB from '../content/exam/classB.json';
import { examRulesOn, parseExamRules } from '../rules/exam/examRules';
import { SHORT_DRIVE_MINUTES } from '../rules/exam/mockExam';
import { keepFocus } from './controls/press';

const BUTTON = 'rounded-md border border-white/20 px-2 py-1 text-left text-sm hover:bg-white/10';
const PANEL = 'pointer-events-auto max-w-full rounded-lg bg-slate-950/95 p-3 text-white space-y-2 overflow-y-auto';

const versions = parseExamRules(classB);
const rules = examRulesOn(versions, new Date().toISOString().slice(0, 10));
const reformPending = versions.some((v) => v.legalStatus === 'approved-not-promulgated');
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Button({ onClick, children }: { onClick: () => void; children: string }) {
  return (
    <button type="button" className={BUTTON} onMouseDown={keepFocus} onClick={onClick}>
      {children}
    </button>
  );
}

function Intro() {
  const { t } = useTranslation();
  return (
    <div className={`${PANEL} max-h-[60vh] w-96 text-xs`}>
      <p className="text-sm font-semibold">{t('exam.title')}</p>
      <p>{t('exam.intro')}</p>
      <p className="text-white/70">{t('exam.rules', { total: rules.totalMinutes, driving: rules.drivingMinutes })}</p>
      {reformPending && <p className="text-white/70">{t('exam.reform')}</p>}
      <p className="text-amber-300">{t('exam.missing')}</p>
      <div className="flex flex-col gap-1">
        <Button onClick={() => beginExam(rules.drivingMinutes)}>{t('exam.full', { driving: rules.drivingMinutes })}</Button>
        <Button onClick={() => beginExam(SHORT_DRIVE_MINUTES)}>{t('exam.short')}</Button>
        <Button onClick={leaveExam}>{t('exam.cancel')}</Button>
      </div>
    </div>
  );
}

function Report({ report }: { report: ExamReport }) {
  const { t } = useTranslation();
  const tone = { failed: 'text-red-300', errors: 'text-amber-300', clean: 'text-emerald-300' }[report.verdict];
  return (
    <div role="status" className={`${PANEL} max-h-[65vh] w-96 text-xs`}>
      <p className="text-sm font-semibold">{t('exam.report')}</p>
      <p className={`text-sm font-semibold ${tone}`}>{t(`exam.${report.verdict}`)}</p>
      {report.endedEarly && <p>{t('exam.endedEarly')}</p>}
      <p className="font-semibold">{t('exam.driving')}</p>
      <p className="text-white/70">
        {t('exam.drove', { time: clock(report.drivenSeconds), planned: clock(report.plannedSeconds) })}
      </p>
      {report.events.length === 0 && <p className="text-emerald-300">{t('exam.ok')}</p>}
      <ul className="space-y-1">
        {report.events.map(({ type, count }) => (
          <li key={type}>
            <span className="font-semibold">
              {count} × {t(`event.${type}.title`)}
            </span>
            <span className="block text-white/70">{t(`event.${type}.detail`)}</span>
          </li>
        ))}
      </ul>
      {report.events.some((e) => e.type === 'noShoulderCheck') && <p>{t('exam.observation')}</p>}
      <p className="font-semibold">{t('exam.manoeuvres')}</p>
      <ul className="space-y-1">
        {report.manoeuvres.map(({ id, checks }) => (
          <li key={id}>
            <span className="font-semibold">{t(`manoeuvre.${id}.title`)}</span>
            {!checks && <span className="block text-white/60">{t('exam.notReached')}</span>}
            {checks?.every((c) => c.ok) && <span className="block text-emerald-300">{t('exam.ok')}</span>}
            {checks
              ?.filter((c) => !c.ok)
              .map((c) => (
                <span key={c.id} className="block text-amber-300">
                  ✗ {t(`check.${c.id}`, { value: c.value })}
                  {c.basis === 'simulator' && <span className="text-white/50"> ({t('practice.own')})</span>}
                </span>
              ))}
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-white/60">{t('exam.note')}</p>
      <div className="flex gap-1">
        <Button onClick={openExam}>{t('exam.again')}</Button>
        <Button onClick={leaveExam}>{t('exam.close')}</Button>
      </div>
    </div>
  );
}

/** While the exam runs: only what the examiner says, in German. */
function Running() {
  const { t } = useTranslation();
  const { phase, instruction, secondsLeft, manoeuvres, index, stillMoving } = useExamStore();
  const braking = usePracticeStore((s) => s.braking);
  const voice = useMissionStore((s) => s.voice);
  const task = phase === 'manoeuvre' ? manoeuvres[index] : undefined;
  const german = braking
    ? t('practice.brake', { lng: 'de' })
    : task
      ? t(`manoeuvre.${task}.german`, { lng: 'de' })
      : instruction
        ? t(`examiner.${instruction.say}`, { lng: 'de', ...('exit' in instruction && { exit: instruction.exit }) })
        : null;

  useEffect(() => {
    if (voice && german) speakGerman(german);
  }, [voice, german, instruction]);

  return (
    <div className={`${PANEL} w-80`}>
      <p className="text-xs text-white/60">
        {task ? t('exam.part', { n: index + 1 }) : t('exam.timeLeft', { time: clock(secondsLeft) })}
      </p>
      {german && (
        <p role="alert" className={`font-semibold ${braking ? 'rounded-md bg-red-600 p-2 text-center text-xl' : 'text-base'}`} lang="de">
          {german}
        </p>
      )}
      {stillMoving && <p className="text-xs text-amber-300">{t('exam.moving')}</p>}
      <div className="flex flex-wrap gap-1">
        {task && <Button onClick={nextManoeuvre}>{t('exam.next')}</Button>}
        <Button onClick={() => useMissionStore.setState({ voice: !voice })}>
          {t(voice ? 'mission.voiceOn' : 'mission.voiceOff')}
        </Button>
        <Button onClick={leaveExam}>{t('exam.abandon')}</Button>
      </div>
    </div>
  );
}

export function ExamPanel() {
  const phase = useExamStore((s) => s.phase);
  const report = useExamStore((s) => s.report);
  if (phase === 'intro') return <Intro />;
  if (phase === 'report' && report) return <Report report={report} />;
  return phase === 'off' ? null : <Running />;
}
