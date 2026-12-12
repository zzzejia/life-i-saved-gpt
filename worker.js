// Only public, fixed counters are readable here. Feedback retrieval requires Cloudflare access.
const events = ["visit", "sample", "map", "download", "share", "import_error"];
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    const reply = (data, status = 200) =>
      Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
    try {
      if (req.method === "GET" && u.pathname === "/api/counts") {
        const { results } = await env.DB.prepare(
          "SELECT event,total FROM counts",
        ).all();
        return reply(
          Object.fromEntries(
            events.map((e) => [
              e,
              results.find((r) => r.event === e)?.total || 0,
            ]),
          ),
        );
      }
      if (
        req.method !== "POST" ||
        req.headers.get("Origin") !== u.origin ||
        req.headers.get("content-type") !== "application/json" ||
        Number(req.headers.get("content-length") || Infinity) > 4096
      )
        return reply({}, 400);
      const { event, message, id } = await req.json();
      if (u.pathname === "/api/count" && events.includes(event)) {
        await env.DB.prepare(
          "INSERT INTO counts(event,total) VALUES(?,1) ON CONFLICT(event) DO UPDATE SET total=total+1",
        )
          .bind(event)
          .run();
      } else if (
        u.pathname === "/api/feedback" &&
        typeof message === "string" &&
        message.trim() &&
        message.length <= 700 &&
        typeof id === "string" &&
        /^[a-f0-9-]{36}$/.test(id)
      ) {
        await env.DB.prepare(
          "INSERT OR IGNORE INTO feedback(id,message) VALUES(?,?)",
        )
          .bind(id, message.trim())
          .run();
      } else return reply({}, 400);
      return reply({ ok: true });
    } catch {
      return reply({}, 503);
    }
  },
};
