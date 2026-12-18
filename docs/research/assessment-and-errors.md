# Assessment and exam-ending errors

Accessed 2026-12-18. Source keys are in [README.md](README.md).

## Pass / fail
| Rule | Source | Type |
|---|---|---|
| Fail on: an error requiring immediate termination, or repetition/accumulation of minor or serious errors | A7 Nr. 2.5.2 | LAW |
| Fail and stop on: endangerment or damage; a termination error; accumulation | PRL 1.7 | GUIDE |
| Each task and observation category is rated Sehr gut / Gut / Ausreichend / Ungenügend; any Ungenügend fails | PRL 1.7 | GUIDE |

There is **no official points system**. XP in the app is a game mechanic and must be
shown as separate from the exam verdict.

**Provenance warning (2026-12-18):** the two PRL rows above come from a text extraction of a
copy that is marked as not allowing copying. It has not been re-opened. Treat them as
unconfirmed; the app does not rely on them for any stop condition.

## Exam-ending errors (selection, FAK, GUIDE)
- Running a red light
- Ignoring mandatory signs (e.g. stop sign)
- Ignoring right of way or priority
- No traffic observation (e.g. no side/rear check)
- Speeding without prompt correction: more than 5 km/h over in town, more than 10 km/h over outside; "prompt" means within 3 s
- Avoidably leaving the carriageway; using the oncoming lane without reason
- Overtaking in an unclear situation or where forbidden, including at a pedestrian crossing
- Turning from a lane marked for another direction
- Driving a roundabout the wrong way

The speeding figures are orientation values ("Orientierungswerte"), as the catalogue says of its
distances, speeds and times. The app labels its stop threshold a simulator rule.

## Orientation values (FAK, GUIDE; these are indicators, not law)
- Following distance: below half the speedometer value in metres is slight; below a quarter is considerable. Severity depends on correction within 3 s.
- Side clearance at 50 km/h: at least 1 m, plus 10 cm per further 10 km/h; 1.5 m to single-track vehicles and pedestrians. StVO §5(4) separately requires 1.5 m in town / 2 m outside when *overtaking* vulnerable users.

## Commonly reported weakness
Traffic observation, especially at junctions (ADAC interview, EDU, read only as a search summary).

## Consequence for the design
Observation is graded, so the player needs a way to look at mirrors and over the shoulder,
and the simulator must record those glances.
