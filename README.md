# BerlinDriveSim

A browser-based 3D practice simulator for the German Class B practical driving exam.

> It supplements professional driving instruction and real driving practice. It does not replace them,
> and it is not an official examination tool.

## Status
All ten planned milestones are built: a small district with traffic and driving-rule checks, three
missions, practice grounds for the five Class B basic manoeuvres, XP and badges, and a mock exam
with a report. Interface in English or German. It is an early version, not a finished product.

## Known limitations
- One small district, town driving only: no country roads or Autobahn.
- Error detection is simplified and can be wrong. It does not reproduce an examiner's judgement.
- No safety check or technical questions, no manual gearbox, no engine or road sounds.
- Stylised graphics: textures and models are made in code. People and cyclists are very simple.
- Keyboard and on-screen controls only; no wheel, pedals or game controller.
- Tested in Chrome on an Apple M4 desktop only.
- Exam rules reflect what was checked on 2026-12-18. A reform is planned; see
  [research](docs/research/reform-2027.md).

## Run it
Needs Node.js 22.12 or newer.

    npm install
    npm run dev

Open http://localhost:5173. After installation it works without an internet connection.

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests, using your installed Google Chrome |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint, including layer boundaries |
| `npm run build` | Type check and production build |
| `npm run check` | Type check, lint, unit tests and build |

## Controls
| Key | Action |
|---|---|
| W / S | Accelerate / brake (partial pedal) |
| Shift + W / S | Full throttle / emergency brake |
| A / D | Steer left / right |
| Q / E | Left / right indicator (again to cancel) |
| 1 2 3 4 | Gear P R N D |
| Space | Handbrake on / off |
| Hold ↑ | Rear-view mirror |
| Hold ← / → | Left / right side mirror |
| **Mirrors** button | Mirror pictures on screen (on by default, larger in reverse) |

**Self-driving tour** (for showing or filming the district): add `?demo` to the address, for
example http://localhost:5173/?demo, and press Start.
| Hold , / . | Left / right shoulder check |
| Mouse drag | Look around |
| C | Driver's view / outside view |
| Esc | Close an open menu |
| Backspace | Back to the start |

To drive off: hold S, press 4, press Space, release S, then W. Every action also has an on-screen
control; pressing lower on a pedal presses it further.

## Documentation
- [Architecture](docs/architecture.md)
- [Testing and performance](docs/testing.md)
- [Accessibility](docs/accessibility.md)
- [Roadmap](docs/roadmap.md)
- [The practice district](docs/district.md)
- [Mock exam](docs/mock-exam.md)
- [Missions](docs/missions.md)
- [XP, badges and progress](docs/progress.md)
- [Basic manoeuvres](docs/manoeuvres.md)
- [Traffic and rule checks](docs/traffic-and-rules.md)
- [Vehicle physics](docs/vehicle-physics.md)
- [Controls, mirrors and observation](docs/controls-and-observation.md)
- [Research](docs/research/README.md)
- [Assets and licences](docs/ASSETS.md)
