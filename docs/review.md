# Launch review

Review date 2026-12-21, workspace clock. Responsible for this technical source check and draft inventory is Codex. Responsible human privacy reviewer, college project owner and CTDMO approver are unassigned. This is not a legal opinion or deployment clearance.

## Sources and decisions

* Functional Requirements DOCX sections 1–4 control the 21 functions, role grants and exceptions. The conductor role owns corrections despite the conflicting driver wording in the exception narrative. No driver override.
* Problem Statement PDF covers forms, repeated entry, hand counts, Viber and missing stop data. Objectives PDF and Term Paper pp. 8–9 supply context and SPED routes. The earlier physical waiting button and 23-function scope are superseded. SPED–Ligaya and SPED–Nagpayong endpoints are from the paper. Numbers, stop order, geometry, availability, trips, histories, pass IDs and names are synthetic. No directions until stop verification.
* Branding references 04–06 inform original mark and colors. Proxima Nova license was not supplied. Squada One and Source Sans 3 are bundled via Fontsource under OFL. Lucide supplies generic interface icons. Original bus symbol, river, map styling, poster and share artwork belong to this project. No team photographs, testimonials or logo permissions assumed.
* Local map is a custom raster rendering of OpenFreeMap planet 20261214_190122_pt z13 vector tiles, x6849–6853 y3758–3762. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. [OpenFreeMap](https://openfreemap.org/) supplies the OpenMapTiles schema. Leaflet renderer (BSD-2-Clause). Labels and colored lines are illustrative overlays. External attribution opens only on a click.
* Checked the NPC text of [RA 10173](https://privacy.gov.ph/data-privacy-act/) including sections 11–13, 16 and 20, [implementing rules](https://privacy.gov.ph/implementing-rules-regulations-data-privacy-act-2012/) on retention and rights, and [NPC Circular 2023-04](https://privacy.gov.ph/wp-content/uploads/2023/11/NPC-Circular-No.-2023-04_Guidelines-on-Consent_07Nov2023.pdf) on informed specific consent. Recheck [current circulars](https://privacy.gov.ph/pips-and-pics/advisories-circulars/), lawful basis per purpose, government identifier restrictions, children, DPIA, processor agreements, incident notices, security obligations, retention periods and rights verification before launch.

## Inventory

| Item | Purpose and access | Removal |
|---|---|---|
| Browser hatid-choice | Local yes/no choice, no identifier | Settings or clear site storage |
| NextAuth session, CSRF and callback cookies | Necessary staff authentication and origin protection. No advertising | Sign out, clear storage, session limit eight hours |
| Location lookup | Device-local nearest stop only on explicit permission | No coordinate history. Revoke browser permission in settings |
| Presence | Demo pseudonym and one current stop, staff see counts | Match, withdrawal, exit or timeout |
| Test passengers, crew messages and reports | Synthetic. Assigned accounts, aggregate dispatcher view and restricted admin reads. Masked passenger export | Local reset. Delete test cluster after evaluation |
| Enquiry | Test email and body stored locally for authorized DB operator, no email delivery | Worker purges after seven days or reset |
| Browser requests | First-party CSS, fonts, raster, video, API and stream. Next dev tooling may use first-party sockets. No third-party scripts | No analytics installed in browser |

Optional server-side GA4 Measurement Protocol is off without GA4_APPROVED, GA4_ID and GA4_API_SECRET. An affirmative browser choice permits a fixed finder_submit event with a new random per-event client field only. No URL, query, IP forwarding, pass, location, account, messages or staff telemetry. Withdrawal stops future sends. No live ID or consent approval was provided. Do not enable until endpoint, consent copy, vendor processing, deletion and network payloads are approved and retested.

## Release gates

* **Implemented** · Local responsive finder, bilingual help and policies, first-party media, contact persistence, server permissions, audited reads and exports, maps and list fallback, academic labels. Demo routes are noindex. Sitemap is intentionally empty. Login and staff are also disallowed in robots. Only WebSite structured data is used.
* **Simulated** · Vehicle and app signals, protected maintenance button, mock pass registry, device queue, browser notifications while the driver page is open, pre-rostered crews, historical planning and alerts. Browser notification permission and unattended delivery need separate tests.
* **Awaiting input** · Verified stop list and boundaries, route shapes and trip plan, city approval, staffed contact and response target, office and directions, organizational identity, media rights register, authentic reviews and consent, legal approval and human bilingual/accessibility review. Omitted these from publication. Use a supervised facilitator for test record access, correction, deletion or objection until a formal rights channel exists.
* **Deferred** · Android and iOS, genuine Pasig Pass adapter, push infrastructure, hardware tamper and field GPS tests, durable client queue across power loss, multi-instance rate limits, monitoring, backups, key rotation, refresh of official guidance, production accessibility and traffic sign-off. Approve safe stopped-driver interactions and permission withdrawal before field tests.
* **Inapplicable** · Paid fares, refunds, sales, business listings and physical stop demand buttons.
