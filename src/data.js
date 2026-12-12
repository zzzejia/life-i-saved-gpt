import { names } from "./atlas.js";
const words = [
  "travel trip beach vacation explore itinerary roadtrip backpacking getaway hotel resort ski skiing hikes hike hiking sightseeing flights tourism europe italy iceland kyoto paris bali japan tokyo lisbon switzerland thailand",
  "food recipe recipes dinner dessert baking cooking cook noodles breakfast lunch kitchen pasta ramen bread bakery chocolate sourdough cake restaurant sushi pizza coffee foodie brunch foodtok",
  "interior interiors decor interiorDesign homeDecor renovation apartment furniture livingroom bedroom garden gardening plants houseplants ceramics furniture cabin cottage decorating architecture hometour diyhome",
  "workout workouts bouldering skating fitness training pilates yoga swim swimming surfing running runner gym lifting stretching climbing bouldering cycling dancing dance football basketball marathon mobility strength tennis",
  "photography painting paint watercolor watercolour pottery knitting sketchbook artist art illustration drawing guitar piano music crochet filmmaking sewing handmade diy design craft crafts typography woodworking",
].map((s) => new Set(s.toLowerCase().split(" ")));
// Print only a fixed, non-identifying vocabulary. Never interpolate imported prose.
const motifs = new Map(
  Object.entries({
    hike: "Mountain trails",
    hiking: "Mountain trails",
    hikes: "Mountain trails",
    skiing: "Ski slopes",
    backpacking: "Backpacking",
    roadtrip: "Road trips",
    beach: "Beach days",
    pasta: "Pasta nights",
    dinner: "Dinners",
    sourdough: "Fresh bread",
    bread: "Fresh bread",
    brunch: "Sunday brunch",
    ramen: "Ramen",
    baking: "Baking",
    coffee: "Coffee breaks",
    cake: "Baking",
    sushi: "Sushi",
    garden: "Gardens",
    gardening: "Gardens",
    plants: "Houseplants",
    houseplants: "Houseplants",
    cabin: "Cabin life",
    interiors: "Interiors",
    decor: "Decorating",
    yoga: "Yoga",
    swimming: "Swimming",
    swim: "Swimming",
    surfing: "Surfing",
    pilates: "Pilates",
    running: "Running",
    marathon: "Running",
    cycling: "Cycling",
    dance: "Dancing",
    climbing: "Climbing",
    watercolor: "Watercolors",
    photography: "Photography",
    guitar: "Guitar",
    piano: "Piano",
    painting: "Painting",
    knitting: "Knitting",
    pottery: "Pottery",
    sewing: "Sewing",
    crochet: "Crochet",
  }),
);
export function keepsake(groups) {
  const lines = [];
  for (const group of groups) {
    const freq = new Map();
    for (const r of group.items) {
      if (r.manual || group.k === 5) continue;
      for (const text of new Set(
        (r.traits || []).map((key) => motifs.get(key)),
      ))
        freq.set(text, (freq.get(text) || 0) + 1);
    }
    const best = [...freq].sort((a, b) => b[1] - a[1])[0];
    if (best && best[1] >= 2) lines.push(best[0]);
  }
  return lines.length >= 2 ? lines.slice(0, 3).join("  ·  ") : "";
}
export function classify(s) {
  const clean = s.replace(/https?:\/\/\S+|@[\w.]+/g, " ").toLowerCase();
  const tokens = new Set(clean.match(/[a-z]+/g) || []);
  const scores = words.map((set) => [...tokens].filter((x) => set.has(x)));
  const top = Math.max(...scores.map((a) => a.length));
  const k = scores.findIndex((a) => a.length === top);
  if (!top || scores.filter((a) => a.length === top).length > 1)
    return { k: 5, why: "" };
  return {
    k,
    why: scores[k].slice(0, 3).join(", "),
    traits: scores[k].filter((t) => motifs.has(t)),
  };
}
export function groupsFor(rows) {
  const bins = names.map(() => []);
  for (const r of rows) bins[r.k].push(r);
  if (bins[5].length === rows.length) {
    const dates = new Map();
    for (const r of rows) {
      const d = r.time ? new Date(r.time * 1000) : null;
      const label = d ? d.toISOString().slice(0, 7) : "Undated";
      if (!dates.has(label)) dates.set(label, []);
      dates.get(label).push(r);
    }
    if (dates.size > 1) {
      const list = [...dates.keys()].sort().reverse(),
        out = [];
      const step = Math.ceil(list.length / 5);
      for (let i = 0; i < list.length; i += step) {
        const keys = list.slice(i, i + step),
          items = keys.flatMap((key) => dates.get(key));
        const fmt = (x) =>
          x === "Undated"
            ? x
            : new Date(x + "-01").toLocaleDateString("en-US", {
                month: "short",
                year: "2-digit",
                timeZone: "UTC",
              });
        out.push({
          k: 5,
          label:
            keys.length === 1
              ? fmt(keys[0])
              : fmt(keys.at(-1)) + "–" + fmt(keys[0]),
          items,
          n: items.length,
        });
      }
      return out;
    }
  }
  return bins
    .map((items, k) => ({ items, k, label: names[k], n: items.length }))
    .filter((g) => g.n)
    .sort((a, b) => b.n - a.n);
}
export function sample() {
  const lines = [
    [
      "Hike the Dolomites",
      "A week in Kyoto",
      "Take the night train through Italy",
      "A Lisbon getaway",
      "Travel by rail in Switzerland",
      "An Iceland roadtrip",
    ],
    [
      "Handmade pasta recipe",
      "A slow Sunday brunch",
      "Bake sourdough from scratch",
      "Homemade ramen",
      "Pistachio cake",
      "A sunset dinner",
    ],
    [
      "A tiny apartment with tall windows",
      "Grow a balcony garden",
      "A reading nook in the bedroom",
      "A cabin by the lake",
    ],
    [
      "Learn to swim in open water",
      "Sunrise yoga",
      "Run a half marathon",
      "Try surfing",
    ],
    [
      "A watercolor journal",
      "Learn guitar",
      "Throw pottery on a wheel",
      "Evening photography",
    ],
  ];
  return [58, 43, 31, 22, 14].flatMap((n, k) =>
    Array.from({ length: n }, (_, i) => ({
      timestamp: Math.floor(
        Date.UTC(2025, 0, 1 + ((i * 71 + k * 13) % 365)) / 1000,
      ),
      label_values: [
        {
          label: "URL",
          href: "https://www.instagram.com/reel/SYNTHETIC_" + k + "_" + i + "/",
        },
        {
          label: "Caption",
          value:
            lines[k][i % lines[k].length] +
            [
              "",
              " with friends",
              " on a budget",
              " this summer",
              " for two",
              " in spring",
              " on a weekend",
              " in autumn",
              " this year",
              " in winter",
            ][Math.floor(i / lines[k].length)] +
            " #" +
            ["travel", "food", "homeDecor", "fitness", "art"][k],
        },
      ],
    })),
  );
}
