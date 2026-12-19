# BerlinDriveSim

A browser-based 3D driving simulator for practising ideas from the German Class B practical exam.
It runs locally on your own computer, with an English or German interface.

![Driver's view approaching a zebra crossing](docs/screenshots/phase3/02-zebra-after.jpg)

> **An experimental, personal learning project.** It is not a finished or commercial product, and not
> an official driving-school or examination tool. BerlinDriveSim has not been reviewed, validated or
> approved by a professional driving instructor or an official driving examination body. It does not
> replace a qualified instructor, real driving lessons or official exam preparation, and what it says
> about your driving can be wrong.
>
> BerlinDriveSim is an independent software project. It is not a driving school and does not offer
> professional driving instruction.
>
> **Deutsch:** BerlinDriveSim ist ein unabhängiges Softwareprojekt, keine Fahrschule und kein
> professioneller Fahrunterricht. Es ersetzt weder Fahrstunden noch die offizielle
> Prüfungsvorbereitung, und seine Bewertungen sind keine Prüfungsentscheidungen.

## What is in it
- A small invented town district with traffic lights, a roundabout, right-before-left junctions,
  a 30 zone, traffic, cyclists and pedestrians
- Driver's view and outside view, working mirrors, shoulder checks and indicators
- Simplified driving-rule checks with a driving log
- Three missions with a German examiner (text, and speech if your computer has a German voice)
- Practice grounds for the five Class B basic manoeuvres. Bay parking covers perpendicular parking
  only, not angled bays
- A mock exam with a report. It never says that you passed or failed
- XP and badges, saved only in your browser

## Run it
You need:
- [Node.js](https://nodejs.org) 22.13 or newer in version 22, version 24, or version 26 or newer
  (not 23 or 25)
- A desktop browser with WebGL2 and a keyboard. Only Google Chrome has been tested

```
git clone https://github.com/ankkaush/BerlinDriveSim.git
cd BerlinDriveSim
npm install
npm run dev
```

Then open http://localhost:5173. An internet connection is needed only to download and install;
the simulator itself uses no server, account or external service.

It has been developed and tested on a Mac (Apple M4). Windows and Linux should work but are untested.

## Controls
To drive off: hold **S**, press **4**, press **Space**, release **S**, then hold **W**.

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
| Hold , / . | Left / right shoulder check |
| Mouse drag | Look around |
| C | Driver's view / outside view |
| Esc | Close an open menu |
| Backspace | Back to the start |

Every driving action also has an on-screen control; pressing lower on a pedal presses it further.
The **Mirrors** button turns the on-screen mirror pictures on or off (larger while reversing).

### Self-driving tour
Open http://localhost:5173/?demo and press Start to watch the car drive itself around the district
for about four minutes, in full screen. It is for looking around or filming. **It is not an example
of correct exam driving:** for instance, it records no shoulder checks.

## Known limitations
- One small district, town driving only: no country roads, Autobahn or trams.
- Car physics, traffic and pedestrians are simplified.
- Error detection is incomplete and can be wrong. Several thresholds are the simulator's own choice,
  and it does not reproduce an examiner's judgement.
- No safety check or technical questions, no manual gearbox, no engine or road sounds.
- Stylised graphics, made in code. People and cyclists are very simple.
- No steering wheel, pedals or game controller. Not designed for phones or tablets.
- The 3D picture is demanding. Slower computers have not been measured and may run slowly or hot.
- Exam research reflects what was checked on 2026-12-18 and partly relies on older third-party
  copies of guidelines. A reform was approved with conditions on 18 December 2026; its final terms were not
  confirmed on 19 December. See [research](docs/research/reform-2027.md).
- Street, shop and place names are invented or generic. The district is not a map of real places.

## Development
| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser tests, using your installed Google Chrome ([details](docs/testing.md)) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint, including layer boundaries |
| `npm run build` | Type check and production build |
| `npm run check` | Type check, lint, unit tests and build |

The project was built with [Claude Code](https://claude.com/claude-code).

## Contributing
Ideas, bug reports and pull requests are welcome, though this is a spare-time project and replies
may be slow. Please run `npm run check` before opening a pull request. Add new art or other assets
only if you may license them, and record them in [ASSETS](docs/ASSETS.md). Contributions are
accepted under the same MIT licence as the project.

## Licence
[MIT](LICENSE). Libraries installed by npm keep their own licences.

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
