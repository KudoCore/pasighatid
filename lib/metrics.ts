export function forecast(
  boardings: number,
  backlog: number,
  capacity: number,
  cycle: number,
  supply: number,
  window = 60,
) {
  if (
    ![boardings, backlog, capacity, cycle, supply, window].every(
      Number.isFinite,
    ) ||
    Math.min(boardings, backlog, supply) < 0 ||
    Math.min(capacity, cycle, window) <= 0
  )
    return null;
  const seats = Math.floor(capacity * 0.85);
  if (!seats) return null;
  const departures = Math.ceil((boardings + backlog) / seats),
    fleet = Math.ceil((departures * cycle) / window);
  return { seats, departures, fleet, additional: Math.max(0, fleet - supply) };
}
export function extremes(rows: { hr: number; boarded: number }[]) {
  const bins: Record<number, number> = {};
  for (const row of rows) bins[row.hr] = (bins[row.hr] || 0) + row.boarded;
  const hours = Object.keys(bins)
    .map(Number)
    .sort((a, b) => bins[a] - bins[b]);
  return { peak: hours.at(-1), low: hours[0] };
}
