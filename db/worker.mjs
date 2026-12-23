import pg from "pg";
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  options:
    process.env.HATID_MODE === "field"
      ? "-c search_path=hatid_field -c timezone=Asia/Manila"
      : "-c search_path=hatid -c timezone=Asia/Manila",
});
let last = "";
async function tick() {
  try {
    await pool.query(
      `insert into alerts(body,key,trip,at) select 'No confirmation after two minutes · Command '||id,'ack-'||id,trip,at+interval '2 minutes' from commands where (ack is null or ack>=at+interval '2 minutes') and at<=now()-interval '2 minutes' on conflict do nothing`,
    );
    const key = new Date().toISOString().slice(0, 16);
    if (key !== last) {
      if (
        process.env.HATID_MODE !== "field" &&
        process.env.NODE_ENV !== "production"
      )
        await pool.query(
          `update devices set heartbeat=now() where power and hotspot and not maintenance and feed;update vehicles set fix=now() from devices d where d.bus=vehicles.id and d.power and d.hotspot and not d.maintenance and vehicles.gps and vehicles.feed;`,
        );
      await pool.query(`delete from waiting using settings where seen<now()-make_interval(secs=>timeout) or outside<=now()-make_interval(secs=>exit_seconds);
insert into samples select f.route,f.stop,date_trunc('minute',now()),sum(onboard),sum(capacity),max(d.waiting),null from fleet f join demand d on d.id=f.stop group by f.route,f.stop on conflict do nothing;
insert into reports(day,data) select d,daily(d) from (select distinct day d from volumes where day<current_date except select day from reports) x;
delete from enquiries where at<now()-interval '7 days'`);
      last = key;
    }
  } catch {
    console.error("Worker waiting for schema or database");
  }
  setTimeout(tick, 500);
}
tick();
