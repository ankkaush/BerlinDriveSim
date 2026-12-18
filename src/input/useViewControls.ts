import { useEffect, useRef, type PointerEvent } from 'react';
import { useViewStore } from '../app/viewStore';

const DEGREES_PER_PIXEL = 0.25;

/** C changes the view. `code` is layout independent, so QWERTZ behaves the same. */
export function useViewKeys() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === 'KeyC') useViewStore.getState().toggleCamera();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}

/** Drag to look around; releasing lets the head return to the road. */
export function useDragLook() {
  const last = useRef<{ x: number; y: number } | null>(null);
  const end = () => {
    last.current = null;
    useViewStore.getState().setLooking(false);
  };
  return {
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      last.current = { x: event.clientX, y: event.clientY };
      useViewStore.getState().setLooking(true);
    },
    onPointerMove: (event: PointerEvent) => {
      if (!last.current) return;
      const dx = event.clientX - last.current.x;
      const dy = event.clientY - last.current.y;
      last.current = { x: event.clientX, y: event.clientY };
      useViewStore.getState().turnHead(-dx * DEGREES_PER_PIXEL, -dy * DEGREES_PER_PIXEL);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onLostPointerCapture: end,
  };
}
