# Roadmap

Each milestone ends with: type check, tests, run in a browser, docs update, commit, push.

| # | Milestone | Done when |
|---|---|---|
| 1 | Foundation and first 3D scene | **Done 2026-12-18** |
| 2 | Drivable vehicle | Automatic car accelerates, brakes, steers, reverses; physics unit tests pass |
| 3 | Cockpit and controls | Speedometer, mirrors, indicators, glances, keyboard and on-screen input share one state |
| 4 | Road environment | Lane graph, junctions, lights, markings, first set of German signs |
| 5 | Traffic and rules | Right-before-left, red light, stop sign, speed, zebra crossing detected and tested |
| 6 | Manoeuvres | The class B basic manoeuvres (research tolerances first) |
| 7 | Scenarios and feedback | JSON missions, EN/DE explanations |
| 8 | Gamification | XP, badges, local progress |
| 9 | Mock exam | German instructions, no hints, report |
| 10 | Hardening | Performance, accessibility, E2E, documentation |

Recommended change: draft the scenario and rule-event formats during M4-M5, so M7 does not
force a rewrite. Manual gearbox is a later addition after M6.

## Milestone 1 scope
- `git init` (branch main), `.gitignore`, `README.md`
- Vite + React + TypeScript strict, ESLint, Vitest
- Folder skeleton and layer import rules
- R3F scene: straight road with German lane markings, simple buildings, sky, lights,
  fixed driver's-eye camera, C switches to an outside view (no driving yet)
- App shell with EN/DE switch and the "does not replace driving lessons" notice
- Tested pure modules: fixed-step loop (not yet driving anything), gaze zones, exam rule versions
- Added during the milestone: drag-to-look and a static cockpit outline
- Private GitHub repository and first push

Accept when: `npm run dev` shows the scene at about 60 fps on this Mac, `npm run typecheck`,
`npm test` and `npm run build` pass, and the repository is confirmed private.

Not included: physics, cockpit detail, signs, traffic.

## Dependencies for Milestone 1 (npm, project-local)
react, react-dom, three, @react-three/fiber, i18next, react-i18next, zustand;
dev: vite, @vitejs/plugin-react, typescript@~6.0, tailwindcss, @tailwindcss/vite, vitest,
eslint, @eslint/js, typescript-eslint, eslint-plugin-react-hooks, @types/node, @types/react, @types/react-dom, @types/three.
No system-level installs are needed.
