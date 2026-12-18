import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useHudStore } from '../app/hudStore';
import { EVENT_SEVERITY, type DrivingEvent } from '../rules/driving/monitor';

const SHOW_MS = 7000;
const TONE = {
  collision: 'border-red-400 bg-red-950/90',
  violation: 'border-amber-400 bg-slate-950/90',
  advice: 'border-sky-400 bg-slate-950/90',
} as const;

function Card({ event }: { event: DrivingEvent }) {
  const { t } = useTranslation();
  const severity = EVENT_SEVERITY[event.type];
  return (
    <div className={`rounded-md border-l-4 px-3 py-2 text-white ${TONE[severity]}`}>
      <p className="text-[11px] uppercase tracking-wide text-white/60">{t(`severity.${severity}`)}</p>
      <p className="text-sm font-semibold">{t(`event.${event.type}.title`)}</p>
      <p className="text-xs text-white/80">{t(`event.${event.type}.detail`)}</p>
    </div>
  );
}

/** The newest thing noticed, for a few seconds. */
export function FeedbackToast() {
  const latest = useHudStore((s) => s.events.at(-1));
  const [hidden, setHidden] = useState(0);
  useEffect(() => {
    if (!latest) return;
    const timer = setTimeout(() => setHidden(latest.id), SHOW_MS);
    return () => clearTimeout(timer);
  }, [latest]);
  return (
    <div role="alert" className="w-72 max-w-full">
      {latest && latest.id !== hidden && <Card event={latest} />}
    </div>
  );
}

export function DriveLog() {
  const { t } = useTranslation();
  const events = useHudStore((s) => s.events);
  return (
    <div className="pointer-events-auto max-h-[45vh] w-80 max-w-full space-y-1 overflow-y-auto rounded-lg bg-slate-950/90 p-2 text-white">
      {events.length === 0 && <p className="p-2 text-xs">{t('log.empty')}</p>}
      {[...events].reverse().map((event) => (
        <Card key={event.id} event={event} />
      ))}
      <p className="px-2 pt-1 text-[11px] text-white/60">{t('log.note')}</p>
    </div>
  );
}
