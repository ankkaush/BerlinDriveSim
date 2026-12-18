import { useTranslation } from 'react-i18next';
import { useViewStore } from '../app/viewStore';
import { Instruments } from './Instruments';
import { LanguageSwitch } from './LanguageSwitch';

export function Overlay() {
  const { t } = useTranslation();
  const mode = useViewStore((s) => s.cameraMode);
  const toggleCamera = useViewStore((s) => s.toggleCamera);
  return (
    <>
      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4">
        <div className="rounded-lg bg-slate-950/70 px-4 py-2 backdrop-blur">
          <h1 className="text-base font-semibold text-white">{t('app.name')}</h1>
          <p className="text-xs text-amber-300">{t('app.stage')}</p>
        </div>
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-slate-950/70 p-2 backdrop-blur">
          <button
            type="button"
            onClick={(e) => {
              toggleCamera();
              e.currentTarget.blur();
            }}
            title={t('camera.toggle')}
            className="rounded-md border border-white/20 px-3 py-1 text-sm text-white hover:bg-white/10"
          >
            {t(`camera.${mode}`)}
          </button>
          <LanguageSwitch />
        </div>
      </header>
      <Instruments />
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 p-4 text-xs text-white/85">
        <ul className="rounded-md bg-slate-950/70 px-3 py-1.5">
          {(['drive', 'gears', 'view', 'reset'] as const).map((key) => (
            <li key={key}>{t(`help.${key}`)}</li>
          ))}
        </ul>
        <p className="max-w-md rounded-md bg-slate-950/70 px-3 py-1.5">{t('disclaimer')}</p>
      </footer>
    </>
  );
}
