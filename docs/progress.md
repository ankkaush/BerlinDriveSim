# XP, badges and progress

Game points for safe driving. **There is no official points system**, and XP says nothing about
passing. Code: `src/rules/progress/progress.ts`.

| Attempt | XP |
|---|---|
| Mission, nothing noted | 100 |
| Mission, shoulder-check tips only | 70 |
| Mission with other rule errors | 40 |
| Mission with an error that can end a real exam | 0 |
| Exam style | 1.5 times the above |
| Manoeuvre with no errors found | 60 (with errors: 0) |

- Only your best result per mission-and-style or manoeuvre counts, so repeating cannot farm XP.
- Speed and time earn nothing. Wrong turns cost nothing.
- A level is 200 XP. All current content is worth 1050 XP.
- Eight badges; how to earn each is shown in the progress panel (**Level** button, top left).

## Storage
Saved in the browser's `localStorage` under `bds.progress`. Nothing is sent anywhere. Another
browser or cleared site data starts from zero. **Erase progress** asks for a second click.

## Limits
- XP depends on what the [driving checks](traffic-and-rules.md) can see.
- Free driving earns nothing.
- The stored values can be edited by anyone with the browser's developer tools.
