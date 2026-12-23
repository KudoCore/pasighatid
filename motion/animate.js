function draw(f) {
  const curve = (a, b) =>
    OpenMograph.AE_EASE.aeFlowMid(Math.max(0, Math.min(1, (f - a) / (b - a))));
  const boarding = curve(249, 287);
  still(
    c,
    {
      wave: 1 - curve(120, 175),
      arms: curve(10, 53),
      tick: f >= 57,
      zone: curve(64, 103) * (1 - boarding),
      bus: -355 + 662 * curve(125, 237),
      person: 673 - 118 * boarding,
      scale: 1 - boarding,
      wait: f >= 99 && f < 273 ? 1 : 0,
      row: curve(163, 194),
      scan: f >= 273,
    },
    tokens,
  );
}
