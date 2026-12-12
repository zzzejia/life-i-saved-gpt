import { unzipSync, strFromU8 } from "fflate";
import { parseDocument, DomUtils } from "htmlparser2";
import { classify } from "./data.js";
function link(v) {
  if (typeof v !== "string") return;
  const m = v.match(
    /^https?:\/\/(?:(?:www|m)\.)?instagram\.com\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]{1,100})(?:[/?#]|$)/i,
  );
  if (m)
    return (
      "https://www.instagram.com/" +
      m[1].replace("reels", "reel") +
      "/" +
      m[2] +
      "/"
    );
}
function clean(v) {
  if (typeof v !== "string") return "";
  if (/[ÃÂð]/.test(v))
    try {
      v = new TextDecoder("utf-8", { fatal: true }).decode(
        Uint8Array.from(v, (x) => x.charCodeAt(0)),
      );
    } catch {}
  return v.replace(/\s+/gu, " ").trim();
}
function record(url, t, author, text) {
  if (!url) return;
  const time = Number(t) > 0 && Number(t) < 5e9 ? Number(t) : 0;
  const title = clean(text).slice(0, 4000);
  return {
    url,
    time,
    author: clean(author).slice(0, 90),
    title: title.slice(0, 180),
    ...classify(title),
  };
}
function jsonRows(data) {
  let list = data?.saved_saved_media ?? data?.saved_posts ?? data;
  if (!Array.isArray(list)) list = [list];
  return list.map((entry) => {
    if (!entry || typeof entry !== "object") return;
    const fields = entry.label_values;
    if (Array.isArray(fields)) {
      const target = fields
        .map((f) => link(f?.href) || link(f?.value))
        .find(Boolean);
      const plain = fields.filter((f) => f?.value && !f.href && !link(f.value));
      const text =
        plain.find((f) => f.label === "Caption")?.value || plain[0]?.value;
      let author = "",
        tags = [];
      for (const group of fields) {
        if (!Array.isArray(group?.dict)) continue;
        for (const block of group.dict) {
          const items = block?.dict;
          if (!Array.isArray(items)) continue;
          if (items.length === 1 && items[0]?.value && !items[0].href)
            tags.push(items[0].value);
          if (group.title === "Owner" || items.length >= 3)
            author =
              items.find((f) => f.label === "Username")?.value ||
              items.at(-1)?.value;
        }
      }
      return record(
        target,
        entry.timestamp,
        author,
        [text, ...tags.map((t) => "#" + t)].filter(Boolean).join(" "),
      );
    }
    const fields2 = Object.values(entry.string_map_data || {}).concat(
      entry.string_list_data || [],
    );
    const f = fields2.find((f) => link(f?.href));
    return record(
      link(f?.href),
      f?.timestamp || entry.timestamp,
      entry.title || f?.value,
      entry.caption || entry.string_map_data?.Caption?.value,
    );
  });
}
function htmlRows(s) {
  // No browser DOM: imported tags cannot run scripts or initiate network requests.
  const doc = parseDocument(s);
  const anchors = DomUtils.findAll(
    (el) => el.name === "a" && link(el.attribs.href),
    doc.children,
  );
  const counts = new Map();
  for (const a of anchors)
    for (let el = a, i = 0; el && i < 14; el = el.parent, i++)
      counts.set(el, 1 + (counts.get(el) || 0));
  return anchors.map((a) => {
    let el = a;
    while (
      el.parent &&
      counts.get(el.parent) === 1 &&
      !["article", "section", "li", "body"].includes(el.name) &&
      !/(?:^| )_a6-g(?: |$)/.test(el.attribs?.class)
    )
      el = el.parent;
    const lines = []; // no markup is retained
    function visit(node) {
      if (["style", "script", "head"].includes(node.name)) return;
      if (node.type === "text") {
        const v = clean(node.data);
        if (v && !link(v)) lines.push(v);
      } else node.children?.forEach(visit);
    }
    visit(el);
    let t = 0,
      author = "";
    const text = lines.filter((v) => {
      if (/\d{4}/.test(v) && v.length < 40 && Number.isFinite(Date.parse(v))) {
        t = Date.parse(v) / 1000;
        return false;
      }
      if (
        /^@?[\w.]{1,30}$/.test(v) &&
        !author &&
        !/^(caption|owner|url|title|hashtags)$/i.test(v)
      ) {
        author = v;
        return false;
      }
      return !/^(caption|owner|url|title|hashtags|saved on|name|username)$/i.test(
        v,
      );
    });
    return record(link(a.attribs.href), t, author, text.join(" "));
  });
}
export function parseText(s) {
  s = s.trim();
  return (s.startsWith("<") ? htmlRows(s) : jsonRows(JSON.parse(s))).filter(
    Boolean,
  );
}
export async function readFiles(files) {
  let size = 0,
    rows = new Map(),
    collections = new Map();
  function add(s, name) {
    if (/saved_collections(?:_\d+)?\.json$/i.test(name)) {
      // Older exports place media rows immediately after a collection header.
      try {
        let label = "";
        for (const r of JSON.parse(s).saved_saved_collections || []) {
          const fields = Object.values(r.string_map_data || {});
          const url = fields.map((v) => link(v?.href)).find(Boolean);
          if (!url) {
            label = clean(fields.find((v) => v?.value)?.value);
            continue;
          }
          const id = url.split("/")[4];
          if (label)
            collections.set(
              id,
              ((collections.get(id) || "") + " " + label).slice(0, 2000),
            );
        }
      } catch {
        /* An unknown optional format must not hide saved posts. */
      }
      return;
    }
    for (const r of parseText(s)) {
      const id = r.url.split("/")[4],
        old = rows.get(id);
      if (!old || (!old.title && r.title)) rows.set(id, r);
      if (rows.size > 50000) throw new Error("size");
    }
  }
  const max = 32 * 1024 * 1024;
  if (files.reduce((n, f) => n + f.size, 0) > 250 * 1024 * 1024)
    throw new Error("size");
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      const content = unzipSync(new Uint8Array(await f.arrayBuffer()), {
        filter: (e) => {
          if (
            !/(^|\/)saved_(?:posts|collections)(?:_\d+)?\.(json|html?)$/i.test(
              e.name,
            ) ||
            e.name.includes("__MACOSX") ||
            /saved_collections.*html?$/i.test(e.name)
          )
            return false;
          size += Math.max(e.size, e.originalSize);
          if (size > max || e.size > max) throw new Error("size");
          return true;
        },
      });
      for (const [name, bytes] of Object.entries(content))
        add(strFromU8(bytes), name);
    } else {
      size += f.size;
      if (size > max) throw new Error("size");
      if (!/\.(json|html?)$/i.test(f.name)) throw new Error("format");
      add(await f.text(), f.name);
    }
  }
  for (const [id, r] of rows) {
    if (r.k === 5 && collections.has(id))
      Object.assign(r, classify(collections.get(id)), { collection: true });
  }
  return [...rows.values()].sort((a, b) => b.time - a.time);
}
