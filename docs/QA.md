## Android field extension

See the [field setup and release gates](field.md). The original training baseline follows below. Field mode uses assigned crew GPS through POST /api/v1/position and admin turnaround through POST /api/v1/repeat. [Test evidence](evidence/field.log) covers a synthetic roster, assignment, a mocked location in Chromium, public ETA, stale reading rejection, passenger reconciliation and repeat dispatch preparation. No physical phone, cellular connection or real route was tested. To reproduce on an isolated training machine with the local sandbox database running, build the app and run `python tests/field.py` with Playwright and Chromium. This creates a new trial database on port 55432 and runs Next on port 3217.

# Phase 1 test evidence

Environment used Node 24, a local PostgreSQL server, Next.js App Router and desktop Chromium through Python Playwright. Fixtures only. No Git repository or history was present. The checked-in lockfile is intended for npm ci. Test scripts use localhost:3000. Python tests require Playwright and /usr/bin/chromium. Do not run reset against retained records.

| Check | Result and scope |
| --- | --- |
| Migration and reset | Local PostgreSQL schema and seven historical dates seeded repeatedly |
| Unit | Three Node tests cover boundary states, planning math, hour grouping, distance, route order and unavailable GPS |
| tests/trip.py | Four authenticated HTTP sessions. Duplicate presence, 403 for passenger reads by operator and driver, wrong crew and role controls, command delivery, single overdue alert after a real 121 s wait, two-way messages, ack, start, scan replay, correction and alighting passed. All read 16/28. |
| tests/failures.py | Run directly after trip.py. Invalid, expired, unreadable and malformed codes, linked correction, upper and lower bounds, GPS loss and restore, simulated tamper and maintenance, outage queue and deduplication, completion lock and late exception passed. Bus 12 had 18 boarding events after extra tests and zero final net load. |
| tests/concurrency.py | Fresh seed. Four concurrent +1 requests on Bus 8 starting at 26. Two HTTP 200 and two 409. Load ended at 28. |
| tests/browser.py | Chromium keyboard search and focus return, map selection, mobile route navigation, bilingual FAQ counts, video controls, failed enquiry retaining form input, retry and thank-you route. Separate staff browser profiles, admin navigation and screenshots. |
| tests/links.py | 46 linked public and localized pages checked for canonical URL, noindex and social metadata. 404, unauthenticated API and staff stream, robots and sitemap checked separately. |
| tests/security.py | Searched compiled static files and local build and service logs for configured database URL, password and session secret, and public arrival JSON for private keys. No match. This is a limited check. |
| Consent | Chromium recorded no external HTTP requests on the unconfigured finder before choice, on refusal, acceptance and withdrawal. Real GA4 transport remains untested. |
| Motion | See motion/qa.txt, motion/strip.jpg and motion/README.md. Silent WebM and MP4. Poster remains visible until play. |
| Screens | See screens/finder-{320,390,768,1024,1440}.png and named staff captures. Horizontal document bounds checked by browser script. |

## Reproduce

Use the three terminals described in README. On an isolated copy run the following in a fourth terminal.

```sh
npm run reset
python tests/trip.py
python tests/failures.py
npm run reset
python tests/concurrency.py
npm run reset
python tests/links.py
python tests/browser.py
python tests/shots.py
npm run lint
npm run check
npm test
npm run build
python tests/security.py
```

## Limits

The test fixture covers a current trip for an already rostered crew. No city dispatch connector, physical maintenance button, hardware signature, offline native queue or phone push service was exercised. The simulator buffers during **simulated hotspot loss** only. Sync conflicts create exceptions for review rather than reconstructing unknown event order. Human review of completed records, real consent and media, screen readers, 200–400% zoom, bilingual terminology, field networking and full WCAG conformance is still needed. Event timestamps use server time. Synthetic feeds do not imply live motion. Server worker polls at 500 ms and displays refresh on an approximately three-second cadence. The initial command deadline is stored exactly at send time plus 120 s.

While testing, an unhydrated form caused synthetic inputs to appear in a local GET. Forms now declare POST and the public contact and credentials submit buttons stay disabled until mounted. A 503 retry test then returned 201 and redirected to a URL without enquiry fields. A streamed missing-page response initially returned 200. Removing the route-level loading boundary restored a 404 status. A cold mobile video click could precede hydration. The buttons now wait for the client and offer WebM and MP4.

### Additional checks

tests/contrast.py uses relative luminance for seven core foregrounds against white. Minimum contrast measured 5.96:1 and maximum 13.41:1. Bright accent blue is reserved for non-body elements. Verified both social images are 1200 × 630, the Apple icon is 180 × 180 and the PNG favicon is 64 × 64. Media and layout checks are representative rather than certification. Triggered error tests used synthetic data only.

The final combined browser run passed. A direct database check found exactly one synthetic test enquiry after retry and eight report records (seven seeded historical days generated by the worker plus today's requested report). The starting Bus 12 projection returned 15/28. No physical devices or municipal credentials were used.
