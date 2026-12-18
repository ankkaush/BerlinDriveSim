# Missions

Reached with **Missions** in the header. Three routes through the district, each in two styles.

| Mission | Practises |
|---|---|
| Lights and a STOP sign | Signals, turning, sign 206 |
| Right before left | 30 zone, unsigned junctions, roundabout |
| Roundabout and crossing | Roundabout entry and exit, zebra crossing |

| Style | Examiner | Help |
|---|---|---|
| Learning | German, with English underneath when the interface is English | Tips before each junction, alerts, driving log |
| Exam style | German only | None until the debrief |

Choosing English or German for the interface gives the English-learning and German-learning
experiences. Exam style is a preview, not the mock exam (Milestone 9): no timing, manoeuvres or verdict.

## Writing a mission
A JSON file in `src/content/scenarios`: a `start.distance` along the first lane, and `route`, the
lane ids (`from>to`) in order. Each must be a successor of the one before (tested). Add the file to
`index.ts`, the id to `MissionId`, and `mission.<id>.title` / `goal` to both locales.

## How it runs
`src/rules/scenario/engine.ts` follows the car over the lane graph and derives the instruction for
the next junction. After another turn it plans the shortest way back; this is counted, not faulted.
On the last road it asks you to stop, and the debrief appears when the car is stationary.

## Spoken instructions
**Voice** reads the German instruction with a voice installed on the computer (network voices are
not used). The button is hidden if there is none. It is off until switched on.

## Limits
- Routes are fixed; there is no random route. Results are saved only as [XP and badges](progress.md).
- Instructions come only as "next junction" or a roundabout exit number; no lane-choice or parking requests.
- You must be in a right-hand lane for the engine to see which road you are on.
- Traffic is not scripted, so a given situation may not occur on a given run.
- The debrief repeats what the [driving checks](traffic-and-rules.md) noted, and has their limits.
