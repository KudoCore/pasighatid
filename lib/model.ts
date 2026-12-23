export type Stop = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  waiting: number;
  radius: number;
  verified: boolean;
};
export type Route = {
  id: string;
  destination: string;
  stops: string[];
  minutes: number[];
};
export type Bus = {
  id: number;
  onboard: number;
  capacity: number;
  lat: number;
  lng: number;
  fix: string;
  tracking: boolean;
  route: string;
  stop: string;
  state: string;
  etas: Record<string, number | null>;
};
export type Snapshot = {
  field: boolean;
  stops: Stop[];
  routes: Route[];
  buses: Bus[];
  at: string;
  limited: number;
  urgent: number;
};
export function meters(
  a: Pick<Stop, "lat" | "lng">,
  b: Pick<Stop, "lat" | "lng">,
) {
  const r = Math.PI / 180;
  return (
    12742000 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
            Math.cos(a.lat * r) *
              Math.cos(b.lat * r) *
              Math.sin(((b.lng - a.lng) * r) / 2) ** 2,
        ),
      ),
    )
  );
}
export function estimate(b: Bus, r: Route, stops: Stop[]) {
  const i = r.stops.indexOf(b.stop),
    a = stops.find((s) => s.id === b.stop),
    n = stops.find((s) => s.id === r.stops[i + 1]);
  const fraction =
    a && n ? Math.min(1, meters(b, n) / Math.max(1, meters(a, n))) : 1;
  let total = 0;
  const times: Bus["etas"] = {};
  for (let j = i; j < r.stops.length; j++) {
    if (j < 0) break;
    times[r.stops[j]] =
      b.tracking && Number.isFinite(total) ? Math.round(total) : null;
    total += (r.minutes[j] ?? NaN) * (j === i ? fraction : 1);
  }
  if (a && meters(b, a) > a.radius) delete times[a.id];
  return times;
}
export function clock(at: string) {
  return new Date(at).toLocaleTimeString("en-US", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
  });
}
export function status(b: Bus, threshold: number) {
  return b.onboard == null
    ? "unknown"
    : b.capacity === b.onboard
      ? "full"
      : b.capacity - b.onboard <= threshold
        ? "limited"
        : "available";
}
