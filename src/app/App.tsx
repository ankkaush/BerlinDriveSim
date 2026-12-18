import { useTranslation } from 'react-i18next';
import { DemoOverlay } from '../ui/DemoOverlay';
import { isDemo } from './demo';
import { useDrivingKeys } from '../input/useDrivingKeys';
import { useDragLook, useViewKeys } from '../input/useViewControls';
import { Scene } from '../render/Scene';
import { Overlay } from '../ui/Overlay';
import { SceneBoundary } from '../ui/SceneBoundary';

const demo = isDemo();

export function App() {
  const { t } = useTranslation();
  const dragLook = useDragLook();
  useViewKeys();
  useDrivingKeys();
  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-slate-950">
      <div
        role="application"
        aria-label={t('app.scene')}
        className="absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
        {...dragLook}
      >
        <SceneBoundary
          fallback={
            <p role="alert" className="grid h-full place-items-center p-8 text-center text-white">
              {t('error.webgl')}
            </p>
          }
        >
          <Scene />
        </SceneBoundary>
      </div>
      {demo ? <DemoOverlay /> : <Overlay />}
    </main>
  );
}
