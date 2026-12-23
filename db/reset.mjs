import pg from "pg";
import { readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
if (
  !process.env.DATABASE_URL.startsWith("postgresql://postgres:") ||
  !process.env.DATABASE_URL.endsWith("@127.0.0.1:55432/postgres") ||
  !process.env.DEMO_PASSWORD
)
  throw Error("Local demo cluster only");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
await c.query("begin; drop schema if exists hatid cascade;");
await c.query(readFileSync("db/001.sql", "utf8"));
const hash = await bcrypt.hash(process.env.DEMO_PASSWORD, 11);
for (let id of [
  "dispatcher",
  "admin",
  "driver",
  "conductor",
  "driver8",
  "driver21",
  "driver17",
  "conductor8",
  "conductor21",
  "conductor17",
])
  await c.query("insert into users(id,role,hash) values($1,$2,$3)", [
    id,
    id.replace(/[0-9]/g, ""),
    hash,
  ]);
await c.query(`
insert into stops(id,name,lat,lng,radius) values
('sped','SPED Terminal',14.5612,121.0771,90),('caniogan','Caniogan',14.569,121.084,85),('maybunga','Maybunga',14.577,121.0865,80),('rosario','Rosario',14.589,121.0892,90),('bridgetowne','Bridgetowne',14.593,121.0816,100),('manggahan','Manggahan',14.6008,121.091,95),('ligaya','Ligaya',14.6205,121.097,90),('ilugin','Ilugin',14.566,121.101,90),('nagpayong','Nagpayong',14.552,121.112,80);
insert into routes values('01','Ligaya',90),('02','Nagpayong',60);
insert into route_stops values('01','sped',0),('01','caniogan',1),('01','maybunga',2),('01','rosario',3),('01','bridgetowne',4),('01','manggahan',5),('01','ligaya',6),('02','sped',0),('02','caniogan',1),('02','ilugin',2),('02','nagpayong',3);
insert into travel(route,stop,minutes) select route,stop,(array[6,6,6,4,7,9,0])[seq+1]+i from route_stops,generate_series(-1,1)i;
insert into vehicles(id,onboard,lat,lng,fix) values(12,15,14.577,121.0865,now()),(8,26,14.569,121.084,now()),(21,28,14.5612,121.0771,now()),(17,6,14.5612,121.0771,now());
insert into trips(bus,driver,conductor,route,stop,state) values(12,'driver','conductor','01','maybunga','Ready'),(8,'driver8','conductor8','01','caniogan','On-Going Trip'),(21,'driver21','conductor21','01','sped','On-Going Trip'),(17,'driver17','conductor17','02','sped','Ready');
insert into devices(id,bus) select 'Bus-'||id,id from vehicles;
insert into devices(id,stop) values('Stop-05','ilugin');
insert into waiting(rider,stop,active) select id||i,id,true from stops,generate_series(1,18)i where i<=case id when 'rosario' then 8 when 'sped' then 18 when 'ilugin' then 13 else 4 end;
insert into events(trip,stop,kind,delta,rider,pass_name,residency,actor,after_count) select t.id,'sped','board',1,'P-'||(v.id*100+i),'Demo '||(v.id*100+i),'resident',t.driver,i from trips t join vehicles v on t.bus=v.id cross join lateral generate_series(1,v.onboard)i;
insert into trips(bus,driver,conductor,route,stop,state,ended) select case when r.id='01' then 12 else 17 end,'driver','conductor',r.id,'sped','Trip Completed',date_trunc('day',now() at time zone 'Asia/Manila') at time zone 'Asia/Manila' - i*interval '1 day'+interval '18 hours' from routes r,generate_series(1,7)i;
insert into events(trip,stop,kind,delta,residency,actor,after_count,at)
select id,'sped','board',1,'unknown','driver',i,ended-(case when h=7 then 11 when h=12 then 6 else 1 end)*interval '1 hour' from trips cross join (values (7),(12),(17))x(h) cross join lateral generate_series(1,(case h when 7 then 24 when 12 then 7 else 19 end)-(case route when '01' then 0 else 4 end))i where ended is not null;
insert into events(trip,stop,kind,delta,residency,actor,after_count,at) select e.trip,case t.route when '01' then 'ligaya' else 'nagpayong' end,'alight',-1,'unknown','driver',e.after_count-1,e.at+interval '40 min' from events e join trips t on e.trip=t.id where t.ended is not null order by e.after_count desc;
insert into samples select t.route,'sped',e.at,max(e.after_count),28,max(e.after_count)+3,greatest(max(e.after_count)-20,0) from events e join trips t on t.id=e.trip where ended is not null and e.kind='board' group by t.route,e.at;
commit;`);
await c.end();
console.log(
  "Local schema seeded. Staff password is DEMO_PASSWORD in .env.local.",
);
