# Basic manoeuvres

Five practice grounds, one per Class B basic manoeuvre, reached with **Practice** in the header.
Official requirements: [research/manoeuvres.md](research/manoeuvres.md). Code:
`src/content/manoeuvres/layouts.ts` (grounds), `src/rules/manoeuvres/attempt.ts` (checks).

The exam tests three: one of the two reversing tasks, and two of the other three (FeV Anlage 7).

## How an attempt is judged
The car must be stationary; press **Finish and check** (braking is judged by itself). The result
lists each check. The tasks follow the catalogue, but how each check is detected is the simulator's
own. Checks labelled "simulator rule" also use a threshold or rule the catalogue does not give:

| Criterion | Simulator rule |
|---|---|
| Observation (reversing, parking, turning) | A shoulder check at most 8 s before reversing or moving off, and at least one further check after |
| Roughly parallel | Within 7° |
| Reversing round the corner: tight arc, keeping right | No wheel more than 30 cm into the oncoming lane; ends inside the side road at most 1 m from the kerb |
| Correction move | Each new movement against the main direction |
| Braking applied abruptly | Full brake within 0.4 s of first touching it |
| Enough deceleration | Average at least 7 m/s² |
| Keeping the line | At most 0.5 m sideways |
| Turned around | Within 15° of the opposite direction |
| Contact | Touching anything fails the check, and ends a mock exam |

## Limits
- "No errors found" is not a pass. An examiner also judges how the manoeuvre was done.
- Practice grounds have no other traffic, so giving way while manoeuvring is not practised.
- The observation rule cannot tell whether the check was on the right side or well timed.
- Angle (diagonal) parking is not built; bay parking is perpendicular only.
- Ground sizes other than the 8 m gap are our own choices.
- Without keyboard or wheel finesse the reverse corner is tight: the turn-in point matters to
  within about half a metre.
