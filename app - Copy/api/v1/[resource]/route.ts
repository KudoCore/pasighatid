import { actor, allow } from "@/lib/auth";
import { write } from "@/lib/write";
import { pool, rows, snapshot, field } from "@/lib/db";
import { operations, report, csv } from "@/lib/read";
import { z } from "zod";
type C = { params: Promise<{ resource: string }> };
function json(v: unknown, status = 200) {
  return Response.json(v, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
const err = (error: string, code: number) => json({ error }, code);
export async function GET(req: Request, { params }: C) {
  try {
    const { resource: k } = await params;
    if (k === "arrivals") return json(await snapshot());
    const u = await actor();
    if (!u) return err("Sign in", 401);
    const admin = u.role === "admin",
      p = new URL(req.url).searchParams;
    if (k === "operations") return json(await operations(u));
    if (
      !admin &&
      !(k === "reports" && u.role === "dispatcher" && !p.has("csv"))
    )
      return err("Access denied", 403);
    const day = z.iso
      .date()
      .parse(
        p.get("day") ??
          new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Manila" }),
      );
    const offset = z.coerce
      .number()
      .int()
      .min(0)
      .max(1000000)
      .parse(p.get("offset") ?? 0);
    let result: any;
    if (k === "reports") result = await report(day, admin);
    else if (k === "passengers")
      result = await rows(
        pool,
        `select id,trip,route,stop,at,kind,residency,case when rider is not null then '•••'||right(rider,2) end as pass from volumes where day=$1 and kind<>'correction' order by id desc limit 100 offset $2`,
        [day, offset],
      );
    else if (k === "audit")
      result = await rows(
        pool,
        "select * from audit order by id desc limit 100 offset $1",
        [offset],
      );
    else return err("Unknown resource", 404);
    if (p.has("csv")) {
      await pool.query(
        "insert into audit(actor,kind,object,reason) values($1,'export',$2,$3)",
        [u.id, k, day + " offset " + offset],
      );
      return new Response(csv(result.rows ?? result), {
        headers: {
          "Content-Type": "text/csv;charset=utf-8",
          "Content-Disposition":
            "attachment; filename=" + k + "-" + day + ".csv",
          "Cache-Control": "no-store",
        },
      });
    }
    return json(result);
  } catch (e) {
    return e instanceof z.ZodError
      ? err("Invalid filter", 422)
      : err("Data unavailable. Retry.", 503);
  }
}
export async function POST(req: Request, { params }: C) {
  const { resource: k } = await params;
  const origin = req.headers.get("origin");
  if (
    !origin ||
    (origin !== new URL(process.env.NEXTAUTH_URL!).origin &&
      !(
        process.env.NODE_ENV === "development" &&
        origin === process.env.PRIVATE_PREVIEW
      )) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return err("Invalid origin or media type", 403);
  if (Number(req.headers.get("content-length")) > 8192)
    return err("Too large", 413);
  try {
    const b = z.record(z.string(), z.unknown()).parse(await req.json());
    if (field && ["enquiries", "metrics"].includes(k))
      return err("Unavailable", 404);
    if (k === "metrics") {
      const {
        GA4_ID: id,
        GA4_API_SECRET: secret,
        GA4_APPROVED: enabled,
      } = process.env;
      if (
        enabled !== "true" ||
        !id ||
        !/^G-[A-Z0-9]+$/.test(id) ||
        !secret ||
        b.consent !== true ||
        Object.keys(b).length !== 1 ||
        !allow("metric", 100) ||
        (await actor())
      )
        return json({ recorded: false });
      const query = new URLSearchParams({
        measurement_id: id,
        api_secret: secret,
      });
      const r = await fetch(
        "https://www.google-analytics.com/mp/collect?" + query,
        {
          method: "POST",
          body: JSON.stringify({
            client_id: crypto.randomUUID(),
            events: [{ name: "finder_submit" }],
          }),
          signal: AbortSignal.timeout(2500),
        },
      );
      return json({ recorded: r.ok });
    }
    if (k === "enquiries") {
      if (!allow("contact", 10, 600000)) return err("Try later", 429);
      const { id, email, body } = z
        .object({
          id: z.uuid(),
          email: z.email().max(254),
          body: z.string().trim().min(10).max(1500),
        })
        .parse(b);
      await pool.query(
        "insert into enquiries values($1,$2,$3) on conflict do nothing",
        [id, email, body],
      );
      return json({ saved: true }, 201);
    }
    const u = await actor();
    if (!u) return err("Sign in", 401);
    if (!allow("write" + u.id, 150)) return err("Please slow down", 429);
    const result = await write(u, k, b);
    return json(result, result.code);
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return err("Invalid request fields", 422);
    return err("Unable to save. Check the event and retry.", 503);
  }
}
