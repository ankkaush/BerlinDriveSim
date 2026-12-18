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
import {
  CATALOGUE_CAN_END,
  CRITICAL_BASIS,
  NOT_ASSESSED_AREAS,
  type Finding,
} from '../rules/exam/report';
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

const sameManoeuvre = (a: Finding | undefined, b: Finding & { kind: 'check' }) =>
  a?.kind === 'check' && a.manoeuvre === b.manoeuvre;

function Findings({ list }: { list: Finding[] }) {
  const { t } = useTranslation();
  return (
    <ul className="space-y-1">
      {list.map((f, i) =>
        f.kind === 'event' ? (
          <li key={f.type}>
            <span className="font-semibold">
              {f.count} × {t(`event.${f.type}.title`)}
            </span>
            <span className="block text-white/70">{t(`event.${f.type}.detail`)}</span>
            {CRITICAL_BASIS[f.type] && (
              <span className="block text-white/50">{t(`exam.basis.${CRITICAL_BASIS[f.type]!}`)}</span>
            )}
            {CATALOGUE_CAN_END.includes(f.type) && (
              <span className="block text-white/50">{t('exam.canEnd')}</span>
            )}
            {f.type === 'speeding' && (
              <span className="block text-white/50">{t('exam.basis.simulator')}</span>
            )}
          </li>
        ) : (
          <li key={`${f.manoeuvre}-${f.check}`}>
            {!sameManoeuvre(list[i - 1], f) && (
              <span className="block font-semibold">{t(`manoeuvre.${f.manoeuvre}.title`)}</span>
            )}
            <span className="block text-white/70">
              ✗ {t(`check.${f.check}`, { value: f.value })}
              {f.simulator && <span className="text-white/50"> ({t('practice.own')})</span>}
            </span>
            {f.check === 'contact' && (
              <span className="block text-white/50">{t('exam.basis.simulator')}</span>
            )}
          </li>
        ),
      )}
    </ul>
  );
}

function Report({ report }: { report: ExamReport }) {
  const { t } = useTranslation();
  const tone = { critical: 'text-red-300', recorded: 'text-amber-300', noneDetected: 'text-sky-200' }[report.outcome];
  return (
    <div role="status" className={`${PANEL} max-h-[52vh] w-96 text-xs`}>
      <p className="text-sm font-semibold">{t('exam.report')}</p>
      <p className={`text-sm font-semibold ${tone}`}>{t(`exam.${report.outcome}`)}</p>
      <p className="text-white/70">{t('exam.note')}</p>
      <p className="text-white/70">
        {t('exam.drove', { time: clock(report.drivenSeconds), planned: clock(report.plannedSeconds) })}
      </p>
      {report.critical.length > 0 && (
        <section className="space-y-1 border-l-4 border-red-400 pl-2">
          <p className="font-semibold">{t('exam.criticalTitle')}</p>
          <Findings list={report.critical} />
        </section>
      )}
      <section className="space-y-1 border-l-4 border-amber-400 pl-2">
        <p className="font-semibold">{t('exam.recordedTitle')}</p>
        {report.recorded.length === 0 && <p className="text-white/70">{t('exam.noneDetected')}</p>}
        <Findings list={report.recorded} />
      </section>
      <section className="space-y-1 border-l-4 border-white/30 pl-2">
        <p className="font-semibold">{t('exam.notAssessedTitle')}</p>
        {report.unreliable.length > 0 && (
          <>
            <p className="text-white/70">{t('exam.unreliable')}</p>
            <Findings list={report.unreliable} />
          </>
        )}
        <ul className="list-disc pl-4 text-white/70">
          {NOT_ASSESSED_AREAS.map((area) => (
            <li key={area}>{t(`exam.area.${area}`)}</li>
          ))}
        </ul>
        {report.notReached.map((id) => (
          <p key={id} className="text-white/70">
            {t('exam.notReached')}: {t(`manoeuvre.${id}.title`)}
          </p>
        ))}
      </section>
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
