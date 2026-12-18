# Mock exam

**Mock exam** in the header. Code: `src/rules/exam/mockExam.ts`, `src/app/exam.ts`.

## What happens
1. A drive on a random route (any road of the district), with examiner instructions in German only.
2. Three basic manoeuvres: one reversing task and two others (FeV Anlage 7).
3. A report in the interface language.

No tips, alerts, driving log, translation of instructions or restart during the exam. It can be
abandoned. The buttons themselves and control messages follow the interface language.

## Length
"Full drive" uses the driving time of the law in force from `src/content/exam/classB.json`
(30 minutes on 2026-12-18). "Short drive" is 5 minutes, a simulator convenience.

## How it is reported
The report is never an examination result: nothing in the app says that you passed or failed,
because the official thresholds for smaller errors cannot be verified.

| Outcome | Meaning |
|---|---|
| Examination ended — critical error | A condition below stopped the exam at once |
| Errors recorded | Only errors that do not stop the exam here |
| No configured errors detected | The checks that exist noted nothing. Not a statement about the drive as a whole |

Each report lists **critical**, **recorded** and **not assessed** separately
(`src/rules/exam/report.ts`).

### Critical: stops the exam
Detection is the simulator's own in every row and can be wrong. "Catalogue" is the class B task
catalogue, a guideline read from a 2021 third-party copy, not law.

| Condition | Threshold as detected | Basis |
|---|---|---|
| Red light | Crossing the stop line on red or red-amber | Catalogue: exam-ending |
| STOP sign | Crossing the line without having stood still near it | Catalogue: ignoring a mandatory sign is exam-ending. "Stood still" is our detection |
| Right of way | Entering while a priority car is close | Catalogue: exam-ending when serious. **We cannot grade severity and stop for every case** |
| Much too fast | More than 5 km/h over for more than 3 s without a break | **Simulator rule**, based on the catalogue's orientation value (in town). The catalogue also expects a correction "in a normal traffic manner", which we do not judge |
| Collision (car, bicycle, person, object, kerb-side obstacle) | Any contact, however light | **Simulator rule** |
| Contact during a manoeuvre | Any contact | **Simulator rule** |

The FeV (Anlage 7 Nr. 2.5.2, law) says an error requiring termination ends the test; it does not
list those errors.

### Recorded: does not stop the exam
More than 3 km/h over for 1 s (simulator threshold), missing indicator, indicating on entering a
roundabout, pedestrian at a zebra crossing, cyclist when turning right, and failed manoeuvre
checks. The catalogue ends an exam for a clear priority error against a pedestrian or cyclist; we
cannot judge how serious a case was, so the report says so and only records it.

### Not assessed: never changes the outcome
- Observation. Glance detection is too rough; what it noticed is listed for information. The
  catalogue treats a missing traffic observation as exam-ending.
- Following distance and side clearance, lane keeping, overtaking, communication beyond the
  indicator, safety check and technical questions, outside town and Autobahn.
- Manoeuvres not reached.

## Differences from the real exam
- No safety check, technical questions, driving outside town or Autobahn.
- Manoeuvres come after the drive, on separate grounds, not during it. No retry.
- One small district, with unscripted traffic.
- Mock exams give no XP and are not saved; the report is gone when you close it.
