# Pasig HATID

**For Android operations, start with the [field guide](docs/field.md) and [CTDMO roster](docs/field-template.json).** Field mode has a dedicated schema and requires approved inputs. It has passed synthetic testing only.

## Training environment

The instructions below apply to the original training release.

TakipBato · Pasig Catholic College · phase 1 academic simulation. Headcount and Arrival Tracking for Intelligent Dispatch. No city connection, official approval, payments, live positions or valid passes. Use synthetic data exclusively.

[Finder](docs/screens/finder-1440.png) · [Phone](docs/screens/finder-390.png) · [Operations](docs/screens/dispatcher.png) · [Traceability](docs/matrix.md) · [API](docs/openapi.json) · [Acceptance](docs/QA.md) · [Release review](docs/review.md)

## Run the demo

Use Node 24, npm and an unprivileged user. Tested on Linux x64. Run all commands from this directory. Use an isolated machine and keep access private. Installation downloads Next, the bundled PostgreSQL server and local fonts. No service key is needed.

1. Run `npm ci` and then `npm run db`. Wait for “HATID sandbox ready” and leave this terminal open. The launcher creates a private random .env.local on first run and a loopback PostgreSQL cluster at port 55432. The example file describes variables and is **not** needed by the operator. The launcher reads it as a template.
2. In another terminal run `npm run reset` and then `npm run worker`. Reset **drops the local hatid schema and all its enquiries and trips** and applies db/001.sql and deterministic fixtures. Do this only on the demo cluster. Worker runs the synthetic heartbeat, exact-deadline checks and daily rollup.
3. In a third terminal run `npm run dev` and open http://localhost:3000. Use the configured origin, including port. If running behind a trusted private proxy, set NEXTAUTH_URL to its exact origin and restart Next. Keep the database local.
4. At /staff/login use usernames **dispatcher**, **admin**, **driver**, **conductor**. Read DEMO_PASSWORD in the generated private .env.local, locally. These demo accounts share a random password. Do not publish this file. Use distinct browser profiles or isolated browser contexts. Tabs in one profile share authentication. Extra paired crews have suffixes 8, 17 and 21.
5. For a fresh defense, reset immediately before rehearsal, then reload all profiles. Waiting signals expire after 15 minutes. Demo clock and audit IDs are generated at runtime. Shut down Next and the worker before stopping the database with Ctrl+C.

For production checks run `npm run lint`, `npm run check`, `npm test`, `npm run build`, then `npm start` instead of dev. The production build disables crew sign-in and simulator mutations. Use NODE_ENV=production for the worker to suppress synthetic heartbeats. Do not deploy with demo data or accounts. A dedicated PostgreSQL instance can apply db/001.sql once using psql with ON_ERROR_STOP. Provision its own roles, users, approved source adapters and secrets independently. No automatic production provisioning is provided.

## Five-minute defense

| Time | Demonstration |
| --- | --- |
| 0:00–0:30 | Show Rosario at 6 min and 15/28. Switch to Maybunga where Bus 12 is positioned. Search is read-only. In dispatcher select Bus 12, enter “Proceed to Rosario” and confirm deployment. |
| 0:30–1:10 | Open driver Assignment to record delivery. Leave the command unconfirmed. In admin → Simulator send P-1 twice at Maybunga. The initial four become five. |
| 1:10–2:20 | Show the map, list-only route and the six-second example under Paano gamitin. Compare a historical heatmap with live estimates. The proximity count is not a ticket. Show dispatcher Messages, ask a question from the driver screen and reply. |
| 2:20–3:10 | At 120 seconds from send, the worker records one alert. Allow one stream tick. Confirm receipt in driver, then Start trip. Scan P-1 to board and try again. Only one seat changes. Compare Maybunga and the cab. |
| 3:10–4:00 | Conductor → Missed scan → +1. Driver → Alight → P-1. Verify 16/28. Show the conductor-only control and masked passenger ledger. |
| 4:00–5:00 | Admin → Devices → Bus-12 → hotspot down. Queue a correction, restore and sync. Reconcile the load before using Complete trip. Review audit and reports. Show the illustrative fleet calculation, then explain the approvals still needed. |

## Implementation map

```mermaid
flowchart LR
  Web[Public Next.js pages] -->|GET and SSE| Projection[Arrival projection]
  Staff[Staff workspaces] --> Auth[NextAuth credentials and session]
  Lab[Development simulators] --> Auth
  Auth --> API[Scoped v1 reads and writes]
  API --> DB[(PostgreSQL hatid schema)]
  Projection --> DB
  Worker[Command deadlines and daily worker] --> DB
  DB --> Reports[Manila reports and masked CSV]
  Reports --> API
  Mobile[Phase 2 mobile adapters] -.-> API
```

The database is authoritative. HTTP writes take a transaction advisory lock across the small demo ledger, compare a UUID and body fingerprint, check assignment and transition, update bounded occupancy and audit together, then commit. Reuse the identical body and UUID for a retry. A different request under the same UUID is a conflict. Failed attempts also receive records. Deployments are explicit commands on pre-rostered trips. Assignment moves Ready → Assigned → Confirmed → On-Going Trip → Trip Completed. Follow-up commands need their own receipt. Device health and the delivery timestamp are separate from driver consent to the command. Completed rows have a database trigger and late writes create exceptions. No automatic replacement bus is sent.

An app signal must include explicit consent and a valid test identifier. The nearest eligible center wins, sorted by stop code on equal distance. Defaults are a 30 m accuracy ceiling, immediate dwell for classroom testing, 30 seconds sustained exit and 900 seconds expiry. The current presence row contains a stop and TTL, no location trail. Repeated signals refresh one row. Withdrawal deletes it. Matched boarding deletes only that rider at that stop.

Trips and position are synthetic. ETA uses recent per-leg samples (last ten within seven days), remaining route order and straight-line distance fraction to the next stop. It is intentionally approximate. Missing or implausible fixes keep last coordinates. Tracking expires at three minutes. Bus 12 is available as a preview before formal confirmation. Pre-seeded occupancy represents a partial trip. Synthetic device time advances at fixed positions until manual telemetry overrides it.

See [contracts and metric definitions](docs/contracts.md), [motion workflow](motion/README.md) and [release gates](docs/review.md).
