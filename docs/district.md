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
| Main road, after A | Zebra crossing, sign 350 | Approaching a crossing; pedestrians step up as you approach |
| Second junction (B) | Priority road (306), side road has STOP (206) | Priority and stopping |
| North end (C) | Roundabout, signs 205 + 215 | Giving way, going round |
| East of the main road | 30 zone, signs 274.1 / 274.2 | Right before left, no signs or lines |

## Looks
Houses, pavements, lamps, trees, name plates and street furniture are drawn in `src/render/city/`.
The kind of road a house faces sets its character: shops on most ground floors of the main street,
mostly homes in the 30 zone and on the plain streets. All shop and street names are made up.

Solid street furniture (advertising columns, cabinets, bicycle stands) is listed in `district.ts`,
in the strip between the cycle track and the walkway: placed by hand around the first junction, by
rule on the other roads. Tests check that it stays off the road, leaves at least 2.5 m of pavement,
keeps clear of junctions, crowds nothing and stops a car.

## Outer roads
No road ends at a barrier. Plain streets and two more 30 zone stretches close the edges into loops.
Where only two roads meet, the node is a `bend`: the road just carries on, so there is no priority
rule, no indicator or shoulder check is asked for, and the examiner says to follow the road.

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
- No destinations or map display. Routes and instructions come only from [missions](missions.md) and
  the [mock exam](mock-exam.md).
- No pedestrian lights, turn arrows or lane markings at junctions.
- Lamps, trees, sign posts and street furniture are solid; kerbs are not.
