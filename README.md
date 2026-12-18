# BerlinDriveSim

A browser-based 3D practice simulator for the German Class B practical driving exam.

> It supplements professional driving instruction and real driving practice. It does not replace them,
> and it is not an official examination tool.

## Status
Milestone 2: a drivable automatic car on one street, with speedometer, collisions, look-around,
an outside view and an English/German interface. There are no road signs, traffic, rules or
scoring yet.

## Run it
Needs Node.js 22.12 or newer.

    npm install
    npm run dev

Open http://localhost:5173. After installation it works without an internet connection.

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint, including layer boundaries |
| `npm run build` | Type check and production build |
| `npm run check` | All of the above checks |

## Controls
| Key | Action |
|---|---|
| W / S | Accelerate / brake (partial pedal) |
| Shift + W / S | Full throttle / emergency brake |
| A / D | Steer left / right |
| 1 2 3 4 | Gear P R N D |
| Space | Handbrake on / off |
| Backspace | Back to the start |
| C | Driver's view / outside view |
| Mouse drag | Look around |

To drive off: hold S, press 4, press Space, release S, then W. Indicators (Q/E) and on-screen
controls come in Milestone 3.

## Documentation
- [Architecture](docs/architecture.md)
- [Roadmap](docs/roadmap.md)
- [Vehicle physics](docs/vehicle-physics.md)
- [Research](docs/research/README.md)
- [Assets and licences](docs/ASSETS.md)
