## Android field extension

See the [field setup and release gates](field.md). The original training baseline follows below. Field mode uses assigned crew GPS through POST /api/v1/position and admin turnaround through POST /api/v1/repeat. [Test evidence](evidence/field.log) covers a synthetic roster, assignment, a mocked location in Chromium, public ETA, stale reading rejection, passenger reconciliation and repeat dispatch preparation. No physical phone, cellular connection or real route was tested. To reproduce on an isolated training machine with the local sandbox database running, build the app and run `python tests/field.py` with Playwright and Chromium. This creates a new trial database on port 55432 and runs Next on port 3217.

# Phase 1 implementation plan
1. Use the DOCX as operational baseline. Model a simulated service in PostgreSQL and connect a bilingual finder and map to read-only arrival projections.
2. Exercise a complete trip and failure paths through isolated role sessions. Verify ledger and scoped streams.
3. Build reports and public information, review the motion, run release checks and document open dependencies.

All rows are phase 1 web. API paths below follow /api/v1. Native apps and hardware acceptance are phase 2. Test column identifies acceptance scenarios.

ID | Actor and surface | Resource or event | Record | Test | Status
---|---|---|---|---|---
01 | commuter via admin simulator | presence | waiting | repeated fix | Simulated · trip.py
02 | public and operator map | telemetry / stream | vehicles | GPS loss | Simulated · failures.py and math.test.mjs
03 | all boards | arrivals | vehicles | 26–28 | Implemented · trip.py and math.test.mjs
04 | dispatcher Live Operations | operations | stops | demand order | Implemented · dispatcher.png
05 | dispatcher → driver | commands | commands | 120 seconds | Simulated · trip.py, push requires foreground
06 | driver cab | operations | vehicles | warning | Implemented · driver.png
07 | driver cab | operations | routes / route_stops | stop order | Implemented · driver.png
08 | driver and dispatcher thread | messages | messages | scoped reply | Implemented · trip.py
09 | driver trip | trips | trips | lock | Implemented · failures.py
10 | dispatcher alerts | commands | alerts | manual dispatch | Simulated · pre-rostered buses, dispatcher.png
11 | admin reports | reports | events | windows | Simulated · seeded historical windows
12 | driver and conductor scanner | scans | events | duplicate | Simulated · trip.py and failures.py
13 | admin daily totals | reports | reports | ledger match | Implemented · worker.mjs and failures.py
14 | crew declaration and admin totals | scans | events | separate categories | Simulated · declaration UI, category logic in 001.sql
15 | admin comparison | reports | reports | utilization | Implemented · reports.png, demo denominator
16 | admin planning | reports | samples | insufficient data | Simulated · math.test.mjs and contracts.md
17 | operator and admin heatmap | reports | events | filters | Implemented · browser.py opens admin heatmap
18 | admin device panel | devices | devices | tamper | Simulated · failures.py
19 | conductor correction | corrections | events | bounds | Implemented · trip.py and failures.py
20 | admin boundary editor | stops | stops | overlap | Implemented · editor in staff.tsx, overlap logic in write.ts
21 | commuter web | arrivals / stream | vehicles / waiting | public projection | Implemented · browser.py and finder screenshots
