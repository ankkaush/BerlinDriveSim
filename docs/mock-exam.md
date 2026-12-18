# Mock exam

**Mock exam** in the header. Code: `src/rules/exam/mockExam.ts`, `src/app/exam.ts`.

## What happens
1. A drive on a random route (no dead ends), with examiner instructions in German only.
2. Three basic manoeuvres: one reversing task and two others (FeV Anlage 7).
3. A report in the interface language.

No tips, alerts, driving log, translation of instructions or restart during the exam. It can be
abandoned. The buttons themselves and control messages follow the interface language.

## Length
"Full drive" uses the driving time of the law in force from `src/content/exam/classB.json`
(30 minutes on 2026-12-18). "Short drive" is 5 minutes, a simulator convenience.

## How it ends and what the report says
- An error of a kind that ends a real exam stops the exam at once: red light, STOP sign, right of
  way, more than 5 km/h too fast for over 3 s, or a collision (guideline sources, see
  [research](research/assessment-and-errors.md)). Touching something in a manoeuvre does too.
- **Not passed**: such an error. **Errors**: other errors or unfinished parts. **No errors found**:
  nothing noted. The report never says "passed", because no number of smaller errors is defined.
- The exam-ending decision rests on simplified detection and can be wrong.

## Differences from the real exam
- No safety check, technical questions, driving outside town or Autobahn.
- Manoeuvres come after the drive, on separate grounds, not during it. No retry.
- Missed observation is reported but does not end the exam, although the guideline treats it as
  exam-ending: the detection is too rough.
- One small district, with unscripted traffic.
- Mock exams give no XP and are not saved; the report is gone when you close it.
