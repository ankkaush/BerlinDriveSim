# Vehicle physics

Code: `src/sim/vehicle/` (model and parameters), `src/sim/world/` (collisions). No React or Three.js.

## Model
- Fixed 120 Hz step; the drawn pose is interpolated between the last two steps.
- Longitudinal: drive force (limited by traction and power) or idle creep, against rolling
  resistance, air drag, engine braking, foot brake, handbrake and park lock. Resistance only pulls
  speed towards zero, so braking cannot push the car backwards.
- Lateral: kinematic bicycle model about the rear axle. **Tyres never slip.** To stay believable,
  the road-wheel angle is limited so lateral acceleration never exceeds 4 m/s². Full steering
  input means "as much as is comfortable at this speed".
- Automatic gearbox P R N D. Leaving P needs the brake; P, and changes of direction, need the car
  to be stopped.
- Collisions: flat oriented boxes. A move that would overlap is undone and speed set to zero.

## Parameters (`params.ts`) - engineering assumptions, not data for a real car
| Parameter | Value |
|---|---|
| Mass / wheelbase / size | 1400 kg / 2.65 m / 4.35 x 1.8 m |
| Max acceleration / wheel power | 3.5 m/s² / 80 kW |
| Top speed forward / reverse | 180 / 20 km/h |
| Creep | 6.5 km/h |
| Foot brake / handbrake | 9 / 3.5 m/s² |
| Rolling resistance / drag area | 0.012 / 0.65 m² |
| Max road-wheel angle / steering ratio | 35° / 15.5 |
| Keyboard pedal travel | throttle 55 %, brake 60 %; 100 % with Shift |

## Not modelled
Tyre slip, understeer, ABS behaviour, weight transfer, suspension, gradients, gear changes and
engine speed, manual clutch, kerbs (they can be driven over with no effect), damage.
A dynamic tyre model, mentioned in the first architecture proposal, has been deferred: nothing in
urban exam driving needs it yet.

## Tuning notes
Judged so far by tests and scripted browser driving only. Steering feel, pedal ramps and
self-centring need a person at the keyboard.
