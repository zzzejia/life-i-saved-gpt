import { water, chart, poster, names, colors } from "./atlas.js";
import { groupsFor, keepsake } from "./data.js";
const $ = (id) => document.getElementById(id),
  sheet = $("sheet"),
  board = $("board"),
  landing = $("intro").innerHTML;
const icons = {
  upload: "M12 16V3M6 9l6-6 6 6M4 14v6h16v-6",
  next: "M9 5l7 7-7 7",
  close: "M5 5l14 14M5 19L19 5",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2",
  download: "M12 3v13M6 10l6 6 6-6M4 17v4h16v-4",
  share: "M12 14V2M7 7l5-5 5 5M7 10H4v11h16V10h-3",
  back: "M15 5l-7 7 7 7",
};
const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  icons[name] +
  '"/></svg>';
const btn = (action, title, cls = "", attr = "") =>
  '<button type="button" data-action="' +
  action +
  '" class="' +
  cls +
  '" ' +
  attr +
  ">" +
  title +
  "</button>";
const escape = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const post = (endpoint, data) =>
  fetch("/api/" + endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    signal: AbortSignal.timeout(12000),
  }).then(async (r) => {
    if (!r.ok || !(await r.json()).ok) throw Error();
  });
function count(event) {
  post("count", { event }).catch(() => {});
}
let library = [],
  onlyReels = false,
  rows = [],
  groups = [],
  seed = 42,
  demo = false,
  worker,
  timer,
  noticeTimer,
  previewTimeout,
  previewURL,
  shareFile,
  offset = 0,
  group,
  selection,
  sending = false,
  draft = "",
  feedbackID = "",
  view = "",
  renderToken = 0;
