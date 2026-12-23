import { createHash } from "node:crypto";
import { z } from "zod";
import { tx, DB, one, rows, field } from "./db";
import { Actor, demo } from "./auth";
import { meters, Stop } from "./model";
import bcrypt from "bcryptjs";
const permissions: Record<string, string[]> = {
  admin: [
    "repeat",
    "presence",
    "telemetry",
    "devices",
    "settings",
    "users",
    "stops",
    "fleet",
    "reveal",
    "sync",
  ],
  dispatcher: ["commands", "messages"],
  driver: ["position", "trips", "messages", "scans", "receipt", "sync"],
  conductor: ["position", "scans", "corrections", "sync"],
};
type Input = Record<string, any>;
type Result = {
  error?: string;
  code?: number;
  message?: string;
  record?: unknown;
};
const text = z.string().trim().min(1).max(400),
  integer = z.number().int().positive(),
  coords = z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  });
const bad = (error: string, code = 409) => ({ error, code });
const denied = () => bad("Access denied", 403);
export const permitted = (u: Actor, k: string) =>
  permissions[u.role]?.includes(k) &&
  (k !== "position" || field) &&
  (demo || !["presence", "devices", "telemetry", "sync"].includes(k));
export async function write(u: Actor, k: string, b: Input): Promise<Result> {
  if (!permitted(u, k)) return denied();
  const id = z.uuid().parse(b.id),
    hash = createHash("sha256").update(JSON.stringify(b)).digest("hex");
  return tx(async (db) => {
    const prior = await one(db, "select * from requests where id=$1", [id]);
    if (prior)
      return prior.actor === u.id && prior.kind === k && prior.bodyhash === hash
        ? prior.result
        : bad("Event ID conflict. Review the original request.");
    await db.query(
      "insert into requests(id,actor,kind,bodyhash) values($1,$2,$3,$4)",
      [id, u.id, k, hash],
    );
    await db.query("savepoint input");
    let result: Result;
    try {
      result = await apply(db, u, k, b);
    } catch (e) {
      if (!(e instanceof z.ZodError)) throw e;
      await db.query("rollback to input");
      result = bad("Invalid input. Check required fields and ranges.", 422);
    }
    if (result.error) {
      await db.query(
        "insert into audit(actor,kind,object,reason) values($1,$2,$3,$4)",
        [u.id, k, id, result.error],
      );
    }
    await db.query("update requests set result=$2 where id=$1", [
      id,
      k === "reveal"
        ? { message: "Use a new request to reveal again" }
        : result,
    ]);
    return result;
  });
}
async function apply(
  db: DB,
  u: Actor,
  k: string,
  b: Input,
  replay = false,
): Promise<Result> {
  const q = (sql: string, p: unknown[] = []) => one(db, sql, p);
  const ok = async (
    object: unknown,
    from: unknown,
    to: unknown,
    message = "Saved",
    reason = "",
  ) => {
    await q(
      "insert into audit(actor,kind,object,before_value,after_value,reason) values($1,$2,$3,$4,$5,$6)",
      [u.id, k, String(object), String(from), String(to), reason],
    );
    return { message };
  };
  const alert = (body: string, trip: number | null = null, admin = false) =>
    q("insert into alerts(body,trip,admin) values($1,$2,$3)", [
      body,
      trip,
      admin,
    ]);
  const c = await q("select * from settings");
  if (k === "settings") {
    const v = z
      .object({
        accuracy: integer.max(100),
        dwell: z.int().min(0).max(120),
        exit_seconds: integer.max(300),
        timeout: integer.min(180).max(3600),
        urgent: integer.max(500),
        limited: integer.max(10),
      })
      .parse(b);
    await q(
      "update settings set accuracy=$1,dwell=$2,exit_seconds=$3,timeout=$4,urgent=$5,limited=$6",
      Object.values(v),
    );
    return ok(1, JSON.stringify(c), JSON.stringify(v));
  }
  if (k === "users") {
    const name = z
        .string()
        .regex(/^\w{2,30}$/)
        .parse(b.username),
      role = z
        .enum(["admin", "driver", "conductor", "dispatcher"])
        .parse(b.role),
      enabled = z.boolean().parse(b.enabled);
    const old = await q("select * from users where id=$1", [name]);
    if (name === u.id) return bad("Cannot edit your own role here");
    if (
      old?.role !== role &&
      (await q(
        "select id from trips where ended is null and (driver=$1 or conductor=$1)",
        [name],
      ))
    )
      return bad("Finish assigned trips first");
    const hash = b.password
      ? await bcrypt.hash(z.string().min(12).max(64).parse(b.password), 11)
      : old?.hash;
    if (!hash) return bad("New accounts need a 12-character password");
    await q(
      "insert into users(id,role,enabled,hash) values($1,$2,$3,$4) on conflict(id) do update set role=$2,enabled=$3,hash=$4,revision=users.revision+1",
      [name, role, enabled, hash],
    );
    return ok(name, old?.role + " " + old?.enabled, role + " " + enabled);
  }
  if (k === "reveal") {
    const record = await q("select rider,pass_name from events where id=$1", [
      integer.parse(b.event),
    ]);
    if (!record) return bad("No record", 404);
    await ok(b.event, "masked", "revealed");
    return { record };
  }
  if (k === "fleet") {
    const cap = integer.max(150).parse(b.capacity),
      v = await q("select * from vehicles where id=$1", [integer.parse(b.bus)]);
    if (!v || cap < v.onboard) return bad("Check bus and current load");
    await q("update vehicles set capacity=$1 where id=$2", [cap, v.id]);
    return ok(v.id, v.capacity, cap);
  }
  if (k === "stops") {
    const { lat, lng } = coords.parse(b),
      name = text.max(64).parse(b.name),
      radius = integer.min(10).max(500).parse(b.radius),
      slug = z
        .string()
        .regex(/^[a-z0-9-]{2,50}$/)
        .parse(b.slug);
    const prev = await q("select * from stops where id=$1", [slug]);
    if (prev && !b.edit) return bad("Stop code already in use");
    if (
      await q("select id from stops where lower(name)=lower($1) and id<>$2", [
        name,
        slug,
      ])
    )
      return bad("Stop name already used");
    const overlap = (
      await rows(db, "select * from stops where id<>$1", [slug])
    ).find((s) => meters(s as Stop, { lat, lng }) < s.radius + radius);
    if (overlap && b.confirm !== true)
      return bad("Boundary overlaps " + overlap.name + ". Confirm to save.");
    await q(
      "insert into stops(id,name,lat,lng,radius) values($1,$2,$3,$4,$5) on conflict(id) do update set name=$2,lat=$3,lng=$4,radius=$5,verified=false",
      [slug, name, lat, lng, radius],
    );
    return ok(
      slug,
      JSON.stringify(prev),
      JSON.stringify({ name, lat, lng, radius }),
    );
  }
  if (k === "presence") {
    const rider = z
        .string()
        .regex(/^P-[0-9]{1,4}$/)
        .parse(b.rider),
      old = await q(
        "select *,extract(epoch from now()-seen) age,extract(epoch from now()-outside) gone from waiting where rider=$1",
        [rider],
      );
    if (!z.boolean().parse(b.consent)) {
      await q("delete from waiting where rider=$1", [rider]);
      return ok("session", !!old, false, "Consent withdrawn");
    }
    const pos = coords.parse(b);
    if (z.number().nonnegative().parse(b.accuracy) > c.accuracy)
      return bad("GPS accuracy too low. Retry outside.", 422);
    const options = (
      (await rows(db, "select * from stops order by id")) as Stop[]
    )
      .filter((s) => meters(s, pos) <= s.radius)
      .sort((a, b) => meters(a, pos) - meters(b, pos));
    const next = options[0];
    if (old && (old.age >= c.timeout || old.gone >= c.exit_seconds))
      await q("delete from waiting where rider=$1", [rider]);
    else if (old && old.stop !== next?.id) {
      await q(
        "update waiting set outside=coalesce(outside,now()) where rider=$1",
        [rider],
      );
      return ok("session", "inside", "exit pending", "Awaiting sustained exit");
    }
    if (!next) return ok("session", false, false, "Outside registered stops");
    const row = await q(
      "insert into waiting(rider,stop,active) values($1,$2,$3=0) on conflict(rider) do update set seen=now(),outside=null,active=waiting.active or now()-waiting.first_seen>=make_interval(secs=>$3) returning active",
      [rider, next.id, c.dwell],
    );
    return ok(
      "session",
      old?.active ?? false,
      row.active,
      row.active ? "One active waiting session" : "Dwell pending",
    );
  }
  if (k === "devices") {
    const d = await q("select * from devices where id=$1", [
      text.parse(b.device),
    ]);
    if (!d) return bad("Unregistered device", 404);
    const action = z
      .enum([
        "tamper",
        "power loss",
        "reset",
        "health ok",
        "hotspot down",
        "restore",
        "silent",
      ])
      .parse(b.action);
    if (action === "tamper" || action === "power loss")
      await alert(d.id + " · " + action, null, true);
    if (action === "hotspot down" || action === "restore")
      await alert(d.id + " · " + action);
    if (action === "health ok" && !d.maintenance)
      return bad("Reset before running checks");
    if (action !== "tamper")
      await q(
        "update devices set " +
          {
            "power loss": "power=false",
            reset: "maintenance=true,power=true",
            "health ok":
              "maintenance=false,power=true,hotspot=true,feed=true,heartbeat=now()",
            "hotspot down": "hotspot=false",
            restore: "power=true,hotspot=true,feed=true,heartbeat=now()",
            silent: "feed=false",
          }[action] +
          " where id=$1",
        [d.id],
      );
    return ok(
      d.id,
      d.maintenance
        ? "Maintenance"
        : d.hotspot && d.power
          ? "Online"
          : "Offline",
      action,
    );
  }
  const trip = integer.parse(b.trip);
  const t = await q(
    "select t.*,v.onboard,v.capacity,v.fix,v.lat,v.lng,d.hotspot,d.power,d.maintenance from trips t join vehicles v on v.id=t.bus join devices d on d.bus=v.id where t.id=$1 for update",
    [trip],
  );
  if (
    !t ||
    (u.role === "driver" && t.driver !== u.id) ||
    (u.role === "conductor" && t.conductor !== u.id)
  )
    return denied();
  if (k === "repeat" && field && t.ended && b.confirm === true) {
    if (
      t.onboard ||
      (await q(
        "select 1 from trips where ended is null and (bus=$1 or driver=$2 or conductor=$3)",
        [t.bus, t.driver, t.conductor],
      ))
    )
      return bad("Bus or crew unavailable");
    const crew = await rows(
      db,
      "select 1 from users where enabled and ((id=$1 and role='driver') or (id=$2 and role='conductor'))",
      [t.driver, t.conductor],
    );
    if (crew.length !== 2) return bad("Crew no longer assigned to these roles");
    await q(
      "update vehicles set lat=null,lng=null,fix=null,sampled=null,gps=false where id=$1",
      [t.bus],
    );
    const nextTrip = await q(
      "insert into trips(bus,driver,conductor,route,stop) select $1,$2,$3,$4,stop from route_stops where route=$4 order by seq limit 1 returning id",
      [t.bus, t.driver, t.conductor, t.route],
    );
    return ok(t.bus, trip, nextTrip.id, "Bus ready for dispatch");
  }
  if (k === "repeat") return bad("Select a completed trip");
  if (t.ended) {
    await q(
      "insert into exceptions(trip,reason,request) values($1,'Late event on completed trip',$2)",
      [trip, b.id],
    );
    return bad("Trip locked. Late exception recorded.");
  }
  if (k === "position") {
    if (t.state !== "On-Going Trip") return bad("Start the trip first");
    const pos = coords
      .extend({ accuracy: z.number().positive(), sampled: z.number().int() })
      .parse(b);
    const now = Date.now();
    if (
      pos.sampled < now - 45000 ||
      pos.sampled > now + 5000 ||
      pos.sampled <= Number(t.sampled)
    )
      return bad("Late GPS reading. Waiting for a newer fix.");
    const route = (await rows(
      db,
      "select s.*,rs.seq from stops s join route_stops rs on rs.stop=s.id where rs.route=$1 order by rs.seq",
      [t.route],
    )) as Stop[];
    const i = route.findIndex((s) => s.id === t.stop),
      current = route[i],
      next = route[i + 1];
    if (!current?.verified || (next && !next.verified))
      return bad("Route requires approved stops.");
    const distance = meters(current, pos);
    const nearNext = next && meters(next, pos) <= next.radius;
    const elapsed = (pos.sampled - Number(t.sampled)) / 1000;
    if (
      pos.accuracy > c.accuracy ||
      (t.sampled &&
        meters(t, pos) > Math.max(100, elapsed * 38 + pos.accuracy)) ||
      distance > (next ? meters(current, next) * 1.6 + 250 : 300) ||
      (!t.sampled && distance > current.radius)
    ) {
      await q("update vehicles set gps=false where id=$1", [t.bus]);
      if (t.gps)
        await alert("Bus " + t.bus + " · Check GPS and stop sequence", trip);
      return bad(
        "Check GPS accuracy and assigned stop. Begin at the first stop.",
        422,
      );
    }
    await q("update devices set heartbeat=now() where bus=$1", [t.bus]);
    await q(
      "update vehicles set lat=$1,lng=$2,fix=now(),sampled=to_timestamp($3/1000.0),gps=true where id=$4",
      [pos.lat, pos.lng, pos.sampled, t.bus],
    );
    if (nearNext) {
      await q(
        "insert into travel(route,stop,minutes) select route,stop,extract(epoch from now()-reached)/60 from trips where id=$1 and reached between now()-interval '90 minutes' and now()-interval '20 seconds'",
        [trip],
      );
      await q("update trips set stop=$1,reached=now() where id=$2", [
        next.id,
        trip,
      ]);
      return ok(trip, t.stop, next.id, "Stop updated");
    }
    await q(
      "update trips set reached=coalesce(reached,now()) where id=$1 and reached is null",
      [trip],
    );
    return { message: "GPS received" };
  }
  if (k === "telemetry") {
    const pos = coords.safeParse(b),
      age = (Date.now() - Number(t.fix)) / 1000;
    const stop = await q(
      "select s.*,r.seq from route_stops r join stops s on r.stop=s.id where route=$1 and stop=$2",
      [t.route, b.stop ?? t.stop],
    );
    const current = await q(
      "select seq from route_stops where route=$1 and stop=$2",
      [t.route, t.stop],
    );
    if (
      !pos.success ||
      !stop ||
      !Number.isFinite(b.accuracy) ||
      b.accuracy < 0 ||
      b.accuracy > c.accuracy ||
      meters(pos.data, stop) > 1000 ||
      meters(pos.data, t) > Math.max(150, age * 35) ||
      stop.seq < current.seq ||
      stop.seq > current.seq + 1
    ) {
      await q("update vehicles set gps=false where id=$1", [t.bus]);
      await alert("Bus " + t.bus + " · GPS unavailable. ETA updating.", trip);
      return bad(
        "GPS error. Last position retained. Retry with an accurate fix.",
        422,
      );
    }
    await q(
      "update vehicles set lat=$1,lng=$2,fix=now(),gps=true,feed=false where id=$3",
      [b.lat, b.lng, t.bus],
    );
    if (t.stop !== stop.id) {
      await q("update trips set stop=$1 where id=$2", [stop.id, trip]);
      await q("insert into travel(route,stop,minutes) values($1,$2,$3)", [
        t.route,
        t.stop,
        Math.max(1, age / 60),
      ]);
      for (const s of await rows(
        db,
        "select name from demand where waiting>=$1",
        [c.urgent],
      ))
        await alert("Departure · high demand at " + s.name, trip);
    }
    return ok(trip, t.stop, stop.id, "GPS updated");
  }
  if (k === "commands") {
    if (b.confirm !== true) return bad("Confirm deployment first");
    if (
      !t.hotspot ||
      !t.power ||
      t.maintenance ||
      (t.state === "Ready" && t.onboard >= t.capacity)
    )
      return bad("Bus unavailable for dispatch");
    const body = text.parse(b.body);
    if (t.state === "Ready")
      await q("update trips set state='Assigned' where id=$1", [trip]);
    const cmd = await q(
      "insert into commands(trip,body,actor) values($1,$2,$3) returning id",
      [trip, body, u.id],
    );
    return ok(cmd.id, t.state, "Sent", "Instruction sent");
  }
  const connected = t.hotspot && t.power && !t.maintenance;
  if (k === "sync") {
    if (!connected) return bad("Reconnect first");
    const events = await rows(
      db,
      "select * from pending where trip=$1 order by at,id",
      [trip],
    );
    for (const e of events) {
      const owner = await q(
        "select id,role from users where id=$1 and enabled",
        [e.actor],
      );
      if (!owner || !permitted(owner as Actor, e.kind)) return denied();
      const result = await apply(db, owner as Actor, e.kind, e.payload, true);
      if (result.error) {
        await q(
          "insert into exceptions(trip,reason,request) values($1,$2,$3)",
          [trip, result.error, e.id],
        );
        await alert("Sync exception · " + result.error, trip, true);
      }
      await q("delete from pending where id=$1", [e.id]);
      await q("update requests set result=$1 where id=$2", [result, e.id]);
    }
    return ok(trip, events.length, 0, "Sync processed. Check exception log.");
  }
  if (k === "messages") {
    const body = text.parse(b.body);
    if (!connected && u.role === "driver")
      return bad("Reconnect to send a message");
    await q("insert into messages(trip,actor,body) values($1,$2,$3)", [
      trip,
      u.id,
      body,
    ]);
    return ok(trip, "", "sent", "Message saved");
  }
  if (k === "receipt" || k === "trips") {
    if (!connected) return bad("Restore the connection first");
    if (k === "receipt" || b.action === "ack") {
      const cmd = await q("select * from commands where id=$1 and trip=$2", [
        integer.parse(b.command),
        trip,
      ]);
      if (!cmd) return denied();
      if (k === "receipt") {
        if (cmd.delivered) return { message: "Delivered" };
        await q("update commands set delivered=now() where id=$1", [cmd.id]);
        return ok(cmd.id, "sent", "delivered");
      }
      if (!cmd.delivered || cmd.ack || b.confirm !== true)
        return bad("Only delivered, outstanding commands may be confirmed");
      await q("update commands set ack=now() where id=$1", [cmd.id]);
      if (t.state === "Assigned")
        await q("update trips set state='Confirmed' where id=$1", [trip]);
      return ok(cmd.id, "delivered", "acknowledged");
    }
    const state =
      b.action === "start" && t.state === "Confirmed"
        ? "On-Going Trip"
        : b.action === "complete" && t.state === "On-Going Trip"
          ? "Trip Completed"
          : null;
    if (field && state === "Trip Completed" && t.onboard !== 0)
      return bad("Reconcile remaining passengers before closing the trip");
    if (!state || b.confirm !== true) return bad("Confirm a valid transition");
    if (
      await q(
        "select id from commands where trip=$1 and ack is null union all select trip from pending where trip=$1",
        [trip],
      )
    )
      return bad("Resolve pending events and acknowledge all commands");
    await q(
      "update trips set state=$1," +
        (b.action === "start" ? "started" : "ended") +
        "=now() where id=$2",
      [state, trip],
    );
    if (b.action === "start")
      for (const s of await rows(
        db,
        "select name from demand where waiting>=$1",
        [c.urgent],
      ))
        await alert(
          "High demand · " + s.name + " · review additional service",
          trip,
        );
    return ok(trip, t.state, state, state);
  }
  if (!["scans", "corrections"].includes(k) || t.state !== "On-Going Trip")
    return bad("Start the trip first");
  const correction = k === "corrections",
    kind = correction
      ? "correction"
      : z.enum(["board", "alight"]).parse(b.kind),
    direction = correction
      ? z.union([z.literal(1), z.literal(-1)]).parse(b.delta)
      : kind === "board"
        ? 1
        : -1;
  const reason = correction
    ? z.enum(["Missed scan", "No pass", "Count correction"]).parse(b.reason)
    : "";
  const manual = !correction && b.manual === true;
  const rider = correction || manual ? null : z.string().max(40).parse(b.pass);
  if (!correction && !manual) {
    if (!rider) return bad("Unreadable pass. Retry or ask the conductor.", 422);
    if (rider === "P-9999") return bad("Expired pass. Ask the conductor.", 422);
    if (!/^P-[1-9]\d{0,3}$/.test(rider))
      return bad("Malformed pass. Scan again.", 422);
    if (
      !demo ||
      !(
        +rider.slice(2) <= 100 ||
        [8, 12, 17, 21].some(
          (v) => +rider.slice(2) > v * 100 && +rider.slice(2) <= v * 100 + 28,
        )
      )
    )
      return bad("Unverified pass. Ask the conductor.", 422);
  }
  const stop = replay ? b.stop : t.stop;
  if (
    !(await q("select 1 from route_stops where route=$1 and stop=$2", [
      t.route,
      stop,
    ]))
  )
    return bad("Stop is outside assignment");
  if (!connected && !replay) {
    await q(
      "insert into pending(id,actor,trip,kind,payload) values($1,$2,$3,$4,$5)",
      [b.id, u.id, trip, k, { ...b, stop }],
    );
    return ok(trip, "", "queued", "Pending sync");
  }
  if (!replay && (await q("select 1 from pending where trip=$1", [trip])))
    return bad("Sync earlier entries first");
  if (rider) {
    const prev = await q(
      "select kind from events where trip=$1 and rider=$2 order by id desc limit 1",
      [trip, rider],
    );
    if ((prev?.kind === "board") === (direction === 1))
      return bad("Duplicate or unmatched scan. Check boarding history.");
  }
  let link = null;
  if (b.link && !correction) {
    if (
      !(await q(
        "select 1 from events where id=$1 and trip=$2 and kind='correction' and delta=$3 and not exists(select 1 from events where link=$1)",
        [integer.parse(b.link), trip, direction],
      ))
    )
      return bad("Invalid or already used correction");
    link = b.link;
  } else if (
    !correction &&
    b.separate !== true &&
    (await q(
      "select 1 from events e where trip=$1 and delta=$2 and kind='correction' and not exists(select 1 from events where link=e.id)",
      [trip, direction],
    ))
  )
    return bad(
      "Possible delayed scan. Link a correction or confirm a different passenger.",
    );
  const delta = link ? 0 : direction,
    count = t.onboard + delta;
  if (count < 0 || count > t.capacity)
    return bad("Outside capacity. Check the count.");
  await q(
    "insert into events(trip,stop,kind,delta,rider,pass_name,residency,actor,reason,after_count,link,request) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)",
    [
      trip,
      stop,
      kind,
      delta,
      rider,
      rider ? "Demo " + rider.slice(2) : null,
      rider
        ? "resident"
        : manual && b.declared === true
          ? "declared"
          : "unknown",
      u.id,
      reason,
      count,
      link,
      b.id,
    ],
  );
  await q("update vehicles set onboard=$1 where id=$2", [count, t.bus]);
  if (rider && direction === 1)
    await q("delete from waiting where rider=$1 and stop=$2", [rider, stop]);
  if (count >= t.capacity - c.limited)
    await alert(
      "Bus " +
        t.bus +
        " · " +
        count +
        "/" +
        t.capacity +
        " · consider additional service",
      trip,
    );
  return ok(
    trip,
    t.onboard,
    count,
    "Recorded · " + count + "/" + t.capacity,
    reason || kind,
  );
}
