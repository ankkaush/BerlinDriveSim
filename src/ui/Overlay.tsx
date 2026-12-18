import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { openExam } from '../app/exam';
import { useExamStore } from '../app/examStore';
import { useHudStore } from '../app/hudStore';
import { useMissionStore } from '../app/missionStore';
import { usePracticeStore } from '../app/practice';
import { useViewStore } from '../app/viewStore';
import { DriveControls } from './controls/DriveControls';
import { LookButtons } from './controls/LookButtons';
import { keepFocus } from './controls/press';
import { SteeringControl } from './controls/SteeringControl';
import { ExamPanel } from './Exam';
import { DriveLog, FeedbackToast } from './Feedback';
import { Instruments } from './Instruments';
import { LanguageSwitch } from './LanguageSwitch';
import { MissionMenu, MissionPanel } from './Mission';
import { ProgressButton, ProgressPanel } from './Progress';
import { PracticeMenu, PracticePanel } from './Practice';

const HELP = ['drive', 'gears', 'indicators', 'look', 'view', 'reset'] as const;

function HeaderButton(props: { pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={props.pressed}
      onMouseDown={keepFocus}
      onClick={props.onClick}
      className="rounded-md border border-white/20 px-2 py-1 text-sm text-white hover:bg-white/10"
    >
      {props.children}
    </button>
  );
}

export function Overlay() {
  const { t } = useTranslation();
  const mode = useViewStore((s) => s.cameraMode);
  const toggleCamera = useViewStore((s) => s.toggleCamera);
  const mirrors = useViewStore((s) => s.screenMirrors);
  const toggleMirrors = useViewStore((s) => s.toggleScreenMirrors);
  const [help, setHelp] = useState(false);
  const [controls, setControls] = useState(true);
  const [log, setLog] = useState(false);
  const [alerts, setAlerts] = useState(true);
  const count = useHudStore((s) => s.events.length);
  const [menu, setMenu] = useState<'practice' | 'missions' | 'progress' | null>(null);
  const mission = useMissionStore((s) => s.active !== null);
  // In exam style nothing is pointed out until the end.
  const silent = useMissionStore((s) => s.active !== null && s.mode === 'exam' && !s.debrief);
  const practising = usePracticeStore((s) => s.active !== null);
  const exam = useExamStore((s) => s.phase !== 'off');
  // The intro and the report step aside for an open menu; a running exam stays visible.
  const examIdle = useExamStore((s) => s.phase === 'intro' || s.phase === 'report');
  // Escape closes whatever was opened from the header. It never ends a mission or an exam.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenu(null);
      setHelp(false);
      setLog(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  return (
    // One column: header, panels, driving controls. Panels scroll rather than cover the controls.
    <div className="pointer-events-none absolute inset-0 flex flex-col">
      {/* Stacked on narrow windows; on very wide ones the readout sits between the two header panels. */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 p-2 sm:p-3">
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="max-w-56 rounded-lg bg-slate-950/70 px-3 py-1.5">
            <h1 className="text-sm font-semibold text-white">{t('app.name')}</h1>
            <p className="hidden text-xs text-amber-300 sm:block">{t('app.stage')}</p>
            <ProgressButton
              pressed={menu === 'progress'}
              onClick={() => setMenu(menu === 'progress' ? null : 'progress')}
            />
          </div>
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-lg bg-slate-950/70 p-1.5">
            <HeaderButton pressed={help} onClick={() => setHelp(!help)}>
              {t('menu.help')}
            </HeaderButton>
            <HeaderButton pressed={controls} onClick={() => setControls(!controls)}>
              {t('menu.controls')}
            </HeaderButton>
            <HeaderButton
              pressed={menu === 'missions'}
              onClick={() => setMenu(menu === 'missions' ? null : 'missions')}
            >
              {t('mission.menu')}
            </HeaderButton>
            <HeaderButton
              pressed={menu === 'practice'}
              onClick={() => setMenu(menu === 'practice' ? null : 'practice')}
            >
              {t('menu.practice')}
            </HeaderButton>
            <HeaderButton
              pressed={exam}
              onClick={() => {
                setMenu(null);
                if (!exam) openExam();
              }}
            >
              {t('exam.menu')}
            </HeaderButton>
            <HeaderButton pressed={mirrors} onClick={toggleMirrors}>
              {t('menu.mirrors')}
            </HeaderButton>
            <HeaderButton onClick={toggleCamera}>{t(`camera.${mode}`)}</HeaderButton>
            <LanguageSwitch />
          </div>
        </header>

        <div className="flex flex-col items-center gap-1 min-[1600px]:absolute min-[1600px]:inset-x-0 min-[1600px]:top-3">
          <Instruments />
          <LookButtons />
          {help && (
            <div className="pointer-events-auto mt-1 max-w-lg rounded-lg bg-slate-950/90 px-4 py-3 text-xs text-white">
              <ul className="space-y-1">
                {HELP.map((key) => (
                  <li key={key}>{t(`help.${key}`)}</li>
                ))}
              </ul>
              <p className="mt-2 text-white/70">{t('disclaimer')}</p>
            </div>
          )}
        </div>

        {/* Feedback sits at the left, clear of the road ahead. */}
        <div className="flex min-h-0 max-w-full flex-col gap-2 self-start">
          {menu === 'progress' && <ProgressPanel />}
          {menu === 'practice' && <PracticeMenu onChoose={() => setMenu(null)} />}
          {menu === 'missions' && <MissionMenu onChoose={() => setMenu(null)} />}
          {mission && <MissionPanel />}
          {exam ? (
            menu && examIdle ? null : <ExamPanel />
          ) : practising ? (
            <PracticePanel />
          ) : silent ? null : (
            <>
              <div className="pointer-events-auto flex gap-1 self-start rounded-lg bg-slate-950/70 p-1">
                <HeaderButton pressed={log} onClick={() => setLog(!log)}>
                  {t('menu.log')} ({count})
                </HeaderButton>
                <HeaderButton pressed={alerts} onClick={() => setAlerts(!alerts)}>
                  {t(alerts ? 'menu.alertsOn' : 'menu.alertsOff')}
                </HeaderButton>
              </div>
              {log ? <DriveLog /> : alerts && <FeedbackToast />}
            </>
          )}
        </div>
      </div>

      {controls && (
        <footer className="flex shrink-0 flex-wrap items-end justify-between gap-2 p-2 sm:p-3">
          <SteeringControl />
          <div className="ml-auto">
            <DriveControls />
          </div>
        </footer>
      )}
    </div>
  );
}
