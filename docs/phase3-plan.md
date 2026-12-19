# Phase 3 plan: the whole district

_A planning record, kept as written apart from wording. "The owner" is the project's author._

Status: **built (with solid furniture) and approved 2026-12-18.**
[Before and after](screenshots/phase3/).

One difference from the plan below: the 30 zone did not get more trees. Trees are solid, and the only
simulation change approved was the furniture. It has more window boxes instead.

## Goal
Every street of the practice district reads as Berlin, to the standard of the approved
[Phase 2 slice](screenshots/phase2/), and the streets can be told apart while driving.

## Trial measurement
Before writing this, the slice's houses, pavements, trees and lamps were switched on for the whole
district, measured, and reverted. M4, headless Chrome, device pixel ratio 2.

| | Now | Trial |
|---|---|---|
| Frame rate, capped | 60 fps | 60 fps |
| Draw calls per frame (limit 700) | about 650 | about 540 |
| Frame time uncapped, median, 1920×1200 | 10 ms | 11 ms |
| Longest frame at start-up | about 0.6 s | about 0.8 s |

Speed is not an obstacle on this machine. The trial did not include furniture outside the slice or
any new variety, so both will add some cost. Slower computers are still unmeasured.

## What gets built
| Street type | Where | Character |
|---|---|---|
| Main street | North–south through the lights and roundabout | Shops on most ground floors, lindens, full furniture |
| 30 zone | East side | Residential: house doors, few shops, more trees |
| Outer streets | West, south and north edges | Residential, a corner shop here and there |

- **Variety:** about 12 shopfronts instead of 6, a few more house colours and types, and a name for
  each street on the corner plates. All names made up.
- **Corners and roundabout:** houses that face the bends and the roundabout properly.
- **Clean-up:** the old plainer house and pavement code is removed.

## One decision: solid street furniture everywhere?
Solid columns, cabinets and bicycle stands were approved for the slice only.
- **Yes (recommended):** the same three objects across the district, in the same strip beside the
  walkway, with the same tests (off the road, 2.5 m of pavement left, clear of junctions, stops a car).
- **No:** outside the slice they are left out, and those pavements look emptier.

## Rules for the work
- Everything made in code; no downloads or paid assets.
- Road layout, lanes, traffic, signs, signals, rules, missions and exam logic do not change. The only
  simulation change is the added furniture boxes, if approved.
- No new signs, markings or signals.
- Nothing may hide a sign, signal, crossing or a vehicle coming from the right.
- Practice grounds for the manoeuvres are not touched.

## Order
1. Screenshots of fixed viewpoints, before any change
2. Main street
3. 30 zone and outer streets
4. Variety, names, furniture
5. Before-and-after screenshots, drive, tests, performance

## Done when
- The owner drives the loops and agrees it reads as one Berlin district.
- Signs and signals are as readable as before, checked at every junction.
- All tests pass, 60 fps at 1920×1200 on the M4, draw calls within 700, first frame within 1 s.

## Not included
Cockpit (4), people, cyclists and cars (5), dashboard, voice and later phases. No new roads.

## Risks
- The limits seen in Phase 2 (flat shop windows, simple trees, crude people) will show everywhere.
- Repetition is the main visual risk at this size. If it still feels copied after step 4, alternatives
  will be proposed, such as CC0 textures listed for approval.
