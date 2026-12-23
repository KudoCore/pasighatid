# Pasig HATID • Android field guide

**Release status — controlled testing only.** The production build has passed a simulated trip in Chromium. CTDMO route approval, real Android road tests, hosting and operational acceptance are pending. Keep training and field systems on separate domains and databases. Treat the arrivals endpoint as public to everyone with network access. Restrict the whole trial site to approved participants.

## What to obtain from CTDMO

Copy [the blank roster](field-template.json) to private storage. Keep the approval record with the operator. The importer records the approver label and trusts the supplied coordinates. It cannot verify authorization.

| Section | Supply |
| --- | --- |
| approvedBy | Authorized reviewer or approval reference, 1–64 characters |
| stops | Unique ID using lowercase letters, digits or hyphens, display name, WGS84 decimal lat and lng, radius in meters (10–500). Supported bounds are 14.49–14.67 N and 121–121.18 E. Confirm safe boarding side and avoid overlapping stop circles. |
| routes | Unique ID, destination, cycle in whole round-trip minutes, stop IDs in travel order and one positive travel time in minutes per adjacent pair. For four stops supply three times. Create separate directions without repeated IDs within one direction. |
| users | At least one admin, dispatcher, driver and conductor. Unique staff IDs use 2–30 ASCII letters, numbers or underscores. Use operator IDs and keep personal details out of this file. |
| assignments | One active assignment per bus. Use positive integer fleet number and legal passenger capacity, unique device label, driver ID, conductor ID and route ID. Assign each crew member once. |

A repeat run reuses the same route, bus and crew. A change of direction or roster requires a reviewed assignment change. Plan a single direction for the first trial. Confirm dispatch procedures, shift changes, service hours and the responsible incident contact before departure.

## Equipment and staffing

Use one powered, GPS-capable Android phone with active data per bus for foreground tracking. Check location accuracy, automatic date/time, current Chrome, stable mount, cable and a fused USB supply rated for the vehicle's actual voltage. Ask fleet maintenance to verify the power installation. Keep the phone clear of airbags and driver sight lines. Provide a separate signed-in session for the other crew role and an office browser for dispatch. Never share accounts. Only the conductor should handle the tracking phone in motion. Drivers use controls while safely parked.

GPS measures position. Crew record boarding and alighting manually. There is no automatic passenger counter, live waiting queue or Pasig Pass integration. For unattended operation with the screen locked, evaluate a managed native Android tracking app or a vehicle-powered 4G GNSS tracker with local LTE support, documented API, device ID, timestamp, accuracy and SIM. A tracker needs an authenticated integration and road testing. For automatic counts, evaluate directional sensors at every door against a manual tally before procurement.

## Prepare a private installation

1. Use a clean extraction, Node 24, npm and a fresh supported PostgreSQL database. Run npm ci before setting NODE_ENV to production. Keep training files including .env.local away from this installation. Never run db/reset.mjs or the training worker command here.
2. Configure HATID_MODE=field on build, web and worker processes. Supply DATABASE_URL over verified TLS, NEXTAUTH_URL as the exact external HTTPS origin, and NEXTAUTH_SECRET as a random secret of at least 32 characters. Leave DEMO_PASSWORD unset. Use a secret manager. The default mode is training.
3. Give the bootstrap account database schema creation rights. For each user supply STAFF_PASSWORD_ followed by their exact ID, such as STAFF_PASSWORD_crew1. Use distinct random ASCII passwords of 16–64 characters. Keep them out of source and logs.
4. Run the following once from the project root. An existing hatid_field schema causes the import to fail. Review invalid input and retry only a failed, rolled-back import.

```sh
node db/field.mjs /private/approved.json
```

5. Remove bootstrap passwords from the service environment. Use restricted runtime database credentials with schema usage, required table and sequence access and no schema creation privileges. Use supervised processes for the last two commands, in separate terminals or services.

```sh
npm run build
npm start -- --hostname 127.0.0.1 --port 3000
NODE_ENV=production node db/worker.mjs
```

6. Terminate TLS on the same host or adapt the bind address for a private network. Preserve Host, Origin and forwarded protocol. Allow same-origin geolocation. Disable proxy buffering for /api/v1/stream and caching for API and staff pages. Test reconnects. Protect sign-in with upstream rate limits. Monitor worker failures, database saturation and stale buses. Verify encrypted backup restoration before using real data.
7. Check that staff pages say Pilot and that /api/v1/arrivals has field set to true, approved stops and no buses before dispatch. Stop if training records appear. Editing stop coordinates invalidates verification. The route is withheld until a database operator reviews and reapproves the affected records with CTDMO. Keep an audit trail. Do not reset to change the roster.

## First trip

1. Sign in through /staff/login. Dispatch selects the bus and sends the assignment. The parked driver acknowledges, confirms and starts the trip.
2. At the first approved stop, the assigned conductor taps **Share bus location**, grants precise location and waits for **Position received**. Use one sender only. Confirm the bus and arrival time from a separate rider browser.
3. Leave Chrome in front and the screen on. The page requests a wake lock and samples about every 15 seconds. The OS may suspend it. After lock, refresh, a lost connection or sign-in expiry, verify that timestamps advance and restart sharing if needed. Sessions last eight hours. Use the dispatch fallback if tracking fails.
4. Record each boarding and exit once. Verify successful saves. During outages keep a paper tally, reconcile with dispatch on recovery and check the count before retrying. Durable offline delivery is unverified.
5. Confirm arrival at each stop in sequence. The first fix must be inside the first circle. The default accuracy limit is 30 m. Late, implausible and out-of-order readings can be rejected. A missed circle can prevent advancement. Contact dispatch instead of relying on a wrong ETA. Tracking expires after three minutes without a fresh fix. Last coordinates can remain available until trip closure.
6. Stop sharing at the terminal. Reconcile the count to the actual empty bus before the parked driver closes the trip. Verify public removal. Admin can prepare the next identical run in History.

## Release decision

Record phone model, Android version, connectivity gaps, missed stops, arrival prediction errors, independent headcounts, battery and temperature during full shifts on each route. Test denied permissions, lock and unlock, signal loss, GPS drift, skipped stops, route changes, expired sessions and lost phones. ETA uses leg times and measured samples. Map segments join stops and do not provide road navigation.

Before public launch, obtain written acceptance criteria and sign-off from operations and privacy leads. Review location exposure, retention and deletion, account revocation, access logs, security, load under concurrent trips, recovery and fallback procedures. A device label does not authenticate hardware. Claims of device identity require further controls. If results are unsafe or unreliable, withdraw public access, stop sharing, revert to radio and manual dispatch and preserve incident records under the approved policy.
