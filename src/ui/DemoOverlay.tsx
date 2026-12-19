/** The screen for filming the self-driving tour: one start button, then nothing but the view. */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { demoPilot, prepareTour, startTour } from '../app/demo';

export function DemoOverlay() {
  const { t } = useTranslation();
  const [driving, setDriving] = useState(false);

  useEffect(() => {
    prepareTour();
  }, []);

  useEffect(() => {
    if (!driving) return;
    // The button comes back when the tour has ended.
    const timer = window.setInterval(() => {
      if (demoPilot()?.done) setDriving(false);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [driving]);

  // On screen before and during the tour, so that it is part of any recording.
  const notice = (
    <p className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] rounded-md bg-slate-950/80 px-3 py-1 text-center text-sm text-white">
      {t('demo.notice')}
    </p>
  );

  if (driving) return <div className="absolute inset-0 cursor-none">{notice}</div>;
  return (
    <div className="absolute inset-0 grid place-items-center">
      {notice}
      <button
        type="button"
        autoFocus
        onClick={() => {
          // Full screen looks better on film; the tour runs just as well without it.
          void document.documentElement.requestFullscreen?.().catch(() => undefined);
          startTour();
          setDriving(true);
        }}
        className="rounded-xl bg-slate-950/85 px-8 py-4 text-center text-white hover:bg-slate-900"
      >
        <span className="block text-2xl font-semibold">{t('demo.start')}</span>
        <span className="block text-sm text-white/70">{t('demo.hint')}</span>
      </button>
    </div>
  );
}
