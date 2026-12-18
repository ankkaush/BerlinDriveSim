# Testing and performance

| Command | What it covers |
|---|---|
| `npm run check` | Type check, lint (including layer rules), unit tests, production build |
| `npm run test:e2e` | Builds, serves and drives the app in Google Chrome |

End-to-end tests need Google Chrome installed; Playwright uses it and downloads no browser.
On a machine without it, run `npx playwright install chromium` and remove `channel` from
`playwright.config.ts`.

## What the end-to-end tests cover (`e2e/`)
Every test also fails on a console error or uncaught exception.

- Driving off and stopping with the keyboard; the remembered interface language
- Starting a practice manoeuvre and a mission
- Mock exam: German instructions, no log, no restart, abandoning, a critical error ending it,
  report wording in both languages
- Automated accessibility audit, menu use by keyboard
- A budget on draw calls per frame

## Not covered by automated tests
- A manoeuvre or a mock exam **driven well** from start to finish; a full 30-minute drive
- How the 3D picture looks, and whether signs and markings are readable
- How driving feels
- Safari, Firefox, phones and tablets

## Performance
Measured 2026-12-18 on an Apple M4, Chrome, 1440×900 at device scale 2:

| Measure | Result |
|---|---|
| Frame time, frame rate capped as normal | 16.7 ms median and 95th percentile (60 fps), also at 1920×1200 |
| Frame time, uncapped, 1440×900 | 7 ms median, 13 ms at the 95th percentile (3 ms before the visual upgrades) |
| Frame time, uncapped, 1920×1200 | 10 ms median, 12 ms at the 95th percentile |
| First frame, which prepares textures and shaders | about 0.6 s |
| Draw calls per frame, main view and three mirrors | about 650 at the start (615 before the outer roads); the test limit is 700 |
| Triangles per frame, including mirrors and shadows | about 3.7 million (2.3 million before the outer roads) |

Slower computers have not been measured. Likely first steps there: draw mirrors every other frame,
lower the shadow map size, drop window detail in the mirrors. Memory growth over repeated rounds was
last measured before the visual upgrade. The bundle is one file, about 380 kB gzipped.

## Visual comparison
[Before and after the visual upgrade](screenshots/phase1/), from the same positions.
