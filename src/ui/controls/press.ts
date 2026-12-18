import type { MouseEvent, PointerEvent } from 'react';

/** Stops a click moving keyboard focus onto the button, so driving keys keep working. */
export const keepFocus = (event: MouseEvent | PointerEvent) => event.preventDefault();

export const BUTTON =
  'touch-none select-none rounded-md border text-white transition-colors focus-visible:outline-2 focus-visible:outline-amber-300';
export const IDLE = 'border-white/20 bg-slate-950/70 hover:bg-white/10';
