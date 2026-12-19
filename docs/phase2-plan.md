# Phase 2 plan: the Berlin slice

_A planning record, kept as written apart from wording. "The owner" is the project's author._

Status: **built and approved 2026-12-18.** [Before and after](screenshots/phase2/).

Differences from the plan below: no bollards or litter bins (they were not among the approved solid
objects, and the street did not need them). Houses in the slice are also taller (four or five
storeys), which changes their look only; their footprints are unchanged.

## Goal
The first junction (traffic lights, at the start) and the blocks around it should read as Berlin,
not as a generic European town. The owner judges it by driving it, before anything goes district-wide.

Phase 1 already delivered much of the original Phase 2 list (old-building façades, shopfronts,
paving, kerbs, textures). This plan covers what is left.

## What gets built, inside the slice only
| Part | Content |
|---|---|
| Pavements | Large granite slabs with small-sett strips either side, tree pits |
| Ground floors | Shops with German signs and fictional names (Bäckerei, Apotheke, Späti), house entrances, house numbers |
| Façades | Three or four house types (bay windows, stucco bands, gateways) so neighbours differ |
| Street furniture | Advertising column, bicycle hoop stands, grey utility cabinets, litter bins, bollards |
| Trees and lamps | A linden shape, a Berlin-style lamp |
| Street names | Corner name plates with fictional names |

The slice is from about 60 m before to 60 m after the junction, on all arms.

## Rules for the work
- Everything is made in code. No downloads, paid assets or Blender.
- Lanes, road geometry, traffic, rules, missions and exam logic do not change.
- No new traffic signs, markings or signals: each of those carries a legal meaning.
- No copied logos, brands or protected designs.
- Nothing may hide a sign, signal or crossing from the driver's seat.

## One decision: are the new objects solid?
Cars can drive onto the pavement (kerbs are not solid).
- **Solid (recommended):** the column, cabinets and hoop stands stop the car, as lamps and trees do.
  This adds collision boxes, so the simulation snapshot changes once, on purpose. A test checks
  that nothing else in it moved.
- **Scenery only:** no simulation change, but the car passes through them.

## Order
1. Pavements and tree pits
2. House types and shop signs
3. Street furniture, lamps, lindens, name plates
4. Screenshots, drive, performance, tests

## Done when
- The owner drives the junction and agrees it reads as Berlin.
- Signs and signals are as readable as now, checked with before and after screenshots.
- All tests pass. The only simulation change is the added boxes, if solid was chosen.
- 60 fps at 1920×1200 on the M4; draw calls stay within the tested limit of 650 (about 520 now).

## Not included
The rest of the district (Phase 3), cockpit (4), people, cyclists and cars (5), trams, pedestrian
lights, and any new gameplay.

## Risks
- Code-made art has a ceiling. If the slice still looks generic, the next step would be sourced
  CC0 textures or models, each listed for approval first.
- People and cyclists will still look simple next to better streets. If that matters more than
  the streets, Phase 5 could go first.
