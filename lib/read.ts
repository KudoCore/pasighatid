import { DB, rows, one, pool, snapshot } from "./db";
import { Actor, demo } from "./auth";
import { forecast, extremes } from "./metrics";
export async function operations(u: Actor, db: DB = pool) {
  const admin = u.role === "admin",
    office = admin || u.role === "dispatcher",
    driver = u.role === "driver";
  const trips = await rows(
    db,
    `select t.*,v.onboard,v.capacity,d.hotspot,d.power,d.maintenance,v.gps from trips t join vehicles v on t.bus=v.id join devices d on d.bus=v.id where t.ended is null and ($1 or t.driver=$2 or t.conductor=$2) order by bus`,
    [office, u.id],
  );
  const ids = trips.map((t) => t.id);
  const scoped = (name: string) =>
    rows(
      db,
      "select * from " +
        name +
        " where trip=any($1::int[]) order by id desc limit 100",
      [ids],
    );
  return {
    user: u,
    demo,
    data: await snapshot(db, true),
    trips,
    commands: office || driver ? await scoped("commands") : [],
    messages: office || driver ? await scoped("messages") : [],
    pending: await rows(
      db,
      "select id,trip,kind,at from pending where trip=any($1::int[]) order by at",
      [ids],
    ),
    corrections: await rows(
      db,
      "select id,trip,delta,reason,at from events where trip=any($1::int[]) and kind='correction' and id not in(select link from events where link is not null) order by id desc",
      [ids],
    ),
    alerts: office
      ? await rows(
          db,
          "select * from alerts where not admin or $1 order by at desc limit 100",
          [admin],
        )
      : [],
    ...(admin
      ? {
          devices: await rows(
            db,
            "select *,case when maintenance then 'Maintenance' when not power or not hotspot or heartbeat<now()-interval '3 minutes' then 'Offline' else 'Active' end as status from devices order by id",
          ),
          users: await rows(
            db,
            "select id,role,enabled from users order by id",
          ),
          settings: await one(db, "select * from settings"),
          history: await rows(
            db,
            "select id,bus,driver,route,started,ended from trips where ended is not null order by ended desc limit 50",
          ),
          exceptions: await rows(
            db,
            "select id,trip,reason,at from exceptions order by id desc limit 50",
          ),
        }
      : {}),
  };
}
export async function report(day: string, admin: boolean, db: DB = pool) {
  const { data } = await one(db, "select daily($1::date) data", [day]);
  if (!admin)
    return {
      day,
      rows: data.rows.map((r: any) => ({
        hr: r.hr,
        route: r.route,
        stop: r.stop,
        occupancy: r.occupancy,
        boarded: r.boarded,
      })),
    };
  const sample = await rows(
    db,
    `with hours as (select route,extract(hour from at at time zone 'Asia/Manila')::int hr,avg(load::float/seats) util,avg(waiting) waiting,avg(unserved) backlog,count(distinct (at at time zone 'Asia/Manila')::date) filter(where unserved is not null) days from samples where (at at time zone 'Asia/Manila')::date between $1::date-7 and $1::date-1 group by 1,2),
 forecast as (select route,hr,avg(n) n from (select route,day,hr,count(*) n from volumes where kind='board' and day between $1::date-7 and $1::date-1 group by 1,2,3) days group by 1,2)
 select h.*,r.cycle,f.n::float8,active.capacity,active.supply from hours h join routes r on r.id=h.route left join forecast f using(route,hr) left join lateral(select min(capacity) capacity,count(*) filter(where state='On-Going Trip')::int supply from fleet where route=h.route)active on true order by route,hr`,
    [day],
  );
  for (const s of sample)
    s.plan =
      s.days >= 3 && s.n != null && s.backlog != null
        ? forecast(s.n, +s.backlog, s.capacity, s.cycle, s.supply)
        : null;
  const result = { ...data, sample, ...extremes(data.rows) };
  await db.query(
    "insert into reports(day,data) values($1,$2) on conflict(day) do update set data=$2,at=now()",
    [day, result],
  );
  return result;
}
export function csv(list: Record<string, unknown>[]) {
  if (!list.length) return "No records\r\n";
  const quote = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[\s]*[=+@-]|^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return [Object.keys(list[0]), ...list.map((r) => Object.values(r))]
    .map((r) => r.map(quote).join(","))
    .join("\r\n");
}
