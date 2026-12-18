# Accessibility

## What works
- English and German interface, with the page language set to match; examiner text marked German.
- Every menu and button can be reached with Tab and pressed with Enter. Escape closes header menus.
- Driving, gears, indicators, mirrors and shoulder checks all have keys.
- Warnings and results are exposed as status or alert messages. Colour is never the only signal for
  a result: text or a ✓ / ✗ goes with it.
- Panels scroll and stay clear of the driving controls.
- Optional spoken examiner, where the computer has a German voice.

The automated audit (axe, WCAG 2.1 A and AA rules) reports nothing on the screens it visits. That
is a limited check, **not** a statement of conformance.

## Limits
- The simulator is visual. It cannot be used with a screen reader alone.
- Keys cannot be remapped, and there is no game controller, wheel or pedal support yet.
- Space is the handbrake, so it does not press a focused button. Use Enter.
- The on-screen wheel and pedals need a pointer; the keyboard does the same job.
- Glances and pedals are "press and hold", with no toggle alternative.
- Not tested with screen readers, screen magnification, high-contrast modes, or people with
  disabilities. Phone and narrow-window layouts are not tested.
