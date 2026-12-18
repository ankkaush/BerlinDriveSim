# The practice district

## One data file
`src/content/maps/district.json` lists the junctions and the roads between them. The lane graph
(`src/sim/world/roadNetwork.ts`) and everything drawn or solid (`src/content/maps/district.ts`)
are derived from it, so signs, markings, collisions and future rules cannot disagree.

Roads are straight and run north-south or east-west.

## What is where
| Place | Type | What to practise |
|---|---|---|
| Start, south end of the main road | | Moving off |
| First junction (A) | Traffic lights | Red, red-amber, green, amber; stop line |
| Main road, after A | Zebra crossing, sign 350 | Approaching a crossing (no pedestrians yet) |
| Second junction (B) | Priority road (306), side road has STOP (206) | Priority and stopping |
| North end (C) | Roundabout, signs 205 + 215 | Giving way, going round |
| East of the main road | 30 zone, signs 274.1 / 274.2 | Right before left, no signs or lines |

## Lane graph
Each road has one lane each way, with its speed limit and what applies at its end: signal,
priority, yield, stop or right-before-left. `successors` gives the reachable lanes and the turn;
`locateLane` says which lane the car is in. Rule checks read it.

## Simulator choices, not official values
- Light timing: red-amber 1 s, amber 3 s, all red 2 s, green 20 s (north-south) and 14 s
  (east-west). StVO §37 sets the order, not the durations.
- Lane, parking and cycle track widths; line, dash, stop line and zebra dimensions; sign sizes and
  exact positions; roundabout radius.
- Signs are drawn in code from their descriptions and are simplified.

## Limits
- Road users and rule checks are described in [traffic and rules](traffic-and-rules.md).
- No routes, destinations, map display or instructions.
- No pedestrian lights, turn arrows or lane markings at junctions.
- Lamps, trees and sign posts are solid; kerbs are not.
