# Mobile-ready interface and metrics

Base /api/v1. See openapi.json, the public client below and the signed-in Python examples in tests/trip.py. Staff authentication uses the NextAuth CSRF and credentials flow under /api/auth. The cookie is HttpOnly and scoped by NextAuth. Secure deployments use a secure cookie prefix. Browser mutations require the configured Origin and JSON. Session identity and role revision are verified server-side. For native clients, plan an approved device-bound authentication flow before real deployment. Demo injection currently requires admin. Event IDs are random UUIDs generated once per logical action.

```js
const snapshot = await fetch('/api/v1/arrivals').then(r => r.json())
const channel = new EventSource('/api/v1/stream')
channel.onmessage = event => console.log(JSON.parse(event.data).at)
channel.close()
// On a signed-in development admin page only
const signal = {id:crypto.randomUUID(), rider:'P-1', consent:true, lat:14.577, lng:121.0865, accuracy:5}
const send = body => fetch('/api/v1/presence', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)})
await send(signal)
await send(signal)
```

A stream emits complete snapshots about every three seconds. Reconnection gets the latest projection. Example fragment from a simulated arrival reads `{"id":12,"capacity":28,"onboard":15,"etas":{"maybunga":0,"rosario":6}}`. Missing stop key means already passed or not served. Null ETA means tracking or travel time unavailable. UTC ISO timestamps use Z. Report filters take YYYY-MM-DD in Asia/Manila. Audit and passenger pages take a nonnegative offset and return up to 100 records per request. CSV exports the current filter and page. Thread and alert histories are capped at 100. An admin reveal uses a separate audited POST. Never use real names, pass data or credentials in the simulator.

The demo scanner recognizes the local fixture namespace P-1 through P-100 and designated vehicle test ranges. P-9999 is expired. Other values are rejected. No real QR verification occurs. Manual anonymous boarding can be marked declared non-resident or unknown. For missed scans, use a correction first, then explicitly link the later scan to the adjustment. A linked event counts as a boarding with zero additional occupancy. Marking “Separate passenger” asserts a different person. A matched alighting needs a previous boarding. Hotspot-down captures eligible submissions in a server-side device queue for this simulation. After restore use Sync. Entries are replayed in server arrival order once, with conflicts surfaced separately. A disconnected browser without a server connection needs future client persistence.

## Metric dictionary

| Label | Grain and computation |
| --- | --- |
| Waiting | Active opted-in sessions within each stop TTL. Live route heatmap sums its stops. Shared stops can appear on several routes. |
| Boarded, alighted | Count accepted events per trip, route, stop and Manila hour. Daily passengers served means boardings, including anonymous riders. |
| Unique riders | Distinct non-null test IDs boarding on the day. Anonymous boardings cannot be deduplicated. |
| Residents, declared, unknowns | Disjoint boarding categories for mock-validated residents, manually declared non-residents and no verified status. |
| Occupancy | Stored onboard count after accepted changes. Ledger reconstruction uses sum of net_change. Corrected is signed adjustment volume. Linked counts scans associated with earlier corrections. |
| Availability | Available below capacity minus configured threshold. Limited with 1–2 seats remaining by default. Full at capacity. No seat guarantee. |
| Average load and utilization | Mean of event-after counts per trip, stop and hour cell, then equal-weighted cell mean divided by the first current route vehicle capacity for the comparison. Use only with homogeneous demo vehicles. Historical load samples use recorded seats. No time weighting. |
| Peak and low | Largest and smallest boarding total among recorded hours. A one-hour series can show the same value twice. Heatmap empty hours show zero recorded events, not proof of zero demand. |
| Delivery and acknowledgement | Separate server timestamps. Alert deadline equals command creation plus 120 s, unique per command. Worker polling and SSE delivery add display latency. |
| Fleet | Route-hour means across the previous seven dates, observed load, waiting and separately identified unserved backlog. At least three dates of labeled backlog required. Lower use and weak off-peak volume warrant review before adding vehicles. Active trips are the existing supply proxy. |

### Worked planning example

For a 60-minute window, 45 projected boardings and five **additional** unserved riders require 50 seats. A 28-seat bus at 85% target offers floor(23.8) = 23 usable seats. Round up 50/23 to three departures. A 90-minute round trip requires ceil(3 × 90/60) = five buses. Two already running leave three additional. The test in tests/math.test.mjs reproduces this. Never add the entire waiting estimate to expected boardings. The seeded historical backlog is illustrative and independent. Current waiting alone does not identify who remains unserved. New samples with unknown backlog suppress a recommendation when evidence runs out. Cycle times and target factor require field validation.