const welcome = [58, 43, 31, 22, 14].map((n, k) => ({ k, n, label: names[k] }));
function say(msg) {
  clearTimeout(noticeTimer);
  $("status").textContent = msg;
  noticeTimer = setTimeout(() => ($("status").textContent = ""), 3500);
}
function clearPreview() {
  clearTimeout(previewTimeout);
  renderToken++;
  if (previewURL) URL.revokeObjectURL(previewURL);
  previewURL = shareFile = null;
}
function stop() {
  clearTimeout(timer);
  worker?.terminate();
  worker = null;
}
sheet.onclose = () => {
  if (sheet.open) return;
  stop();
  clearPreview();
  view = "";
  board.replaceChildren();
  selection = group = null;
};
function open(title, html, kind = "", back = "") {
  clearTimeout(noticeTimer);
  $("status").textContent = "";
  view = kind;
  board.innerHTML =
    '<div class="bar">' +
    (back ? btn(back, icon("back"), "", 'aria-label="Back"') : "") +
    '<h2 id="heading" tabindex="-1">' +
    escape(title) +
    "</h2>" +
    btn("close", icon("close"), "", 'aria-label="Close"') +
    "</div>" +
    html;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  (board.querySelector("[autofocus]") || $("heading")).focus({
    preventScroll: true,
  });
}
function paint() {
  const cn = $("ocean"),
    w = document.body.clientWidth,
    h = document.body.offsetHeight;
  const density = Math.min(devicePixelRatio, 2);
  cn.width = w * density;
  cn.height = h * density;
  const ctx = cn.getContext("2d"),
    z = density * Math.max(1, w / 900);
  ctx.scale(z, z);
  water(ctx, cn.width / z, cn.height / z);
}
new ResizeObserver(paint).observe(document.body);
const howMany = (state) => rows.filter((r) => r.state === state).length;
function draw(animate = true) {
  const home = !rows.length;
  groups = home ? welcome : groupsFor(rows);
  const c = $("art").getContext("2d");
  c.setTransform(3, 0, 0, 3, 0, 0);
  c.clearRect(0, 0, 400, 416);
  const ships = $("ships").getContext("2d");
  ships.setTransform(3, 0, 0, 3, 0, 0);
  ships.clearRect(0, 0, 400, 416);
  const locations = chart(c, groups, seed, home, ships);
  $("places").innerHTML = locations
    .map(({ x, y }, i) =>
      btn(
        "island",
        "",
        "isle",
        'aria-label="' +
          (home ? "Explore sample " : "") +
          groups[i].label +
          " island" +
          (home ? "" : ", " + groups[i].n + " saves") +
          '" style="left:' +
          x / 4 +
          "%;top:" +
          y / 4.16 +
          '%" data-index="' +
          i +
          '"',
      ),
    )
    .join("");
  if (animate) {
    $("sea").classList.remove("appear");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => $("sea").classList.add("appear")),
    );
  }
  if (home) {
    $("intro").innerHTML = landing;
    $("actions").innerHTML =
      btn("upload", icon("upload") + " Import my saves", "primary") +
      btn("sample", "Explore a sample " + icon("next")) +
      '<p class="note">' +
      icon("lock") +
      " Your file stays on your device</p>";
  } else {
    const unknown = rows.filter((r) => r.k === 5).length;
    const sub =
      unknown === rows.length
        ? "No clear topics. Tap an island to label saves."
        : unknown
          ? unknown + " uncharted · Tap to edit"
          : "Tap an island to explore.";
    $("intro").innerHTML =
      "<h1>" +
      (demo ? "Sample map" : "My saved life") +
      "</h1><p>" +
      rows.length.toLocaleString("en-US") +
      (onlyReels ? " reels · " : rows.length === 1 ? " save · " : " saves · ") +
      groups.length +
      " island" +
      (groups.length === 1 ? "" : "s") +
      "<br>" +
      sub +
      "</p>";
    $("actions").innerHTML =
      btn("picture", icon("share") + " Share my map", "primary") +
      '<div class="row">' +
      btn("info", "Map details") +
      btn(
        demo ? "upload" : "delete",
        demo ? "Import my saves" : "Delete my data",
      ) +
      "</div>" +
      (howMany("want") + howMany("did")
        ? '<p class="note">' +
          howMany("want") +
          " still wanted · " +
          howMany("did") +
          " done</p>"
        : "");
  }
}
function upload(error = "") {
  open(
    error ? "Try another file" : "Import your saves",
    (error ? '<p class="error" role="alert">' + error + "</p>" : "") +
      '<div id="drop">Drop your Instagram ZIP here or pick <b>saved_posts.json</b> or <b>saved_posts.html</b>.' +
      btn("choose", icon("upload") + " Choose files", "primary") +
      "</div><h3>Only on this device</h3><p>We read saved posts in this tab. Reload or delete to clear them. We count actions like imports and downloads.</p>" +
      btn("guide", "Get my Instagram export", "secondary") +
      btn("sample", "Explore a sample"),
    "upload",
  );
}
function start(files, index) {
  if (worker) return;
  if (rows.length && !demo)
    return open(
      "A map is open",
      "<p>Delete this map before importing another file.</p>" +
        btn("delete", "Delete my data", "secondary") +
        btn("close", "Keep map"),
    );
  open(
    files ? "Reading your saves" : "Drawing a sample",
    '<progress id="progress" aria-label="Reading files"></progress><p>Looking for saved links and topics on this device.</p>' +
      btn("close", "Cancel", "secondary"),
    "busy",
  );
  function fail(message) {
    stop();
    if (files) count("import_error");
    upload(message);
  }
  try {
    worker = new Worker(new URL("./import.js", import.meta.url), {
      type: "module",
    });
    worker.onerror = () =>
      fail("Could not load the reader. Check your connection and try again.");
    worker.onmessage = ({ data }) => {
      if (!sheet.open || view !== "busy") {
        stop();
        return;
      }
      stop();
      if (data.error === "size")
        return fail(
          "That export is too large. Select just saved_posts.json or HTML, up to 32 MB and 50,000 saves.",
        );
      if (data.error)
        return fail(
          "We couldn’t read this file. Try the original ZIP or an extracted saved_posts file.",
        );
      if (!data.rows.length)
        return fail(
          "No saved Instagram links found. Choose Saved when exporting and include all dates.",
        );
      library = rows = data.rows;
      onlyReels = false;
      demo = !files;
      seed = demo
        ? 42
        : rows.reduce(
            (a, r) =>
              Math.imul(
                a ^ r.time ^ r.url.charCodeAt(r.url.length - 2),
                16777619,
              ),
            37,
          );
      count(demo ? "sample" : "map");
      draw();
      window.scrollTo(0, 0);
      if (index != null) list(index);
      else {
        sheet.close();
        $("intro").querySelector("h1").tabIndex = -1;
        $("intro").querySelector("h1").focus({ preventScroll: true });
      }
    };
    timer = setTimeout(
      () => fail("Reading took too long. Try a smaller Saved export."),
      30000,
    );
    worker.postMessage(files);
  } catch {
    fail("The file reader could not start. Reload this page and try again.");
  }
}
function details() {
  const reels = library.filter((r) => r.url.includes("/reel/")).length;
  const guessed = rows.filter((r) => r.why && !r.manual).length,
    unknown = rows.filter((r) => r.k === 5).length;
  const filter =
    reels > 0 && reels < library.length
      ? btn(
          "filter",
          onlyReels
            ? "Show all " + library.length + " saves"
            : "Show only " + reels + " reel links",
          "secondary",
        )
      : "";
  open(
    "Map details",
    filter +
      (keepsake(groups)
        ? "<p><b>" +
          escape(keepsake(groups)) +
          "</b><br>Recurring themes in your saves</p>"
        : "") +
      "<p>" +
      rows.length +
      " unique " +
      (rows.length === 1 ? "save" : "s") +
      ", including " +
      reels +
      " reel " +
      (reels === 1 ? "link" : "links") +
      ". " +
      guessed +
      " matched by keywords, " +
      rows.filter((r) => r.manual && r.k !== 5).length +
      " placed by you and " +
      unknown +
      " uncharted.</p><p>We look for English words in captions, hashtags and collection names. Ties and missing clues stay uncharted. Dates are grouped by month when no topics match.</p><p>More saves make a bigger island. The route is decorative. Only you can say what you want or did.</p>" +
      groups
        .map((g, i) =>
          btn(
            "island",
            g.label + " · " + g.n + icon("next"),
            "item",
            'data-index="' + i + '" style="color:' + colors[g.k] + '"',
          ),
        )
        .join("") +
      btn("delete", "Delete my data", "danger"),
  );
}
function date(r) {
  return r.time
    ? new Date(r.time * 1000).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Date unknown";
}
function title(r) {
  return escape(
    r.title ||
      r.author ||
      "Saved " + (r.url.includes("/reel/") ? "reel" : "post"),
  );
}
function list(i, start = 0) {
  group = groups[i];
  offset = start;
  const g = group;
  open(
    g.label + " · " + g.n,
    (g.k === 5
      ? "<p>These saves need a topic. Open one to place it on the map.</p>"
      : "") +
      g.items
        .slice(start, start + 20)
        .map((r, j) =>
          btn(
            "item",
            "<span>" +
              title(r) +
              "<small>" +
              date(r) +
              (r.state === "did"
                ? " · Did it"
                : r.state === "want"
                  ? " · Still want"
                  : "") +
              "</small></span>" +
              icon("next"),
            "item",
            'data-index="' + (start + j) + '"',
          ),
        )
        .join("") +
      '<div class="row">' +
      (start ? btn("prev", "Previous") : "") +
      (start + 20 < g.n ? btn("more", "Next 20") : "") +
      "</div>" +
      btn("close", "Back to map", "secondary"),
    "list",
  );
}
function item(i) {
  selection = group.items[i];
  const r = selection;
  const alike = rows.filter(
    (v) => v.k === 5 && v.author && v.author === r.author,
  ).length;
  open(
    "One save",
    "<p>" +
      title(r) +
      "</p><p>" +
      date(r) +
      (r.author && r.title ? " · " + escape(r.author) : "") +
      "</p><p>" +
      (r.manual
        ? "You chose this island."
        : r.why
          ? (r.collection ? "Collection words · " : "Matched words · ") +
            escape(r.why)
          : "No clear topic in this export.") +
      "</p>" +
      (demo
        ? ""
        : '<a href="' +
          escape(r.url) +
          '" target="_blank" rel="noopener noreferrer">Open on Instagram ↗</a>') +
      '<label>Island<select id="topic">' +
      names
        .map(
          (name, j) =>
            '<option value="' +
            j +
            '" ' +
            (j === r.k ? "selected" : "") +
            ">" +
            name +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      (alike > 1
        ? '<label class="check"><input type="checkbox" id="bulk">Also place uncharted saves from this account (' +
          alike +
          ")</label>"
        : "") +
      '<label>What happened?<select id="state">' +
      [
        ["", "Just saved"],
        ["want", "Still want"],
        ["did", "Did it"],
      ]
        .map(
          ([v, t]) =>
            '<option value="' +
            v +
            '" ' +
            (v === (r.state || "") ? "selected" : "") +
            ">" +
            t +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      btn("save", "Update map", "primary"),
    "item",
    "return",
  );
}
function picture() {
  clearPreview();
  const token = ++renderToken;
  open("Your picture", '<p role="status">Drawing the print…</p>', "picture");
  const failed = () =>
    open(
      "Couldn’t draw picture",
      "<p>Try again or take a screenshot of your map.</p>" +
        btn("picture", "Try again", "primary"),
    );
  try {
    const canvas = poster(
      groups,
      seed,
      rows.length,
      howMany("want"),
      howMany("did"),
      demo,
      keepsake(groups),
      onlyReels,
    );
    let finished = false;
    function deliver(blob) {
      if (finished || token !== renderToken) return;
      finished = true;
      clearTimeout(previewTimeout);
      if (token !== renderToken || !sheet.open || view !== "picture") return;
      if (!blob) return failed();
      previewURL = URL.createObjectURL(blob);
      shareFile = new File([blob], "the-life-i-saved.png", {
        type: "image/png",
      });
      let canShare = false;
      try {
        canShare =
          navigator.share && navigator.canShare?.({ files: [shareFile] });
      } catch {
        /* Download remains available. */
      }
      open(
        "Your picture",
        '<img id="preview" alt="Map with island names and counts" src="' +
          previewURL +
          '"><p class="note">No accounts, links or captions.</p>' +
          (canShare
            ? btn("share", icon("share") + " Share picture", "primary")
            : "") +
          '<a href="' +
          previewURL +
          '" download="the-life-i-saved.png" class="' +
          (canShare ? "secondary" : "primary") +
          '" data-action="download">' +
          icon("download") +
          ' Download PNG</a><div id="result" role="status"></div>',
        "picture",
      );
    }
    // Some browsers postpone toBlob until idle. Bound the wait even in a busy tab.
    function fallback() {
      if (finished || token !== renderToken || !sheet.open) return;
      try {
        const raw = atob(canvas.toDataURL("image/png").split(",")[1]);
        const bytes = Uint8Array.from(raw, (x) => x.charCodeAt(0));
        deliver(new Blob([bytes], { type: "image/png" }));
      } catch {
        deliver(null);
      }
    }
    previewTimeout = setTimeout(fallback, 1200);
    try {
      canvas.toBlob((blob) => (blob ? deliver(blob) : fallback()), "image/png");
    } catch {
      fallback();
    }
  } catch {
    failed();
  }
}
function feedback() {
  open(
    "Feedback",
    '<form id="form"><label>What worked or felt off?<textarea autofocus required maxlength="700" rows="5" placeholder="Leave out private details.">' +
      escape(draft) +
      '</textarea></label><p class="note">Only this message goes to the project inbox. Sent feedback stays there after you delete your map.</p><button class="primary">Send feedback</button><div id="result" role="status"></div></form>',
    "feedback",
  );
  const form = $("form"),
    field = form.querySelector("textarea"),
    send = form.querySelector("button");
  field.oninput = () => {
    draft = field.value;
    feedbackID = "";
    field.setCustomValidity("");
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    if (!field.value.trim()) {
      field.setCustomValidity("Write a message first.");
      field.reportValidity();
      return;
    }
    sending = true;
    send.disabled = field.disabled = true;
    send.textContent = "Sending…";
    try {
      feedbackID ||= crypto.randomUUID();
      await post("feedback", { id: feedbackID, message: field.value.trim() });
      draft = feedbackID = "";
      if (form.isConnected || view === "pending")
        open(
          "Feedback sent",
          "<p>Thank you for helping improve the map.</p>" +
            btn("close", "Close", "primary"),
        );
      else say("Feedback sent");
    } catch {
      send.textContent = "Try again";
      send.disabled = field.disabled = false;
      if (form.isConnected)
        $("result").textContent =
          "Delivery unconfirmed. Check your connection and retry.";
      else if (view === "pending") feedback();
      else say("Delivery unconfirmed. Reopen Feedback to retry.");
    } finally {
      sending = false;
    }
  };
}
const actions = {
  close: () => sheet.close(),
  menu: () =>
    open(
      "The Life I Saved",
      btn("privacy", "Privacy", "item") +
        btn("guide", "How it works", "item") +
        btn("feedback", "Feedback", "item") +
        '<a href="https://github.com/zzzejia/life-i-saved-gpt" target="_blank" rel="noopener noreferrer" class="item">Open source on GitHub ↗</a>' +
        btn("delete", "Delete my data", "danger item"),
    ),
  privacy: () =>
    open(
      "Your data",
      "<p>Your export, labels and map stay in this tab. We never load posts from Instagram. Opening a link yourself takes you there.</p><p>Cloudflare serves the site and handles network requests. We store totals for visits, sample maps, imports, errors, download clicks and share handoffs, without user IDs.</p><p>Feedback is optional. The project owner receives your message, a random message ID and the time sent.</p>" +
        btn("delete", "Delete my data", "secondary"),
    ),
  guide: () =>
    open(
      "How it works",
      '<p>Get your saved posts and reels from Instagram. We sort the text into islands here on your device. Missing captions? You can place saves yourself.</p><ol><li>In Instagram, open <b>Accounts Center</b>, then <b>Your information and permissions</b>.</li><li>Choose <b>Export your information</b>, then <b>Create export</b> and your Instagram profile.</li><li>Export to device. Select only <b>Saved</b>, all time, in JSON or HTML.</li><li>When Instagram sends the download, bring the ZIP back here.</li></ol><a target="_blank" rel="noopener noreferrer" href="https://accountscenter.instagram.com/info_and_permissions/dyi/">Open Accounts Center ↗</a>' +
        (rows.length && !demo
          ? btn("close", "Back to map", "primary")
          : btn("upload", "Import my saves", "primary")),
    ),
  upload: () => upload(),
  choose: () => $("file").click(),
  sample: () => start(null),
  island: (i) => (rows.length ? list(i) : start(null, i)),
  filter: () => {
    onlyReels = !onlyReels;
    rows = onlyReels
      ? library.filter((r) => r.url.includes("/reel/"))
      : library;
    sheet.close();
    draw();
    say(onlyReels ? "Showing reel links only" : "Showing all saves");
  },
  info: details,
  item,
  return: () => list(groups.indexOf(group), offset),
  prev: () => list(groups.indexOf(group), offset - 20),
  more: () => list(groups.indexOf(group), offset + 20),
  save: () => {
    const k = Number($("topic").value),
      r = selection;
    if ($("bulk")?.checked && k !== 5)
      for (const v of rows)
        if (v.k === 5 && r.author === v.author) {
          v.k = k;
          v.manual = true;
        }
    if (r.k !== k) {
      r.k = k;
      r.manual = true;
    }
    r.state = $("state").value;
    sheet.close();
    draw();
    say("Map updated");
  },
  delete: () =>
    open(
      "Delete my data?",
      "<p>This clears your map, edits and unsent draft from this tab. Your original file, downloaded images, sent feedback and anonymous totals stay where they are.</p>" +
        btn("close", "Cancel", "secondary", "autofocus") +
        btn("erase", "Delete from this tab", "primary danger"),
    ),
  erase: () => {
    stop();
    clearPreview();
    selection = group = null;
    library = rows = groups = [];
    onlyReels = false;
    demo = false;
    seed = 42;
    draft = feedbackID = "";
    $("file").value = "";
    sheet.close();
    board.replaceChildren();
    draw();
    say("Cleared from this tab");
  },
  feedback: () =>
    sending
      ? open("Sending feedback", "<p>Waiting for delivery…</p>", "pending")
      : feedback(),
  picture,
  async share(i, el) {
    const result = $("result");
    el.disabled = true;
    result.textContent = "Opening share sheet…";
    try {
      await navigator.share({ files: [shareFile] });
      count("share");
      result.textContent = "Handed to your device.";
    } catch (e) {
      result.textContent =
        e.name === "AbortError"
          ? "Sharing canceled."
          : "Sharing failed. Download the PNG instead.";
    } finally {
      el.disabled = false;
    }
  },
  download(i, el, e) {
    if (el.dataset.wait) {
      e.preventDefault();
      return;
    }
    el.dataset.wait = "yes";
    setTimeout(() => delete el.dataset.wait, 1300);
    count("download");
    $("result").textContent =
      "Download requested. If it didn’t start, press and hold the picture to save.";
  },
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  if (e.detail > 1) {
    e.preventDefault();
    return;
  }
  actions[el.dataset.action]?.(Number(el.dataset.index), el, e);
});
$("file").onchange = (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (files.length) start(files);
};
window.addEventListener("dragover", (e) => {
  e.preventDefault();
  document.body.classList.add("drag");
});
window.addEventListener("dragleave", () =>
  document.body.classList.remove("drag"),
);
window.addEventListener("drop", (e) => {
  e.preventDefault();
  document.body.classList.remove("drag");
  if (e.dataTransfer.files.length && (!sheet.open || view === "upload"))
    start([...e.dataTransfer.files]);
});
draw();
document.fonts.ready.then(() => draw(false));
count("visit");
