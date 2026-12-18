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
| Frame time | 16.7 ms median, about 17 ms at the 95th percentile (60 fps, the display limit) |
| First 3D draw from a local server | about 0.3 s |
| Draw calls per frame, main view and three mirrors | about 385 |
| 20 rounds between practice ground and district | no growth in GPU objects; JS heap levelled at 16 MB |

No rendering changes were made, since there was nothing to fix on this machine. Slower computers
have not been measured. Likely first steps there: draw mirrors every other frame, merge the meshes
of moving cars, lower the shadow map size. The bundle is one file, about 370 kB gzipped.
