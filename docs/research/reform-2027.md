# Pending reform (affects mock exam mode)

Researched 2026-12-18, updated 2026-12-19. Facts are restated in our own words from the official
sources listed below.

## In force now (FeV Anlage 7 Nr. 2.3) (LAW, A7)
Class B practical exam: at least **55 min in total, 30 min of driving**. The simulator uses these.

## The government draft (BR-Drucksache 365/26, 2026-06-10) (DRAFT, BR365)
The Fahrschulmodernisierungs-Verordnung as submitted to the Bundesrat. **Not the law in force.**

- Class B and BE practical exam: 40 min in total, 25 min of driving (Article 3 no. 26).
- Entry into force (Article 10): 2027-07-01 in general, which covers the exam duration. Some parts
  were to start on 2027-01-01, among them the new training ordinance, and some later.

## Bundesrat approval, 2026-12-18
- The Bundesrat approved the ordinance subject to numerous conditions (*Maßgaben*) that change its
  content (BRK; also reported by the federal government, BREG).
- The committees had recommended, among much else (BR365/1, recommendations only):
  - removing the shortening of the practical exam, or failing that setting class B at 50 min in
    total with 25 min of driving (nos. 71 and 72);
  - different entry-into-force dates (nos. 83 and 84).
- **Which of these the Bundesrat adopted is not yet known**, so neither the draft's 40/25 min nor
  its dates can be relied on.

## Final resolution text: not available on 2026-12-19
The Bundesrat announced publication of the resolution for **Monday 2026-12-21** (BRK).

## Promulgation and effective date: open
No promulgation is assumed here, and the Federal Law Gazette has not been searched. No effective
date is assumed.

## Sources (accessed 2026-12-18 and 2026-12-19)
| Key | Source |
|---|---|
| A7 | https://www.gesetze-im-internet.de/fev_2010/anlage_7.html |
| BR365 | https://dserver.bundestag.de/brd/2026/0365-26.pdf |
| BR365/1 | https://dserver.bundestag.de/brd/2026/0365-1-26.pdf |
| BRK | https://www.bundesrat.de/DE/plenum/bundesrat-kompakt/26/1071/42.html |
| BREG | https://www.bundesregierung.de/breg-de/aktuelles/kabinett-startet-reform-fahrschulausbildung-2431088 |

**Design consequence:** exam duration, driving time and task selection live in a versioned config
file (`src/content/exam/classB.json`) with a legal status and dates, never in code. It is unchanged:
the reform entry stays "approved, not promulgated" with no start date. Re-check after 2026-12-21.
