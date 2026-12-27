const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store"
};

const json = (payload, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: JSON_HEADERS
});

const UPSERT_SIGNUP = `
  INSERT INTO email_signups (email, site_updates, product_news)
  VALUES (?, ?, ?)
  ON CONFLICT(email) DO UPDATE SET
    site_updates = excluded.site_updates,
    product_news = excluded.product_news,
    updated_at = CURRENT_TIMESTAMP
`;

function databaseReady(env) {
  return Boolean(env.DB && typeof env.DB.prepare === "function");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/subscribe/status") {
      if (request.method !== "GET") return json({ message: "Method not allowed." }, 405);
      return json({ ready: databaseReady(env) });
    }

    if (url.pathname === "/api/subscribe") {
      if (request.method !== "POST") return json({ message: "Method not allowed." }, 405);
      const origin = request.headers.get("origin");
      if (origin && origin !== url.origin) return json({ message: "Request not allowed." }, 403);
      const contentType = request.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return json({ message: "Please submit the signup form again." }, 415);
      }
      const declaredLength = Number(request.headers.get("content-length") || 0);
      if (declaredLength > 4096) return json({ message: "Request is too large." }, 413);

      let body;
      try {
        const raw = await request.text();
        if (raw.length > 4096) return json({ message: "Request is too large." }, 413);
        body = JSON.parse(raw);
      } catch {
        return json({ message: "Please check the form and try again." }, 400);
      }

      // Return a neutral success to simple bots, but never forward their payload.
      if (typeof body?.website === "string" && body.website.trim()) return json({ ok: true });

      const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ message: "Enter a valid email address." }, 400);
      }
      if (body?.updates !== true) {
        return json({ message: "Please choose site updates to save your signup." }, 400);
      }
      if (!databaseReady(env)) {
        return json({ message: "Email signup is not connected yet. Your address was not saved." }, 503);
      }

      try {
        const result = await env.DB.prepare(UPSERT_SIGNUP)
          .bind(email, 1, body?.promotions === true ? 1 : 0)
          .run();
        if (result?.success === false) throw new Error("Database write failed");
        return json({ ok: true });
      } catch {
        // Keep database diagnostics and personally identifying information private.
        return json({ message: "We couldn't save your preferences. Please try again later." }, 503);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
