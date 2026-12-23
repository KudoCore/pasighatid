"use client";
import { useState, useEffect, useRef, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import { Brand, Capacity } from "./shell";
import { Snapshot, clock, Stop, meters } from "@/lib/model";
import dynamic from "next/dynamic";
import { TriangleAlert, ArrowRight, UsersRound } from "lucide-react";
const MapView = dynamic(() => import("./map"), { ssr: false });
type Row = Record<string, any>;
async function api(k: string, body?: Row) {
  const r = await fetch(
    "/api/v1/" + k,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: crypto.randomUUID(), ...body }),
        }
      : { cache: "no-store" },
  );
  const j = await r.json();
  if (!r.ok) throw Error(j.error || "Retry");
  return j;
}
export function Login({ demo, en }: { demo: boolean; en: boolean }) {
  const router = useRouter();
  const [ready, enable] = useState(false);
  useEffect(() => enable(true), []);
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <section className="page login">
      <h1>{en ? "Staff sign-in" : "Para sa kawani"}</h1>
      <p>Pasig HATID · TakipBato</p>
      <form
        method="post"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          try {
            const r = await signIn("credentials", {
              ...Object.fromEntries(new FormData(e.currentTarget)),
              redirect: false,
            });
            if (r?.ok && !r.error) {
              router.replace("/staff");
              return;
            }
          } catch {}
          set(
            en
              ? "Unable to sign in. Check credentials."
              : "Hindi makapasok. Suriin ang account.",
          );
          wait(false);
        }}
      >
        <label>
          Username
          <input name="username" required autoComplete="username" />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={busy || !ready} className="primary">
          {en ? "Sign in" : "Mag-sign in"} <ArrowRight size={18} />
        </button>
      </form>
      {demo && <p>Local demo · dispatcher / admin / driver / conductor</p>}
    </section>
  );
}
function Table({
  items,
  children,
}: {
  items: Row[];
  children?: (r: Row) => React.ReactNode;
}) {
  if (!items?.length) return <p>No records in this selection.</p>;
  return (
    <div className="scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {Object.keys(items[0]).map((k) => (
              <th key={k}>{k.replaceAll("_", " ")}</th>
            ))}
            {children && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((r, i) => (
            <tr key={i}>
              {Object.entries(r).map(([k, v]) => (
                <td key={k}>
                  {typeof v === "string" && /^\d{4}-\d\d-\d\dT/.test(v)
                    ? new Date(v).toLocaleString("en-PH", {
                        timeZone: "Asia/Manila",
                      })
                    : String(v ?? "—")}
                </td>
              ))}
              {children && <td>{children(r)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function fields(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  const form = e.currentTarget,
    values: Row = Object.fromEntries(new FormData(form));
  form.querySelectorAll("input[type=number]").forEach((n) => {
    const f = n as HTMLInputElement;
    values[f.name] = Number(f.value);
  });
  return values;
}
export default function Staff({ initial }: { initial: Row }) {
  const [live, set] = useState(initial),
    [note, notify] = useState(""),
    [offline, network] = useState(false),
    [busy, wait] = useState(false),
    [sid, choose] = useState(
      initial.data.stops.find((s: Stop) => s.id === "rosario")?.id ||
        initial.data.stops[0]?.id,
    ),
    [tid, assign] = useState(1),
    [sorted, sort] = useState(true);
  const { user, alerts, trips, commands, messages, pending } = live,
    data: Snapshot = live.data,
    role = user.role,
    admin = role === "admin",
    dispatch = role === "dispatcher",
    crew = !admin && !dispatch,
    driver = role === "driver";
  const tabs = admin
    ? [
        "Overview",
        "Stops",
        "Fleet & routes",
        "History",
        "Passengers",
        "Reports",
        "Heatmap",
        "Devices",
        "Users",
        "Settings",
        "Audit",
        ...(live.demo ? ["Simulator"] : []),
      ]
    : dispatch
      ? [
          "Live Operations",
          "Stops",
          "Trips",
          "Messages",
          "Alerts",
          "Occupancy",
          "Heatmap",
        ]
      : [
          "Assignment",
          ...(driver ? ["Messages"] : []),
          live.demo ? "Scanner" : "Passengers on board",
        ];
  const [tab, show] = useState(tabs[0]),
    t: Row | undefined = trips.find((r: Row) => r.id === tid) || trips[0],
    trip = t?.id,
    stop = data.stops.find((s) => s.id === sid)!,
    line = data.routes.find((r) => r.id === t?.route),
    bus = data.buses.find((b) => b.id === t?.bus);
  const name = (id: string) => data.stops.find((s) => s.id === id)?.name;
  const sent = useRef(new Set<number>());
  useEffect(() => {
    const stream = new EventSource("/api/v1/stream?staff=1");
    stream.onmessage = (e) => {
      set(JSON.parse(e.data));
      network(false);
    };
    stream.onerror = () => network(true);
    return () => stream.close();
  }, []);
  useEffect(() => {
    if (!driver || !t?.hotspot || !t?.power || t.maintenance) return;
    for (const c of commands)
      if (!c.delivered && !sent.current.has(c.id)) {
        sent.current.add(c.id);
        api("receipt", { command: c.id, trip: c.trip })
          .then(() => {
            if (
              "Notification" in window &&
              Notification.permission === "granted"
            )
              new Notification("HATID · New route instruction");
          })
          .catch(() => sent.current.delete(c.id));
      }
  }, [driver, commands, t]);
  async function act(k: string, b: Row = {}, confirm = false) {
    if (
      busy ||
      (confirm &&
        !window.confirm(
          "Confirm " +
            (b.action || k) +
            " for " +
            (b.trip ? "trip " + b.trip : "this record") +
            "?",
        ))
    )
      return;
    wait(true);
    notify("");
    try {
      const r = await api(k, b);
      notify(r.record ? Object.values(r.record).join(" · ") : r.message);
      set(await api("operations"));
      return true;
    } catch (e) {
      notify((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const pick = (s: Stop) => {
    choose(s.id);
    const candidate = trips.find(
      (v: Row) =>
        v.state === "Ready" &&
        data.buses.find((b) => b.id === v.bus)?.etas[s.id] !== undefined,
    );
    if (candidate) assign(candidate.id);
  };
  const select = (
    <label>
      Assignment
      <select value={trip || ""} onChange={(e) => assign(+e.target.value)}>
        {trips.map((v: Row) => (
          <option key={v.id} value={v.id}>
            Bus {v.bus} ·{" "}
            {data.routes.find((r) => r.id === v.route)?.destination} · {v.state}
          </option>
        ))}
      </select>
    </label>
  );
  const queue = (
    <section className="paper">
      <div className="spread">
        <h2>Stop queue</h2>
        <button onClick={() => sort(!sorted)}>
          {sorted ? "Demand ↓" : "A–Z"}
        </button>
      </div>
      <p>
        {data.field ? "Choose a stop" : "Estimated waiting"} · {clock(data.at)}
      </p>
      {[...data.stops]
        .sort((a, b) =>
          sorted ? b.waiting - a.waiting : a.name.localeCompare(b.name),
        )
        .map((s) => (
          <button
            className="stopRow"
            aria-pressed={s.id === sid}
            key={s.id}
            onClick={() => pick(s)}
          >
            <span>
              {s.name}
              {s.waiting >= data.urgent && (
                <small className="full">
                  <TriangleAlert size={15} /> Urgent
                </small>
              )}
            </span>
            {!data.field && <strong>{s.waiting}</strong>}
          </button>
        ))}
    </section>
  );
  const thread = (
    <>
      {dispatch && (
        <form
          method="post"
          onSubmit={(e) => {
            const f = e.currentTarget;
            void act(
              "commands",
              { trip, body: fields(e).body, confirm: true },
              true,
            ).then((ok) => ok && f.reset());
          }}
        >
          <label>
            Instruction to {t?.driver}
            <input
              name="body"
              required
              maxLength={400}
              placeholder="Enter route instruction"
            />
          </label>
          <button
            className="primary"
            disabled={
              busy ||
              !t?.hotspot ||
              !t?.power ||
              t.maintenance ||
              (t.state === "Ready" && t.onboard >= t.capacity)
            }
          >
            {t?.state === "Ready" ? "Confirm deployment" : "Send command"}
          </button>
        </form>
      )}
      {commands
        .filter((c: Row) => c.trip === trip)
        .map((c: Row) => (
          <div className="notice" key={c.id}>
            <strong>
              #{c.id} ·{" "}
              {c.ack ? "Acknowledged" : c.delivered ? "Delivered" : "Sent"}
            </strong>{" "}
            · {clock(c.at)}
            <p>{c.body}</p>
            {driver && !c.ack && (
              <button
                disabled={!c.delivered}
                onClick={() =>
                  act(
                    "trips",
                    { trip, action: "ack", command: c.id, confirm: true },
                    true,
                  )
                }
              >
                Confirm receipt
              </button>
            )}
          </div>
        ))}
      <form
        method="post"
        onSubmit={(e) => {
          const f = e.currentTarget;
          void act("messages", { trip, body: fields(e).body }).then(
            (ok) => ok && f.reset(),
          );
        }}
      >
        <label>
          Trip message
          <input name="body" required maxLength={400} />
        </label>
        <button disabled={busy}>Send message</button>
      </form>
      {messages
        .filter((m: Row) => m.trip === trip)
        .map((m: Row) => (
          <p key={m.id}>
            <strong>{m.actor}</strong> · {clock(m.at)}
            <br />
            {m.body}
          </p>
        ))}
    </>
  );
  const details =
    t && bus && line ? (
      <section className="paper">
        {!crew && select}
        <h2>
          Bus {bus.id} · {line.destination}
        </h2>
        <p>
          {t.state} · Trip {trip}
        </p>
        <p className="load">
          <UsersRound size={18} />{" "}
          <b>
            {bus.onboard}/{bus.capacity}
          </b>
          <Capacity bus={bus} en limit={data.limited} />
        </p>
        {bus.capacity - bus.onboard <= data.limited && (
          <p className="full">Consider additional service.</p>
        )}
        {!bus.tracking && (
          <p className="full">
            {bus.fix
              ? "Last GPS fix · " + clock(bus.fix)
              : "Waiting for the first GPS signal"}
          </p>
        )}
        {(!t.hotspot || !t.power || t.maintenance) && (
          <p role="alert">
            Device offline. Scan and correction events will queue.
          </p>
        )}
        {pending.some((p: Row) => p.trip === trip) && (
          <button onClick={() => act("sync", { trip })}>
            Pending sync · Reconnect &amp; process
          </button>
        )}
        {dispatch && (
          <>
            <h3>
              {stop.name} {!data.field && " · " + stop.waiting + " waiting"}
            </h3>
            <p>
              {bus.etas[sid] === null
                ? "Updating…"
                : bus.etas[sid] === undefined
                  ? "Outside upcoming stops"
                  : bus.etas[sid] + " min"}
            </p>
            <p>
              Available on this route ·{" "}
              {trips
                .filter(
                  (v: Row) =>
                    v.state === "Ready" &&
                    v.hotspot &&
                    v.power &&
                    !v.maintenance &&
                    v.onboard < v.capacity &&
                    data.buses.find((b) => b.id === v.bus)?.etas[sid] !==
                      undefined,
                )
                .map((v: Row) => "Bus " + v.bus)
                .join(", ") || "None"}
            </p>
          </>
        )}

        {driver && (
          <>
            <button
              onClick={() => {
                if ("Notification" in window)
                  Notification.requestPermission().then((p) =>
                    notify("Browser notifications · " + p),
                  );
              }}
            >
              Enable notifications
            </button>
            {["Confirmed", "On-Going Trip"].includes(t.state) && (
              <button
                className="primary"
                onClick={() =>
                  act(
                    "trips",
                    {
                      trip,
                      action: t.state === "Confirmed" ? "start" : "complete",
                      confirm: true,
                    },
                    true,
                  )
                }
              >
                {t.state === "Confirmed" ? "Start trip" : "Complete trip"}
              </button>
            )}
          </>
        )}
        {(dispatch || driver) && thread}
        {crew && (
          <ol>
            {line.stops.map((s) => (
              <li key={s}>
                {name(s)} {s === t.stop ? "· current stop" : ""}
              </li>
            ))}
          </ol>
        )}
      </section>
    ) : (
      <section className="paper">
        No active assignment. Completed trips are locked.
      </section>
    );
  const approaching = data.buses.filter(
    (b) => b.etas[sid] != null && b.etas[sid]! <= 6,
  );
  const [reason, why] = useState("Missed scan");
  const scanner = t && (
    <section className="paper">
      <h2>{live.demo ? "Practice scanning" : "Record passengers"}</h2>
      {live.demo && <p>Practice pass P-1 · passenger on board P-1201</p>}
      <form
        method="post"
        onSubmit={(e) => {
          const v = fields(e);
          void act("scans", {
            trip,
            ...v,
            manual: v.mode !== "pass",
            declared: v.mode === "declared",
            link: Number(v.link),
            separate: v.link === "separate",
          });
        }}
      >
        <label>
          Event
          <select name="kind">
            <option value="board">Board</option>
            <option value="alight">Alight</option>
          </select>
        </label>
        <label>
          Method
          <select name="mode" defaultValue={live.demo ? "pass" : "unknown"}>
            {live.demo && <option value="pass">Practice pass</option>}
            <option value="declared">Self-declared non-resident</option>
            <option value="unknown">Anonymous · unknown</option>
          </select>
        </label>
        {live.demo && (
          <label>
            Pass code
            <input name="pass" defaultValue="P-1" />
          </label>
        )}
        <label>
          Reconcile
          <select name="link">
            <option value="">Check for missed scans</option>
            <option value="separate">Separate passenger</option>
            {live.corrections.map((c: Row) => (
              <option value={c.id} key={c.id}>
                #{c.id} · {c.delta} · {c.reason}
              </option>
            ))}
          </select>
        </label>
        <button className="primary" disabled={busy}>
          Record event
        </button>
      </form>
      {!driver && (
        <>
          <h3>Count correction only</h3>
          <select
            aria-label="Reason"
            value={reason}
            onChange={(e) => why(e.target.value)}
          >
            {["Missed scan", "No pass", "Count correction"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {[-1, 1].map((delta) => (
            <button
              key={delta}
              onClick={() => act("corrections", { trip, delta, reason }, true)}
            >
              {delta > 0 ? "+1" : "−1"}
            </button>
          ))}
        </>
      )}
    </section>
  );
  return (
    <>
      <header>
        <div className="wrap top">
          <Brand />
          <span className="demo">
            {data.field ? "Pilot" : "Training"} · {role}
          </span>
          <button
            style={{ marginLeft: "auto", color: "white" }}
            onClick={() => signOut({ callbackUrl: "/staff/login" })}
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="wrap ops">
        <div className="tabs">
          {tabs.map((s) => (
            <button
              key={s}
              aria-pressed={s === tab}
              onClick={() => {
                show(s);
                notify("");
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="spread">
          <h1>{tab}</h1>
          <span>{clock(data.at)} PHT</span>
        </div>
        <p className="guide">
          {
            (
              {
                "Live Operations":
                  "Choose a stop, then select a bus and send the driver an instruction.",
                Assignment:
                  "Confirm your assignment before departure. Use the controls only while parked.",
                Messages:
                  "Send a message to the crew or dispatcher assigned to this trip.",
                Overview:
                  "Check which buses need attention before reviewing reports.",
                Stops: admin
                  ? "Select a stop to check its location and boundary."
                  : "Choose a stop to see approaching buses.",
                Scanner:
                  "Record one passenger at a time. Use corrections only for a missed count.",
                Heatmap:
                  "Darker cells show busier hours. Select a date to compare stops.",
              } as Record<string, string>
            )[tab]
          }
        </p>
        {dispatch && (
          <div className="sr" role="status">
            {stop.name} ·{" "}
            {approaching
              .map((b) => "Bus " + b.id + " in " + b.etas[sid] + " min")
              .join(", ")}
          </div>
        )}
        {crew && data.field && t?.state === "On-Going Trip" && (
          <PhoneGPS key={trip} trip={trip} />
        )}
        {offline && <p role="alert">Stream interrupted · reconnecting</p>}
        {note && (
          <div role="status" className="notice">
            {note} <button onClick={() => notify("")}>Dismiss</button>
          </div>
        )}
        {alerts[0] && (
          <button
            className="full"
            onClick={() => show(admin ? "Overview" : "Alerts")}
          >
            <TriangleAlert size={18} /> {alerts[0].body}
          </button>
        )}
        {tab === "Live Operations" && (
          <div className="workspace">
            {queue}
            <div className="mapbox">
              <MapView
                en
                all
                route={line?.id || data.routes[0].id}
                data={data}
                selected={sid}
                onPick={pick}
              />
            </div>
            {details}
          </div>
        )}
        {tab === "Stops" &&
          (!admin ? (
            <div className="pair">
              {queue}
              {details}
            </div>
          ) : (
            <Editor data={data} act={act} />
          ))}
        {[
          "Assignment",
          "Messages",
          "Scanner",
          "Passengers on board",
          "Trips",
        ].includes(tab) && (
          <div className="pair">
            {details}
            {crew ? (
              tab === "Scanner" || tab === "Passengers on board" ? (
                scanner
              ) : (
                <section className="paper">
                  <h2>Passengers</h2>
                  <p>
                    Open the passenger log to record boarding and alighting.
                  </p>
                  <button
                    className="primary"
                    onClick={() =>
                      show(live.demo ? "Scanner" : "Passengers on board")
                    }
                  >
                    Record passengers
                  </button>
                </section>
              )
            ) : (
              <section className="paper">
                <Table items={trips} />
              </section>
            )}
          </div>
        )}
        {tab === "History" && data.field && (
          <section className="paper">
            <h2>Start another run</h2>
            <p>
              Reuse the same bus, route and crew after the previous run closes.
            </p>
            {live.history
              .filter(
                (r: Row, index: number) =>
                  !trips.some((t: Row) => t.bus === r.bus) &&
                  live.history.findIndex((v: Row) => v.bus === r.bus) === index,
              )
              .map((r: Row) => (
                <button
                  key={r.id}
                  onClick={() =>
                    act("repeat", { trip: r.id, confirm: true }, true)
                  }
                >
                  Prepare Bus {r.bus} · Route {r.route}
                </button>
              ))}
          </section>
        )}
        {tab === "Overview" && (
          <section className="paper">
            <h2>Bus locations</h2>
            <Table
              items={data.buses.map((b) => ({
                bus: b.id,
                signal: b.tracking ? "Connected" : "Waiting for GPS",
                fix: b.fix,
                load: b.onboard + "/" + b.capacity,
              }))}
            />
            <h2>Alerts</h2>
            <Table items={alerts} />
            <h2>Exceptions</h2>
            <Table items={live.exceptions} />
          </section>
        )}
        {tab === "Alerts" && (
          <section className="paper">
            <Table items={alerts} />
          </section>
        )}
        {["Heatmap", "Reports", "Passengers", "Audit", "Occupancy"].includes(
          tab,
        ) && <Report key={tab} tab={tab} admin={admin} data={data} act={act} />}
        {admin && (
          <Admin tab={tab} live={live} act={act} trip={trip} select={select} />
        )}
      </main>
    </>
  );
}
type Act = (
  key: string,
  b: Row,
  confirm?: boolean,
) => Promise<true | undefined>;
function Editor({ data, act }: { data: Snapshot; act: Act }) {
  const [s, edit] = useState(data.stops[0]),
    [fresh, add] = useState(false);
  const overlaps = data.stops.filter(
    (a) => a.id !== s.id && meters(s, a) < s.radius + a.radius,
  );
  return (
    <div className="pair">
      <section className="paper">
        <label>
          Stop
          <select
            value={fresh ? "new" : s.id}
            onChange={(e) => {
              add(e.target.value === "new");
              edit(
                data.stops.find((a) => a.id === e.target.value) || {
                  ...s,
                  id: "",
                  name: "",
                },
              );
            }}
          >
            <option value="new">Register a new stop</option>
            {data.stops.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <form
          method="post"
          onSubmit={(e) => {
            e.preventDefault();
            act("stops", {
              ...s,
              slug: s.id,
              edit: !fresh,
              confirm: overlaps.length
                ? window.confirm("Save overlapping boundary?")
                : false,
            }).then((ok) => ok && add(false));
          }}
        >
          {(["id", "name", "lat", "lng", "radius"] as const).map((k) => (
            <label key={k}>
              {k === "radius" ? "Radius (m)" : k}
              <input
                required
                disabled={k === "id" && !fresh}
                value={s[k]}
                type={typeof s[k] === "number" ? "number" : "text"}
                step="any"
                onChange={(e) =>
                  edit({
                    ...s,
                    [k]:
                      typeof s[k] === "number"
                        ? +e.target.value
                        : e.target.value,
                  })
                }
              />
            </label>
          ))}
          {overlaps.map((a) => (
            <p key={a.id} role="alert">
              Overlaps {a.name}
            </p>
          ))}
          <button className="primary">Save boundary</button>
        </form>
      </section>
      <div className="mapbox">
        {Math.abs(s.lat) < 86 && Math.abs(s.lng) < 180 && (
          <MapView
            en
            data={data}
            route="01"
            selected={s.id}
            onPick={(a) => {
              edit(a);
              add(false);
            }}
            preview={s}
          />
        )}
      </div>
    </div>
  );
}
function Admin({
  live,
  act,
  tab,
  trip,
  select,
}: {
  live: Row;
  act: Act;
  tab: string;
  trip: number;
  select: React.ReactNode;
}) {
  const data: Snapshot = live.data;
  if (tab === "History")
    return (
      <section className="paper">
        <Table items={live.history} />
      </section>
    );
  if (tab === "Devices")
    return (
      <section className="paper">
        <Table items={live.devices}>
          {live.demo
            ? (d) => (
                <form
                  method="post"
                  onSubmit={(e) =>
                    act("devices", { device: d.id, ...fields(e) }, true)
                  }
                >
                  <select aria-label="Simulator" name="action">
                    {[
                      "tamper",
                      "power loss",
                      "reset",
                      "health ok",
                      "hotspot down",
                      "restore",
                      "silent",
                    ].map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                  <button>Simulate</button>
                </form>
              )
            : undefined}
        </Table>
      </section>
    );
  if (tab === "Settings")
    return (
      <section className="paper">
        <form method="post" onSubmit={(e) => act("settings", fields(e), true)}>
          {Object.entries(live.settings)
            .slice(1)
            .map(([k, v]) => (
              <label key={k}>
                {k}{" "}
                {["dwell", "exit_seconds", "timeout"].includes(k)
                  ? "(seconds)"
                  : k === "accuracy"
                    ? "(m)"
                    : k === "limited"
                      ? "(remaining seats)"
                      : "(people)"}
                <input
                  required
                  type="number"
                  name={k}
                  defaultValue={String(v)}
                />
              </label>
            ))}
          <button className="primary">Update</button>
        </form>
      </section>
    );
  if (tab === "Users")
    return (
      <div className="pair">
        <section className="paper">
          <Table items={live.users} />
        </section>
        <section className="paper">
          <h2>Create or update</h2>
          <form
            method="post"
            onSubmit={(e) => {
              const v = fields(e);
              act("users", { ...v, enabled: !!v.enabled }, true);
            }}
          >
            <label>
              Username
              <input name="username" required />
            </label>
            <label>
              Role
              <select name="role">
                {["driver", "conductor", "dispatcher", "admin"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              New password (12+ characters)
              <input type="password" minLength={12} name="password" />
            </label>
            <label>
              <input type="checkbox" name="enabled" defaultChecked /> Enabled
            </label>
            <button className="primary">Save account</button>
          </form>
        </section>
      </div>
    );
  if (tab === "Fleet & routes")
    return (
      <div className="pair">
        <section className="paper">
          {data.routes.map((r) => (
            <div key={r.id}>
              <h2>
                {r.id} · {r.destination}
              </h2>
              <p>
                {r.stops
                  .map((id) => data.stops.find((s) => s.id === id)?.name)
                  .join(" → ")}
              </p>
            </div>
          ))}
        </section>
        <section className="paper">
          {data.buses.map((b) => (
            <form
              key={b.id}
              onSubmit={(e) => act("fleet", { bus: b.id, ...fields(e) }, true)}
            >
              <label>
                Bus {b.id} · {b.onboard} aboard · capacity
                <input
                  type="number"
                  min={Math.max(1, b.onboard)}
                  defaultValue={b.capacity}
                  name="capacity"
                />
              </label>
              <button>Save capacity</button>
            </form>
          ))}
        </section>
      </div>
    );
  if (tab === "Simulator" && live.demo)
    return (
      <div className="pair">
        <section className="paper">
          <h2>Commuter presence</h2>
          <form
            method="post"
            onSubmit={(e) => {
              const v = fields(e),
                s = data.stops.find((s) => s.id === v.stop)!;
              act("presence", {
                rider: v.rider,
                lat: s.lat + (v.outside ? 0.01 : 0),
                lng: s.lng,
                consent: !!v.consent,
                accuracy: 5,
              });
            }}
          >
            <label>
              Test ID
              <input name="rider" defaultValue="P-1" />
            </label>
            <label>
              Signal location
              <select name="stop" defaultValue="maybunga">
                {data.stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} · {s.waiting} waiting
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input type="checkbox" name="consent" defaultChecked /> Opted in
            </label>
            <label>
              <input type="checkbox" name="outside" /> Outside boundary
            </label>
            <button className="primary">Send signal</button>
          </form>
        </section>
        <section className="paper">
          {select}
          <form onSubmit={(e) => act("telemetry", { trip, ...fields(e) })}>
            <h3>Inject GPS</h3>
            <label>
              Current stop
              <select name="stop" defaultValue="maybunga">
                {data.stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            {["lat", "lng", "accuracy"].map((k, i) => (
              <label key={k}>
                {k}
                <input
                  type="number"
                  step="any"
                  required
                  name={k}
                  defaultValue={[14.577, 121.0865, 5][i]}
                />
              </label>
            ))}
            <button>Send fix</button>
          </form>
          <p>
            Device tests are in Devices. Scans use a driver or conductor
            session.
          </p>
          <button onClick={() => act("telemetry", { trip })}>Drop GPS</button>
          <button
            onClick={() => {
              const b = data.buses.find(
                (v) => v.id === live.trips.find((t: Row) => t.id === trip)?.bus,
              );
              if (b)
                act("telemetry", { trip, lat: b.lat, lng: b.lng, accuracy: 5 });
            }}
          >
            Restore last fix
          </button>
          <button onClick={() => act("sync", { trip })}>
            Sync device queue
          </button>
        </section>
      </div>
    );
  return null;
}
function Report({
  tab,
  admin,
  data,
  act,
}: {
  tab: string;
  admin: boolean;
  data: Snapshot;
  act: Act;
}) {
  const [day, set] = useState(
      new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Manila" }),
    ),
    [offset, move] = useState(0),
    [value, load] = useState<any>(null),
    [live, toggle] = useState(false),
    [group, groupBy] = useState("stop"),
    [retry, refresh] = useState(0);
  const records = ["Audit", "Passengers"].includes(tab),
    url =
      (records ? tab.toLowerCase() : "reports") +
      "?day=" +
      day +
      "&offset=" +
      offset;
  useEffect(() => {
    let active = true;
    load(null);
    api(url)
      .then((r) => active && load(r))
      .catch(() => active && load({ error: true }));
    return () => {
      active = false;
    };
  }, [url, retry]);
  const rows: Row[] = value?.rows || [],
    hours = Array.from({ length: 24 }, (_, i) => i);
  const comparison = data.routes.map((r) => {
    const part = rows.filter((a) => a.route === r.id),
      vol = hours.map((h) =>
        part.filter((a) => a.hr === h).reduce((n, v) => n + v.boarded, 0),
      ),
      occ = part.reduce((n, v) => n + Number(v.occupancy), 0) / part.length,
      cap = data.buses.find((b) => b.route === r.id)?.capacity;
    return {
      route: r.destination,
      boarded: vol.reduce((a, b) => a + b, 0),
      occupancy: part.length ? occ.toFixed(1) : "—",
      utilization:
        part.length && cap ? Math.round((occ / cap) * 100) + "%" : "—",
      peak: Math.max(...vol) ? vol.indexOf(Math.max(...vol)) + ":00" : "—",
      low: part.length
        ? part.map((a) => a.hr).sort((a, b) => vol[a] - vol[b])[0] + ":00"
        : "—",
    };
  });
  return (
    <section className="paper">
      <div className="tools">
        {tab !== "Audit" && (
          <label>
            Manila date
            <input
              type="date"
              value={day}
              onChange={(e) => {
                set(e.target.value);
                move(0);
              }}
            />
          </label>
        )}
        <button onClick={() => refresh(retry + 1)}>Refresh</button>
        {admin && !live && <a href={"/api/v1/" + url + "&csv=1"}>Export CSV</a>}
      </div>
      {!value ? (
        <p>Loading…</p>
      ) : value.error ? (
        <p role="alert">Data unavailable. Check date and refresh.</p>
      ) : records ? (
        <>
          <Table items={value}>
            {tab === "Passengers"
              ? (r) => (
                  <button onClick={() => act("reveal", { event: r.id })}>
                    Reveal
                  </button>
                )
              : undefined}
          </Table>
          <button disabled={!offset} onClick={() => move(offset - 100)}>
            Previous
          </button>
          <button
            disabled={value.length < 100}
            onClick={() => move(offset + 100)}
          >
            Next
          </button>
        </>
      ) : tab === "Heatmap" ? (
        <>
          <button aria-pressed={live} onClick={() => toggle(!live)}>
            {live ? "Live estimates" : "Historical boardings"} · Switch
          </button>
          <button onClick={() => groupBy(group === "stop" ? "route" : "stop")}>
            Group by {group === "stop" ? "route" : "stop"}
          </button>
          <p>Light to dark · 0 / 1–9 / 10–19 / 20+ people · ! near capacity</p>
          <div className="scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>{group}</th>
                  {live ? <th>Now</th> : hours.map((h) => <th key={h}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {(group === "stop"
                  ? data.stops.map((s) => [s.id, s.name])
                  : data.routes.map((r) => [r.id, r.destination])
                ).map(([id, name]) => {
                  const stops =
                    group === "stop"
                      ? [id]
                      : data.routes.find((r) => r.id === id)!.stops;
                  const flag =
                    live &&
                    data.buses.some(
                      (b) =>
                        stops.includes(b.stop) &&
                        b.capacity - b.onboard <= data.limited,
                    );
                  return (
                    <tr key={id}>
                      <th>
                        {name}
                        {flag ? " !" : ""}
                      </th>
                      {(live ? [0] : hours).map((h) => {
                        const n = live
                          ? data.stops
                              .filter((s) => stops.includes(s.id))
                              .reduce((a, s) => a + s.waiting, 0)
                          : rows
                              .filter((r) => r[group] === id && r.hr === h)
                              .reduce((a, r) => a + r.boarded, 0);
                        return (
                          <td
                            key={h}
                            style={{
                              background:
                                n >= 20
                                  ? "#0e2f66"
                                  : n >= 10
                                    ? "#82c4ff"
                                    : n
                                      ? "#d8ebff"
                                      : "white",
                              color: n >= 20 ? "white" : "#0e2f66",
                            }}
                          >
                            {n}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <>
          <h2>
            {comparison.reduce((n, v) => n + v.boarded, 0)} boardings{" "}
            {admin && " · " + value.uniqueRiders + " distinct pass IDs"}
          </h2>
          <p>
            Average occupancy by recorded stop and hour · utilization against
            vehicle capacity
          </p>
          {comparison.map((r) => (
            <p key={r.route}>
              {r.route}{" "}
              <progress max="100" value={parseInt(r.utilization) || 0} />{" "}
              {r.utilization}
            </p>
          ))}
          <Table items={comparison} />
          <h2>Trip and stop totals</h2>
          {admin && (
            <p>
              Linked scans are included in boardings. Use net_change for the
              occupancy ledger.
            </p>
          )}
          <Table items={rows} />
          {admin && (
            <>
              <h2>Fleet planning · previous seven days</h2>
              <p>
                85% seat target · 60-minute windows. A dash means fewer than
                three backlog observations or missing inputs. Compare use and
                waiting before deploying.
              </p>
              <Table
                items={value.sample.map((s: Row) => ({
                  route: s.route,
                  hour: s.hr,
                  waiting: Math.round(s.waiting),
                  load: Math.round(s.util * 100) + "%",
                  boardings: s.n,
                  backlog: s.backlog == null ? "—" : Math.round(s.backlog),
                  cycle: s.cycle,
                  departures: s.plan?.departures,
                  buses: s.plan?.fleet,
                  supply: s.supply,
                  additional: s.plan?.additional,
                }))}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}

function PhoneGPS({ trip }: { trip: number }) {
  const [sharing, toggle] = useState(false),
    [message, report] = useState(
      "Start at the first stop. Keep this page visible on one powered phone per bus.",
    );
  useEffect(() => {
    if (!sharing) return;
    let active = true,
      busy = false,
      lock: WakeLockSentinel | undefined;
    async function wake() {
      try {
        const l = await navigator.wakeLock?.request("screen");
        if (!active) await l?.release();
        else lock = l;
      } catch {}
    }
    function refresh() {
      if (document.hidden) {
        report("Tracking paused. Bring this page to the front.");
        return;
      }
      if (!navigator.geolocation) {
        report("GPS requires HTTPS and location permission.");
        toggle(false);
        return;
      }
      if (busy) return;
      busy = true;
      navigator.geolocation.getCurrentPosition(
        async (p) => {
          if (!active) return;
          try {
            await api("position", {
              trip,
              lat: p.coords.latitude,
              lng: p.coords.longitude,
              accuracy: p.coords.accuracy,
              sampled: Math.round(p.timestamp),
            });
            if (active)
              report(
                "Position received at " +
                  clock(new Date().toISOString()) +
                  " · ±" +
                  Math.ceil(p.coords.accuracy) +
                  " m",
              );
          } catch (e) {
            if (active) report((e as Error).message + " Retrying…");
          } finally {
            busy = false;
          }
        },
        (e) => {
          busy = false;
          if (!active) return;
          report(
            e.code === 1
              ? "Allow location access in browser settings."
              : "No GPS signal. Retrying…",
          );
          if (e.code === 1) toggle(false);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 },
      );
    }
    function visible() {
      if (!document.hidden) void wake();
      refresh();
    }
    report("Finding the bus…");
    visible();
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
      void lock?.release();
    };
  }, [sharing, trip]);
  return (
    <section className="notice">
      <strong>Bus location</strong>
      <p>
        Riders can see this phone’s position during the trip. Only use it on
        board.
      </p>
      <p role="status">{message}</p>
      <button
        className="primary"
        onClick={() => {
          if (sharing)
            report(
              "Sharing stopped. Last position remains visible until the trip closes.",
            );
          toggle(!sharing);
        }}
      >
        {sharing ? "Stop sharing" : "Share bus location"}
      </button>
    </section>
  );
}
