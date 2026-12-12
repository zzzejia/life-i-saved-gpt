// All coordinates in chart units. Each landmark is drawn from the waterline up.
const ink = "#103f48",
  milk = "#fffdf0",
  red = "#fe5531",
  pine = "#105f52";
export const names = [
  "Travel",
  "Cooking",
  "Home",
  "Movement",
  "Making",
  "Uncharted",
];
export const colors = [
  "#18639a",
  "#c4381d",
  "#30723a",
  "#036f74",
  "#94436c",
  "#4b5672",
];
export function random(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function brushes(c) {
  function path(d, fill, stroke, w = 1) {
    let p = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function line(d, color, w) {
    path(d, null, color, w);
  }
  function oval(x, y, rx, ry, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fill();
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function at(x, y, s, fn, r = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, s);
    fn();
    c.restore();
  }
  return { path, line, oval, rect, at };
}
export function water(c, w, h, seed = 63) {
  const { line, oval, at, path } = brushes(c),
    rnd = random(seed);
  const g = c.createLinearGradient(0, 0, 0, h);
  ["#edf9ed", "#a5eddf", "#65d8d3", "#87e2d3", "#caf0de"].forEach((v, i) =>
    g.addColorStop(i / 4, v),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 220; i++) {
    let x = rnd() * w,
      y = rnd() * h;
    at(x, y, rnd() + 0.2, () => {
      if (i % 14 === 0) line("M-5 0q2 2 4 0q2 2 4 0", "#11696c47", 0.8);
      else
        oval(
          0,
          0,
          1 + rnd() * 6,
          0.23 + rnd() * 0.4,
          i % 5 ? "#ffffff62" : "#309a9e42",
        );
    });
  }
  // Wisps of reflected clouds
  for (let i = 0; i < 12; i++)
    at(i % 2 ? w - rnd() * 40 : rnd() * 35, rnd() * h, 0.5 + rnd(), () => {
      path(
        "M-45 1Q-43 -5 -25 -5Q-19 -17 -10 -10Q6 -26 14 -10Q30 -13 30 -4Q42 -5 50 0Z",
        "#ffffef51",
      );
      oval(7, 4, 20, 1, "#ffffef66");
    });
}
function island(c, k, rnd, variant) {
  const { path: p, line: l, oval: o, rect: b, at } = brushes(c);
  const land = [
    "#75ad57",
    "#c5ca58",
    "#a8cf58",
    "#f1cf76",
    "#b8cb52",
    "#a6b3b9",
  ][k];
  let coast = [];
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18,
      r = 0.86 + rnd() * 0.24;
    coast.push([Math.cos(a) * 74 * r, Math.sin(a) * 31 * r]);
  }
  function ring(size, y, color, stroke, w) {
    let pts = coast.map(([x, z]) => [x * size, z * size + y]);
    let d = "M" + pts[0];
    for (let i = 1; i <= pts.length; i++) {
      let a = pts[i % pts.length],
        v = pts[(i + 1) % pts.length];
      d += "Q" + a + " " + [(a[0] + v[0]) / 2, (a[1] + v[1]) / 2];
    }
    p(d + "Z", color, stroke, w);
  }
  ring(1.29, 6, "#1ebebe15", "#e1fff884", 0.8);
  ring(1.2, 5, "#119faa40", "#d3ffff97", 1);
  ring(1.12, 4, "#32c2bf", "#90fff6", 2);
  ring(1.03, 3, "#a67c48", milk, 2.6);
  ring(1, 1, "#f6c773");
  ring(0.98, -1, "#ffe49b");
  ring(0.9, -4, land);
  for (let i = 0; i < 100; i++) {
    const a = rnd() * 6.28,
      t = Math.sqrt(rnd());
    o(
      59 * t * Math.cos(a),
      23 * t * Math.sin(a) - 4,
      1 + rnd() * 3,
      rnd() + 0.25,
      i % 3 ? "#4261262e" : "#fff8ab82",
    );
  }
  for (let i = 0; i < 26; i++) {
    let a = rnd() * Math.PI * 2,
      x = 78 * Math.cos(a),
      y = 34 * Math.sin(a) + 4;
    o(x, y, 1 + rnd() * 5, 0.65, "#fffef6bd");
    if (i % 7 === 0) {
      o(x, y - 1, 3, 2, "#376f69");
      o(x - 1, y - 2, 2, 1, "#8f9990");
    }
  }
  function fir(x, y, z) {
    at(x, y, z, () => {
      o(3, 0, 7, 1.7, "#23533665");
      b(-0.7, -8, 1.4, 9, "#703f29");
      p("M0 -25L-5 -14H-3L-7 -8H-4L-8 -2H8L4 -8H7L3 -14H5Z", pine);
      p("M0 -25V-2H-8L-4 -8H-7L-3 -14H-5Z", "#299158");
      l("M-4 -14L-1 -19M-6 -8L-2 -12M-7 -3L-3 -7", "#b4d347", 0.9);
    });
  }
  function tree(x, y, z, color = "#3c9545") {
    at(x, y, z, () => {
      o(3, 0, 7, 1.7, "#23533665");
      b(-0.9, -11, 1.8, 12, "#703f29");
      o(0, -14, 6, 11, pine);
      o(-1, -16, 5, 9, color);
      o(-2, -19, 3, 5, "#bdd54a");
      l("M0 -4V-13M0 -6L-3 -10", "#345734", 0.85);
    });
  }
  function house(x, y, z, roof = red, wall = milk) {
    at(x, y, z, () => {
      p("M-14 0L13 0L23 -4L-6 -5Z", "#133c374a");
      b(-13, -17, 26, 17, wall);
      b(-2, -16, 15, 16, "#dc9958");
      b(7, -23, 3, 8, "#aa4923");
      p("M-15 -15L-8 -27H9L16 -15Z", roof);
      p("M-14 -15L-8 -25L-1 -15Z", wall);
      l("M-15 -15L-8 -27L-1 -15H15", "#923a21", 1.5);
      for (let i = 1; i <= 3; i++)
        l("M" + (-7 + i * 4) + " -25l5 8", "#fdcd8166", 0.8);
      for (let i = 0; i < 3; i++) {
        b(i * 5, -12, 2.2, 4, ink);
        b(i * 5, -5, 2.2, 4, "#8b3d2c");
      }
      b(-10, -7, 4, 7, ink);
      o(-8, -14, 1.8, 2, ink);
      l("M-7 -26H9", "#ffb555", 1.3);
    });
  }
  function peak(x, y, z) {
    at(x, y, z, () => {
      p("M-42 0L-20 -32L-17 -31L0 -68L10 -52L13 -53L39 0Z", "#48799b");
      p("M-42 0L-20 -32L-17 -31L0 -68L-1 -39L-10 -25L-5 -23L-23 0Z", "#9cc4c5");
      p("M0 -68L10 -52L13 -53L36 -5L21 -22L17 -19L8 -43L4 -35Z", "#2c5675");
      p(
        "M-17 -31L0 -68L10 -52L13 -53L24 -31L12 -42L13 -36L6 -44L4 -40L0 -49L-6 -36L-6 -42Z",
        milk,
      );
      p("M0 -68L10 -52L13 -53L19 -41L11 -47L8 -46L2 -57L4 -44Z", "#aadfea");
      l("M-28 -11L-15 -27M-19 -10L-9 -22M2 -36L10 -15", "#d7eff0", 1);
    });
  }
  function flag(x, y, z) {
    at(x, y, z, () => {
      l("M0 0V-18", ink, 1);
      p("M0 -18Q6 -16 12 -18L9 -14L12 -11Q6 -9 0 -12Z", red);
    });
  }
  function palm(x, y, z, rot) {
    at(
      x,
      y,
      z,
      () => {
        l("M0 0Q-6 -21 1 -38", "#944925", 3);
        l("M-1 0Q-7 -21 0 -38", "#f2a053", 1);
        for (let i = 0; i < 7; i++)
          at(
            0,
            -37,
            1,
            () => {
              p("M0 0Q10 -13 23 2L13 -1L14 1L8 -2Z", i % 2 ? pine : "#20945b");
              l("M1 -1Q7 -6 16 -3", "#96c74e", 1);
            },
            i * 0.96,
          );
      },
      rot,
    );
  }
  switch (k) {
    case 0:
      peak(-26, -9, 0.83);
      peak(24, -7, 0.78);
      peak(1, -4, 1.14);
      p("M-63 1L-32 -17L-7 -9L17 -14L53 -8L65 0L27 7L-25 8Z", "#487e41");
      p("M6 -14Q-15 -1 4 3T-9 25L3 27Q30 10 10 3T9 -14Z", "#78e8eb", milk, 1.4);
      for (let i = 0; i < 17; i++) {
        let x = (i % 2 ? 1 : -1) * (15 + rnd() * 42);
        fir(x, rnd() * 15 - 6, 0.5 + rnd() * 0.75);
      }
      house(-17, 10, 0.8);
      fir(-31, 14, 0.83);
      fir(23, 13, 1);
      flag(1, -80, 0.7);
      break;
    case 1:
      for (let i = 0; i < 9; i++) tree(-44 + i * 11, -12, 1.15 + rnd() * 0.6);
      house(-31, -3, 0.91, "#ff7833", "#ffd155");
      house(-9, -12, 1.42, red, "#fff7bc");
      house(25, -7, 1.23, "#f37431", "#ffd385");
      b(7, -51, 12, 44, "#fff4c4");
      b(15, -51, 4, 44, "#f7b66b");
      p("M5 -50L13 -73L21 -50Z", "#b63520");
      o(12, -44, 3, 3, ink);
      o(12, -44, 2, 2, milk);
      b(10, -36, 3, 9, ink);
      house(-17, 10, 1.18, "#d84226");
      house(14, 8, 1.12, "#fd6232", "#ffc481");
      for (let i = 0; i < 9; i++) b(-30 + i * 3, -3, 3, 6, i % 2 ? milk : red);
      for (let x of [5, 18, 31]) {
        b(x, 6, 1, 10, "#985831");
        o(x, 7, 6, 3, red);
        p("M" + x + " 4l-3 5h6Z", milk);
      }
      tree(-47, 4, 1.1);
      tree(45, 4, 1.34);
      tree(52, 7, 0.86);
      break;
    case 2:
      for (let i = -2; i <= 2; i++) tree(i * 16, -10, 1.5 + rnd() * 0.9);
      p("M-10 0Q-7 10 13 12T8 25L22 21Q39 10 10 9L-4 0Z", "#ffe8a7");
      house(20, -5, 1.15, "#176775", "#fcad61");
      house(-7, 4, 1.95, "#e74126", "#ffecb3");
      b(-26, -4, 7, 8, "#247c75");
      for (let x of [-44, 36, 47])
        tree(x, 9, 1 + rnd(), x < 0 ? "#d96827" : "#67a837");
      for (let i = 0; i < 60; i++) {
        let x = (i % 2 ? -1 : 1) * (15 + rnd() * 24);
        o(x, 10 + rnd() * 7, 1.4, 1.2, [red, milk, "#ffbb15"][i % 3]);
      }
      break;
    case 3:
      o(14, 5, 35, 11, "#fce499");
      for (let i = 0; i < 12; i++)
        o(-45 + rnd() * 45, -5 - rnd() * 8, 11, 7, i % 2 ? pine : "#53af46");
      palm(-32, 2, 0.86, -0.33);
      palm(-22, 4, 1.23, 0.17);
      palm(40, 2, 0.85, 0.45);
      at(8, 5, 1, () => {
        l("M0 8V-13", "#7a4a3c", 2);
        for (let i = 0; i < 10; i++) {
          let a = (i * Math.PI) / 5;
          p(
            "M0 -18L" +
              [15 * Math.cos(a), -10 + 6 * Math.sin(a)] +
              "L" +
              [15 * Math.cos(a + 0.64), -10 + 6 * Math.sin(a + 0.64)] +
              "Z",
            i % 2 ? milk : red,
          );
        }
      });
      for (let i = 0; i < 2; i++)
        at(
          -9 + i * 8,
          13,
          1,
          () => {
            o(0, -11, 3, 13, i ? red : "#008c9f");
            b(-3, -10, 6, 2, milk);
          },
          0.23,
        );
      break;
    case 4:
      for (let i = -2; i <= 2; i++) tree(i * 19, -7, 1 + rnd());
      for (let i = 0; i < 7; i++)
        l("M-48 " + i * 2 + "l29 8", i % 2 ? "#fff49b" : "#d85359", 2);
      house(24, 2, 1.1, "#226179");
      p("M-18 7L-12 -40H6L13 7Z", "#ffefc6");
      p("M6 -40L13 7H2V-40Z", "#e9a05b");
      b(-9, -4, 6, 11, ink);
      b(-7, -19, 4, 6, ink);
      p("M-17 -39Q-5 -66 11 -39Z", "#bc3528");
      at(
        -4,
        -37,
        1,
        () => {
          for (let i = 0; i < 4; i++)
            at(
              0,
              0,
              1,
              () => {
                b(5, -6, 27, 6, milk);
                l("M0 0H34M6 -6H32V0", "#683934", 1.3);
                for (let x = 7; x < 32; x += 4) b(x, -6, 0.65, 6, "#ae6655");
              },
              (i * Math.PI) / 2,
            );
          o(0, 0, 3, 3, red);
        },
        0.58,
      );
      for (let i = 0; i < 50; i++)
        o(15 + rnd() * 27, rnd() * 11 + 3, 1.5, 1.4, i % 2 ? "#d43570" : milk);
      break;
    default:
      for (let i = 0; i < 6; i++) fir(i * 12 - 33, -5, 0.7 + rnd());
      const stripe = [
        "#586484",
        "#47668c",
        "#4c8381",
        "#635e87",
        "#7a6278",
        "#54658b",
      ][variant];
      o(
        -26,
        -36,
        13,
        13,
        ["#ffd385", "#fff6df", "#ff9964", "#d1f6ff", "#feab7d", "#ffeb96"][
          variant
        ],
      );
      for (let i = 0; i < 22; i++) {
        let x = rnd() * 90 - 45;
        o(
          x,
          rnd() * 20 - 15,
          14 + rnd() * 10,
          7 + rnd() * 6,
          i % 2 ? "#e3ecf1" : "#fffef0",
        );
      }
      at(0, 4, 1, () => {
        b(-7, -39, 14, 39, "#e1e8ef");
        b(-7, -21, 14, 9, stripe);
        b(-10, -41, 20, 4, ink);
        b(-6, -50, 12, 9, "#ffca54");
        p("M-10 -50L0 -59L10 -50Z", ink);
        p("M0 -45L48 -58V-37Z", "#fffaafac");
      });
  }
}
const spots = [
  [],
  [[200, 206, 1.85]],
  [
    [145, 120, 1.33],
    [254, 287, 1.32],
  ],
  [
    [114, 109, 1.15],
    [294, 197, 1.12],
    [121, 303, 1.16],
  ],
  [
    [101, 105, 1.08],
    [295, 134, 1.13],
    [104, 267, 1.12],
    [293, 303, 1.1],
  ],
  [
    [99, 104, 1.02],
    [305, 117, 1],
    [191, 208, 0.99],
    [85, 302, 0.91],
    [305, 320, 0.95],
  ],
  [
    [96, 94, 0.9],
    [295, 104, 0.92],
    [112, 200, 0.94],
    [307, 226, 0.9],
    [92, 313, 0.89],
    [282, 342, 0.9],
  ],
];
function shipTools(c) {
  const { at, oval: o, path: p, line: l } = brushes(c);
  return { at, o, p, l };
}
export function chart(c, groups, seed, landing = false, ships = c) {
  const { path: p, line: l, oval: o, rect: b, at } = brushes(c);
  c.lineJoin = "round";
  c.lineCap = "round";
  const rnd = random(seed),
    max = Math.max(...groups.map((g) => g.n)),
    n = groups.length;
  const pts = groups.map(({ n: count }, i) => {
    let [x, y, z] = spots[n][i];
    const size = z * (0.76 + 0.24 * Math.sqrt(count / max));
    return [
      x + rnd() * 6 - 3,
      Math.max(7 + 94 * size, y + rnd() * 6 - 3),
      size,
    ];
  });
  // Broken sailing route, behind the land and type
  let d = "M-20 210Q-1 199 " + pts[0].slice(0, 2);
  for (let i = 1; i < n; i++) {
    let [a, b] = pts[i - 1],
      [x, y] = pts[i];
    d +=
      "C" +
      [a + (i % 2 ? 90 : -60), b - 90, x + (i % 2 ? -85 : 75), y + 66, x, y];
  }
  c.setLineDash([3, 5]);
  l(d, "#155662b0", 1.6);
  c.setLineDash([]);
  function boat(x, y, z) {
    const { at, o, p, l } = shipTools(ships);
    at(x, y, z, () => {
      o(0, 1, 18, 1.5, "#258a92");
      p("M-14 -4H14L9 1H-8Z", ink);
      l("M0 -3V-30", ink, 1.2);
      p("M-1 -28Q-13 -19 -14 -6H-1Z", milk);
      p("M2 -23L12 -6H2Z", red);
      p("M0 -30L-8 -28L0 -26Z", red);
      l("M-19 0Q-13 -2 -8 1T9 0T20 0", milk, 1);
    });
  }
  const boats = [
    [],
    [64, 320, 1.3],
    [68, 263, 1.22],
    [289, 87, 1],
    [202, 215, 1],
    [54, 202, 1.06],
    [207, 158, 0.81],
  ];
  boat(...boats[n]);
  if (n === 5) boat(349, 234, 0.76);
  if (n === 1 || n === 3)
    at(335, 336, 0.81, () => {
      c.globalAlpha = 0.73;
      for (let i = 0; i < 8; i++)
        at(
          0,
          0,
          i % 2 ? 0.58 : 1,
          () => {
            p("M0 -34L7 0H-7Z", i === 0 ? red : milk);
            p("M0 -34L7 0H0Z", ink);
          },
          (i * Math.PI) / 4,
        );
      o(0, 0, 5, 5, ink);
      o(0, 0, 3, 3, milk);
    });
  for (let [x, y, z] of [
    [165, 25, 0.68],
    [181, 17, 0.46],
    [25, 144, 0.6],
    [370, 49, 0.79],
    [351, 41, 0.53],
    [190, 318, 0.65],
    [200, 310, 0.4],
    [39, 251, 0.56],
  ])
    at(x, y, z, () => l("M-8 -3Q-4 -5 0 0Q3 -5 8 -4", ink, 2.1));
  pts.forEach(([x, y, s], i) =>
    at(x, y, s, () => island(c, groups[i].k, rnd, i)),
  );
  return pts.map(([x, y, s], i) => {
    const g = groups[i],
      dated = g.label.includes("–"),
      t =
        g.label + (landing || dated ? "" : "  " + g.n.toLocaleString("en-US"));
    const cy = y + Math.min(63, s * 32);
    at(x, cy, 1, () => {
      c.font = '710 15px "DM Sans", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      let r = Math.min(71, Math.ceil(c.measureText(t).width / 2) + 11);
      for (let sign of [-1, 1]) {
        c.save();
        c.scale(sign, 1);
        at(r - 4, 0, 1, () => {
          p("M0 -6L16 -5L11 4L16 14L-5 12Z", "#f9d68d");
          p("M-4 9L4 10L-4 12Z", "#875738");
        });
        c.restore();
      }
      c.shadowColor = "#194b4750";
      c.shadowBlur = 4;
      c.shadowOffsetY = 2;
      p("M-" + r + " -10Q0 -16 " + r + " -10v21Q0 7 -" + r + " 11Z", "#fffbe2");
      c.shadowColor = "transparent";
      c.fillStyle = colors[g.k];
      c.fillText(t, 0, 0, 126);
      if (dated) {
        o(0, -24, 12, 12, ink);
        c.fillStyle = milk;
        c.fillText(g.n, 0, -24, 21);
      }
    });
    return { x, y: cy };
  });
}
export function poster(
  groups,
  seed,
  total,
  want,
  did,
  sample,
  phrase,
  onlyReels,
) {
  const can = document.createElement("canvas");
  can.width = 1200;
  can.height = 1500;
  let c = can.getContext("2d");
  c.scale(3, 3);
  water(c, 400, 500, seed);
  const { rect } = brushes(c);
  c.textAlign = "center";
  c.fillStyle = ink;
  c.font = "810 40px Fraunces, Georgia";
  c.letterSpacing = "-1px";
  c.fillText("The Life I Saved", 200, 55);
  c.letterSpacing = "0px";
  c.font = '650 15px "DM Sans", sans-serif';
  c.fillText(
    total.toLocaleString("en-US") +
      (onlyReels ? " saved reel" : " Instagram save") +
      (total === 1 ? "" : "s") +
      (sample ? " · Sample" : ""),
    200,
    80,
  );
  c.save();
  c.translate(12, 89);
  c.scale(0.94, 0.94);
  chart(c, groups, seed);
  c.restore();
  c.fillStyle = ink;
  c.font = '700 16px "DM Sans", sans-serif';
  c.fillText(
    want + did
      ? want + " still wanted   ·   " + did + " done"
      : phrase ||
          (groups.every((g) => g.k === 5)
            ? "My saves through time"
            : groups[0].k === 5
              ? "Still charting my saves"
              : "Most saved · " + groups[0].label),
    200,
    480,
    361,
  );
  return can;
}
