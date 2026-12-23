function still(c, p, { navy, blue, white, ice }) {
  const box = (x, y, w, h, r, color) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  };
  const line = (points, width, color) => {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const [x, y] of points) c.lineTo(x, y);
    c.stroke();
  };
  const dot = (x, y, r, col) => box(x - r, y - r, 2 * r, 2 * r, r, col);
  const type = (str, x, y, size, col) => {
    c.textAlign = "center";
    c.font = size + "px Squada";
    c.fillStyle = col;
    c.fillText(str, x, y);
  };
  box(0, 0, 1280, 720, 0, ice);
  box(0, 504, 1280, 216, 0, navy);
  let wave = [];
  for (let i = -10; i <= 1290; i += 5)
    wave.push([i, 390 + p.wave * 38 * Math.sin(i / 139)]);
  line(wave, 16, blue);
  const x = 815;
  line(
    [
      [x, 165],
      [x, 390],
    ],
    12,
    navy,
  );
  box(x - 75, 70, 150, 110, 16, navy);
  type("HATiD", x, 145, 60, white);
  dot(x, 390, 25, blue);
  dot(x, 390, 13, white);
  if (p.zone) {
    c.save();
    c.setLineDash([14, 12]);
    c.beginPath();
    c.ellipse(703, 360, 165, 74, 0, 0, p.zone * 6.284);
    c.lineWidth = 5;
    c.strokeStyle = navy;
    c.stroke();
    c.restore();
  }
  if (p.tick) {
    dot(895, 255, 34, blue);
    line(
      [
        [879, 256],
        [891, 267],
        [912, 241],
      ],
      8,
      white,
    );
  }
  c.save();
  c.translate(p.person, 345);
  c.scale(p.scale, p.scale);
  line(
    [
      [-24 * p.arms, 0],
      [0, -65],
      [24 * p.arms, 0],
    ],
    20,
    navy,
  );
  line(
    [
      [0, -62],
      [0, -121],
    ],
    36,
    blue,
  );
  line(
    [
      [-37 * p.arms, -72],
      [0, -120],
      [37 * p.arms, -72],
    ],
    14,
    blue,
  );
  dot(0, -174, 31, blue);
  c.restore();
  const b = p.bus;
  if (b > -330) {
    box(b, 175, 322, 197, 29, navy);
    box(b + 17, 196, 288, 83, 12, white);
    for (const i of [84, 157, 227]) box(b + i, 196, 9, 85, 0, navy);
    box(b + 220, 294, 70, 78, 4, blue);
    box(b + 300, 312, 22, 17, 4, white);
    type("12", b + 151, 349, 52, white);
    for (const t of [66, 252]) {
      dot(b + t, 357, 39, navy);
      dot(b + t, 357, 19, white);
    }
  }
  if (p.scan) {
    box(604, 84, 98, 68, 10, white);
    for (let i = 0; i < 5; i++) box(617 + i * 8, 98, 4, 38, 0, navy);
    line(
      [
        [663, 119],
        [673, 129],
        [691, 106],
      ],
      6,
      blue,
    );
  }
  c.save();
  c.globalAlpha = p.row;
  type("6 min", 370, 642, 84, white);
  type(p.scan ? "16/28" : "15/28", 910, 642, 84, white);
  c.restore();
  line(
    [
      [610, 644],
      [629, 594],
      [648, 644],
    ],
    12,
    white,
  );
  dot(629, 565, 14, white);
  type(String(p.wait), 695, 642, 78, white);
}
