import { Pool, PoolClient } from "pg";
import { estimate, Snapshot, Bus, Route } from "./model";
export const field = process.env.HATID_MODE === "field";
const g = globalThis as typeof globalThis & { pool?: Pool };
export const pool = (g.pool ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  options: field
    ? "-c search_path=hatid_field -c timezone=UTC"
    : "-c search_path=hatid -c timezone=UTC",
  max: 10,
  connectionTimeoutMillis: 3000,
}));
export type DB = Pool | PoolClient;
export async function rows(db: DB, sql: string, p: unknown[] = []) {
  return (await db.query(sql, p)).rows;
}
export async function one(db: DB, sql: string, p: unknown[] = []) {
  return (await rows(db, sql, p))[0];
}
export async function tx<T>(fn: (db: PoolClient) => Promise<T>) {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select pg_advisory_xact_lock(42021)");
    const v = await fn(c);
    await c.query("commit");
    return v;
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
export async function snapshot(
  db: DB = pool,
  staff = false,
): Promise<Snapshot> {
  const { at, urgent, limited } = await one(
    db,
    "select now() at_time,now() as at,urgent,limited from settings",
  );
  const stops = await rows(
    db,
    field && !staff
      ? "select * from demand where verified order by name"
      : "select * from demand order by name",
  );
  const routes = await rows(
    db,
    `select r.id,r.destination,array_agg(s.stop order by seq) stops,array_agg(t.m order by seq) minutes from routes r join route_stops s on r.id=s.route left join lateral (select avg(minutes) m from (select minutes from travel where route=s.route and stop=s.stop and (at is null or at>now()-interval '7 days') order by at desc nulls last limit 10)recent)t on true group by r.id order by r.id`,
  );
  if (field && !staff) {
    for (let i = routes.length - 1; i >= 0; i--)
      if (routes[i].stops.some((id: string) => !stops.some((s) => s.id === id)))
        routes.splice(i, 1);
    for (let i = stops.length - 1; i >= 0; i--)
      if (!routes.some((r) => r.stops.includes(stops[i].id)))
        stops.splice(i, 1);
  }
  const buses = await rows(
    db,
    "select id,onboard,capacity,lat,lng,fix,tracking,route,stop,state from fleet " +
      (field && !staff
        ? "where state='On-Going Trip' and route=any($1::text[]) "
        : "") +
      "order by id",
    field && !staff ? [routes.map((r) => r.id)] : [],
  );
  for (const b of buses)
    b.etas = estimate(
      b as Bus,
      routes.find((r) => r.id === b.route) as Route,
      stops as Snapshot["stops"],
    );
  return JSON.parse(
    JSON.stringify({ field, at, urgent, limited, stops, routes, buses }),
  );
}
