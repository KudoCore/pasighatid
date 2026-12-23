import { actor } from "@/lib/auth";
import { operations } from "@/lib/read";
import { snapshot } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const staff = new URL(req.url).searchParams.has("staff");
  if (staff && !(await actor())) return new Response(null, { status: 401 });
  let timer: ReturnType<typeof setTimeout>,
    closed = false;
  function end() {
    closed = true;
    clearTimeout(timer);
  }
  return new Response(
    new ReadableStream({
      start(controller) {
        req.signal.addEventListener("abort", end);
        async function tick() {
          if (closed) return;
          try {
            const u = staff ? await actor() : null;
            if (staff && !u) {
              controller.close();
              end();
              return;
            }
            const data = u ? await operations(u) : await snapshot();
            if (closed) return;
            controller.enqueue(
              new TextEncoder().encode(
                "data: " + JSON.stringify(data) + "\n\n",
              ),
            );
            timer = setTimeout(tick, 3000);
          } catch {
            if (!closed) controller.close();
            end();
          }
        }
        void tick();
      },
      cancel: end,
    }),
    {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    },
  );
}
