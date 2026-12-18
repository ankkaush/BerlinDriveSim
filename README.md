# BerlinDriveSim

A browser-based 3D practice simulator for the German Class B practical driving exam.

> It supplements professional driving instruction and real driving practice. It does not replace them,
> and it is not an official examination tool.

## Status
Milestone 1 (foundation): a first-person view of a street, look-around, an outside view and an
English/German interface. **The car does not drive yet.** There are no road signs, traffic or scoring.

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

## Controls so far
| Input | Action |
|---|---|
| Drag with the mouse | Look around; release to look ahead again |
| C or the view button | Driver's view / outside view |
| EN / DE | Interface language |

## Documentation
- [Architecture](docs/architecture.md)
- [Roadmap](docs/roadmap.md)
- [Research](docs/research/README.md)
- [Assets and licences](docs/ASSETS.md)
