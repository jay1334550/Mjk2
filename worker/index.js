let ready;

function initialize(db) {
  if (!ready) {
    ready = db.prepare(
      "CREATE TABLE IF NOT EXISTS post_views (path TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)"
    ).run().catch(error => { ready = undefined; throw error; });
  }
  return ready;
}

function reply(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {"Cache-Control": "no-store"}
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/views") return env.ASSETS.fetch(request);
    if (request.method !== "GET" && request.method !== "POST") {
      return reply({error: "Method not allowed"}, 405);
    }
    try {
      const path = request.method === "POST"
        ? (await request.json()).path : url.searchParams.get("path");
      if (typeof path !== "string" || path.length > 1000 ||
          !path.startsWith("/posts/") || !path.endsWith("/") ||
          path.includes("?") || path.includes("#") || path.includes("..")) {
        return reply({error: "Invalid article path"}, 400);
      }
      await initialize(env.DB);
      const row = request.method === "POST"
        ? await env.DB.prepare(
            "INSERT INTO post_views (path, views) VALUES (?, 1) " +
            "ON CONFLICT(path) DO UPDATE SET views = views + 1 RETURNING views"
          ).bind(path).first()
        : await env.DB.prepare("SELECT views FROM post_views WHERE path = ?").bind(path).first();
      return reply({views: row?.views ?? 0});
    } catch {
      return reply({error: "Views unavailable"}, 503);
    }
  }
};
