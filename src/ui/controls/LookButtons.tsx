import { useTranslation } from 'react-i18next';
import { lookAt, lookAway } from '../../app/actions';
import { useHudStore } from '../../app/hudStore';
import type { GlanceTarget } from '../../sim/observation/glance';
import { BUTTON, IDLE } from './press';

const TARGETS: readonly GlanceTarget[] = [
  'shoulderLeft',
  'mirrorLeft',
  'mirrorInterior',
  'mirrorRight',
  'shoulderRight',
];

/** Hold to look. A tick shows the zone was checked a moment ago. */
export function LookButtons() {
  const { t } = useTranslation();
  const checked = useHudStore((s) => s.recentlyChecked);
  return (
    <div role="group" aria-label={t('control.look')} className="pointer-events-auto flex flex-wrap justify-center gap-1">
      {TARGETS.map((target) => (
        <button
          key={target}
          type="button"
          data-testid={target}
          data-checked={!!checked[target]}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            lookAt(target);
          }}
          onPointerUp={() => lookAway(target)}
          onPointerCancel={() => lookAway(target)}
          onLostPointerCapture={() => lookAway(target)}
          onClick={(event) => {
            // Keyboard activation has no pointer events.
            if (event.detail === 0) {
              lookAt(target);
              lookAway(target);
            }
          }}
          className={`${BUTTON} px-2 py-1 text-xs ${
            checked[target] ? 'border-emerald-300 bg-emerald-600/90' : IDLE
          }`}
        >
          {checked[target] ? '✓ ' : ''}
          {t(`look.${target}`)}
        </button>
      ))}
    </div>
  );
}
