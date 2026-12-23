import { readFileSync } from "node:fs";
import pg from "pg";
import bcrypt from "bcryptjs";
import { z } from "zod";
const env = process.env;
if (
  env.HATID_MODE !== "field" ||
  !env.DATABASE_URL ||
  !env.NEXTAUTH_URL?.startsWith("https://") ||
  env.NEXTAUTH_SECRET?.length < 32 ||
  !env.NEXTAUTH_SECRET ||
  env.DEMO_PASSWORD
)
  throw Error("Use a dedicated field environment. See docs/field.md.");
const slug = z.string().regex(/^[a-z0-9-]{1,50}$/),
  name = z.string().trim().min(1).max(64),
  num = z.int().positive();
const config = z
  .object({
    approvedBy: name,
    stops: z
      .array(
        z.object({
          id: slug,
          name,
          lat: z.number().min(14.49).max(14.67),
          lng: z.number().min(121).max(121.18),
          radius: num.min(10).max(500),
        }),
      )
      .min(2),
    routes: z
      .array(
        z.object({
          id: slug,
          destination: name,
          cycle: num,
          stops: z.array(slug).min(2),
          minutes: z.array(z.number().positive()),
        }),
      )
      .min(1),
    users: z.array(
      z.object({
        id: z.string().regex(/^\w{2,30}$/),
        role: z.enum(["driver", "conductor", "dispatcher", "admin"]),
      }),
    ),
    assignments: z
      .array(
        z.object({
          bus: num,
          capacity: num,
          device: name,
          driver: name,
          conductor: name,
          route: slug,
        }),
      )
      .min(1),
  })
  .parse(JSON.parse(readFileSync(process.argv[2], "utf8")));
for (const role of ["admin", "dispatcher", "conductor", "driver"])
  if (!config.users.some((u) => u.role === role))
    throw Error("Missing " + role);
const c = new pg.Client({ connectionString: env.DATABASE_URL });
await c.connect();
const q = (sql, v) => c.query(sql, v);
try {
  await q("begin");
  await q(
    readFileSync("db/001.sql", "utf8")
      .replace(
        "create schema if not exists hatid;",
        "create schema hatid_field;",
      )
      .replace("set search_path=hatid;", "set search_path=hatid_field;"),
  );
  await q(
    "alter table vehicles add sampled timestamptz;alter table trips add reached timestamptz;create unique index one_conductor on trips(conductor) where ended is null",
  );
  const passwords = new Set();
  for (const u of config.users) {
    const password = z
      .string()
      .min(16)
      .max(64)
      .parse(env["STAFF_PASSWORD_" + u.id]);
    if (Buffer.byteLength(password) > 72 || passwords.has(password))
      throw Error("Use distinct staff passwords of at most 72 UTF-8 bytes");
    passwords.add(password);
    await q("insert into users(id,role,hash) values($1,$2,$3)", [
      u.id,
      u.role,
      await bcrypt.hash(password, 12),
    ]);
  }
  for (const s of config.stops)
    await q("insert into stops values($1,$2,$3,$4,$5,true)", [
      s.id,
      s.name,
      s.lat,
      s.lng,
      s.radius,
    ]);
  for (const r of config.routes) {
    if (r.minutes.length !== r.stops.length - 1)
      throw Error("Provide one duration per leg");
    await q("insert into routes values($1,$2,$3)", [
      r.id,
      r.destination,
      r.cycle,
    ]);
    for (const [i, id] of r.stops.entries()) {
      await q("insert into route_stops values($1,$2,$3)", [r.id, id, i]);
      if (i < r.minutes.length)
        await q("insert into travel values($1,$2,$3,null)", [
          r.id,
          id,
          r.minutes[i],
        ]);
    }
  }
  for (const a of config.assignments) {
    for (const role of ["driver", "conductor"])
      if (!config.users.some((u) => u.id === a[role] && u.role === role))
        throw Error("Invalid crew assignment");
    await q(
      "insert into vehicles(id,capacity,feed,gps) values($1,$2,false,false)",
      [a.bus, a.capacity],
    );
    await q(
      "insert into devices(id,bus,feed,heartbeat) values($1,$2,false,null)",
      [a.device, a.bus],
    );
    await q(
      "insert into trips(bus,driver,conductor,route,stop) values($1,$2,$3,$4,$5)",
      [
        a.bus,
        a.driver,
        a.conductor,
        a.route,
        config.routes.find((r) => r.id === a.route).stops[0],
      ],
    );
  }
  await q(
    "insert into audit(actor,kind,reason) values($1,'initial import','Approved field roster')",
    [config.approvedBy],
  );
  await q("commit");
  console.log("Field roster created");
} catch (e) {
  await q("rollback");
  throw e;
} finally {
  await c.end();
}
