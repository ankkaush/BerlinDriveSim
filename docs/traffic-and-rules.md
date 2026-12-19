# Traffic and rule checks

## Road users
- **Cars (12)** circulate on the lane graph. They obey lights, signs,
  right-before-left and the roundabout, stop for pedestrians and keep a distance.
- **Cyclists (3)** ride straight along the cycle tracks of the main road and stop at the lights.
- **Pedestrians** step up to a zebra crossing as the learner approaches, at most every 8 s.

Traffic is deterministic: the same inputs give the same traffic (`src/sim/traffic`). It steps with
the car at 120 Hz. Cars never move into the player.

## What is checked
`src/rules/driving/monitor.ts`. Results appear as alerts and in the driving log, with no score.

| Check | Fires when | Basis |
|---|---|---|
| Red light | Front crosses the stop line on red or red-amber | §37 |
| No full stop | Crosses a STOP line without having stopped within 6 m of it | Sign 206 |
| Right of way | Drove into a junction while traffic with priority was in it or under 3.5 s away | §8, §9 |
| Speeding | More than 3 km/h over the limit for over 1 s | §3; margin is a simulator choice |
| Much too fast | More than 5 km/h over for over 3 s; counts as exam-ending | Task catalogue (guideline) |
| Zebra crossing | Reaches the crossing while someone waits or crosses | §26 |
| Cyclist | Turns right across a cyclist going straight on | §9 |
| No indicator | Turned at a junction without signalling | §9 |
| Indicating into roundabout | Indicator on when entering | §8(1a) |
| Shoulder check (tip) | No check on the turning side shortly before or during the turn | Customary practice |
| Collisions | Car, cyclist, pedestrian or scenery | |

## Not checked
Staying in lane and on the right side, driving on pavements or cycle tracks, amber lights,
following distance, stopping and parking rules, indicating out of a roundabout (unverified duty),
indicating for lane changes or moving off, mirror checks, and hesitating or blocking others.

## Limits
- The checks are simplified and have only been tried on staged situations. They are not an examiner.
- A turn is judged when the car leaves the junction, so its alerts come then.
- Other drivers assume the learner goes straight on.
- A driver that has waited 6 s at a junction goes if nothing is inside it, to avoid deadlock.
- Whether crossing traffic meets the learner at a particular junction is left to chance. Cars are
  not scripted to create situations, in missions or elsewhere.
