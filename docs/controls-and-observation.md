# Controls, mirrors and observation

## One state, two inputs
Keyboard and on-screen controls call the same actions (`src/app/actions.ts`) and are merged once
per frame (`src/input/virtualInput.ts`). The on-screen wheel, pedals, gear selector, handbrake and
indicators display the simulation state, so they follow whichever input is used. Where both press
a pedal, the deeper press wins; a held on-screen wheel overrides A/D.

## Indicators
90 flashes a minute. Self-cancels after the wheel has turned past 25 % of its travel in the
signalled direction and returned below 8 %. Gentle lane changes therefore do not cancel it, as in
a real car.

## Mirrors
Three rear-facing cameras fixed to the car, drawn to textures every frame and flipped as a mirror
would be (`src/render/vehicle/Mirrors.tsx`; positions and angles in `src/content/cars/compact.ts`).
The side mirrors leave a blind spot alongside the car, covered by a unit test.

Simplifications: flat mirrors with a fixed viewpoint, so the picture does not shift as the head
moves; no adjustment; the right mirror is larger than on a real car. The view narrows while
glancing at a mirror so that it can be read.

The same pictures are also shown on screen, because a monitor is much narrower than what a driver
can see: the right mirror from the driver's seat, all three in the outside view, and all three,
larger, while in reverse. The **Mirrors** button turns them off. Seeing a picture on screen is not
logged as a check; only looking (arrow keys or dragging) is.

## Observation log
`src/sim/observation/tracker.ts` records each check: zone, start time, duration, speed, gear,
indicator and source.

| Source | Meaning |
|---|---|
| `glance` | A check key or button: a deliberate head movement to one zone |
| `freeLook` | Dragging the view around |

A zone counts after the gaze has rested on it for 0.3 s, so sweeping past does not count. A
mirror visible at the edge of the forward view is not a check. Nothing is judged or penalised yet.

The 0.3 s dwell, the gaze zones, head speed and the 4 s on-screen tick are simulator choices, not
official examination values.

## Limits
- A tick confirms that the head turned, not that the driver saw or understood anything.
- A free look and a glance both register; later rules decide whether a free look is enough.
- The log is kept in memory only and is cleared by Backspace or a reload.
- Touch multi-press (wheel and pedal together) has not been tested on a touch device.
