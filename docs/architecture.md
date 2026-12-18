# Architecture (approved 2026-12-18)

## Layers
Dependencies point downwards only. `sim` and `rules` are pure TypeScript with no React, Three.js or DOM.

    ui (React, Tailwind, i18n)        render (R3F scene, cockpit, mirrors)
                    \                 /
                     app (game loop, stores, input adapters)
                    /        |        \
              scenarios -> rules  ->  sim
                             |
                      content (JSON: maps, scenarios, exam config, locales)

## Data flow per tick
    keyboard / on-screen -> ControlInput
      -> sim.step(state, controls, dt=1/120)   vehicle, traffic, signals
      -> rules.evaluate(snapshot, history)     -> RuleEvent[] {ruleId, severity, data}
      -> mission / exam runner -> feedback and report (translation keys, never text)

Renderer reads interpolated state each frame. High-frequency state is read without
React re-renders; Zustand holds only UI-rate state.

## Decisions
| Topic | Choice | Reason |
|---|---|---|
| UI / build | React 19.3, Vite 8, Tailwind 4 | Current and compatible |
| Language | TypeScript **6.0**, strict | 7.1 exists, but typescript-eslint supports <6.1 |
| 3D | three 0.187, R3F 9.8 (WebGL2), drei sparingly | R3F 9 requires React <19.4; v10 is pre-release |
| Vehicle physics | **Own kinematic bicycle model** (dynamic tyres deferred) | Low-speed parking and creep must be predictable and unit-testable |
| Collisions | Own 2D box tests first; Rapier only if 3D physics is needed | The world is essentially flat; fewer moving parts |
| State | Zustand 5 | Small, usable outside React |
| i18n | i18next + react-i18next, typed keys | EN/DE, UI language separate from examiner language |
| Tests | Vitest; Playwright in the installed Chrome | Rules and physics are pure functions |
| Persistence | localStorage / IndexedDB | No backend |
| Content validation | Hand-written checks now; zod if scenario files need it | Reject bad JSON at load |

### Alternatives rejected
- **Rapier raycast vehicle:** quick to start and handles collisions and terrain, but tyre tuning is
  indirect, community reports mention creep on slopes while braked, and tests need WASM.
- **@react-three/rapier:** 2.2.0 pins rapier3d-compat 0.19.2 (core is 0.21.0). Not needed yet.
- **Game engine (Unity, Godot):** better tooling, but leaves the web stack you asked for.

## Observation system
Looking is graded in the real exam, so head direction is simulation data.

- `sim/observation/gaze.ts` holds the head pose, its limits and the zones for road, interior mirror,
  side mirrors and both shoulder checks. Zones are data, supplied per cockpit model.
- Built: drag-to-look, deliberate glances, working mirrors and a time-stamped check log that the
  rules can read later. See [controls and observation](controls-and-observation.md).
- Later: rules such as "shoulder check within a few seconds before turning" (M5).
- A glance counts only if it was really performed; no rule may infer it from other input.

## Exam requirements
`content/exam/classB.json` holds versions with a legal status: `proposed`,
`approved-not-promulgated`, `enacted-not-yet-in-force`, `in-force`, `superseded`.
Only enacted versions can apply to an exam. A proposal whose planned date has passed is reported
as needing review and is **not** applied. After a change in law: check the promulgated text, then
update status, dates, figures and sources.

## Rendering seams
The renderer only reads state: `VehiclePose` and `HeadPose`. Replaceable on their own:

| Part | Component | Later |
|---|---|---|
| Cockpit | `render/vehicle/CockpitShell` | glTF model, instruments, mirrors |
| Car body | `render/vehicle/CarShell` | glTF model |
| Light and sky | `render/lighting/Daylight` | time of day, weather |
| Environment | `render/environment/*`, fed by `content/maps` | props, lane graph |
| Surfaces | `render/materials/*`: textures painted in code, laid out in world metres | image textures |

## Vehicle model
See [vehicle-physics.md](vehicle-physics.md). Kinematic bicycle model with a speed-dependent
steering limit; the live simulation is `app/driveSession.ts`, stepped once per frame before drawing.
React state only receives the few values the on-screen display shows.

## Controls
`event.code` is used so German QWERTZ keyboards behave the same. Keyboard and on-screen controls
write the same vehicle inputs. The keys are listed in the README.

## Folder structure
    src/
      app/          game loop, stores, mode flows (practice, mission, exam)
      sim/          vehicle, traffic, observation, world, fixed-step loop
      rules/        driving checks, manoeuvres, missions, exam, progress
      render/       Three.js scene, cockpit, mirrors, environment
      input/        keyboard and on-screen input
      ui/           React panels and controls
      i18n/         setup and locales
      content/      maps, manoeuvre layouts, scenarios, exam config, car
    e2e/            browser tests
    docs/

Unit tests sit next to the code they test.

## Risks
| Risk | Impact | Mitigation |
|---|---|---|
| Keyboard driving feels twitchy | High | Input ramping, speed-sensitive steering, tune early in M2 |
| Shoulder checks and mirror use awkward on desktop | High | Glance keys plus mouse look; prototype in M3 |
| Mirrors add three extra scene renders | High | Low-resolution targets and a reused shadow map; measured at 60 fps on an M4 |
| Traffic AI grows without bound | High | Scripted, deterministic actors on lane graphs |
| Cockpit and car assets | Medium | Build simple original geometry; CC0 assets only after per-file check |
| German signs and DIN 1451 lettering | Medium | Draw SVGs from official definitions; verify each file and font licence |
| Road and lane data model is hard to change later | Medium | Lane graph with stop lines and priority designed in M4 before content |
| Exam reform in 2027 | Medium | Versioned exam config |
| Outdated or unofficial scoring sources | Medium | Source labels; never claim official scoring |
| Motion discomfort | Low | Adjustable field of view, no forced head bob |
