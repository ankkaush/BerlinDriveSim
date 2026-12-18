# Roadmap

Each milestone ends with: type check, tests, run in a browser, docs update, commit, push.

| # | Milestone | Done when |
|---|---|---|
| 1 | Foundation and first 3D scene | **Done 2026-12-18** |
| 2 | Drivable vehicle | **Done 2026-12-18** (speedometer and basic collisions included) |
| 3 | Cockpit and controls | **Done 2026-12-18** (mirrors, indicators, glances, on-screen controls) |
| 4 | Road environment | **Done 2026-12-18** (see [district](district.md)) |
| 5 | Traffic and rules | **Done 2026-12-18** (see [traffic and rules](traffic-and-rules.md)) |
| 6 | Manoeuvres | **Done 2026-12-18** (see [manoeuvres](manoeuvres.md)) |
| 7 | Scenarios and feedback | **Done 2026-12-18** (see [missions](missions.md)) |
| 8 | Gamification | **Done 2026-12-18** (see [progress](progress.md)) |
| 9 | Mock exam | **Done 2026-12-18** (see [mock exam](mock-exam.md)) |
| 10 | Hardening | **Done 2026-12-18** (see [testing](testing.md), [accessibility](accessibility.md)) |

## After the milestones
| Phase | Scope | State |
|---|---|---|
| 1 | Visual foundation: lighting, sky, materials, cars, trees, buildings, cockpit | **Approved 2026-12-18** |
| 2 | Berlin slice: first junction and its blocks ([plan](phase2-plan.md)) | **Approved** 2026-12-18 |
| 3 | Whole district ([plan](phase3-plan.md)) | **Built 2026-12-18**, awaiting review |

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
