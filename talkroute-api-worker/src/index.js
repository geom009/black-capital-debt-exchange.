const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), { status, headers: JSON_HEADERS });
}

function unauthorized() {
  return json({ error: "Unauthorized" }, 401);
}

async function talkrouteGet(path, env) {
  const response = await fetch(`https://api.talkroute.com/api${path}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${env.TALKROUTE_API_KEY}`,
      Accept: "application/json"
    }
  });
  const body = await response.text();
  if (!response.ok) {
    // Do not forward provider response bodies, which may contain account details.
    throw new Error(`Talkroute request failed with status ${response.status}`);
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new Error("Talkroute returned an unexpected response.");
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, service: "Black Capital Talkroute API", mode: "read-only" });
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    // Require a separate application token; never expose the Talkroute key to browsers.
    const supplied = request.headers.get("authorization") || "";
    if (!env.BCDE_API_ACCESS_TOKEN || supplied !== `Bearer ${env.BCDE_API_ACCESS_TOKEN}`) {
      return unauthorized();
    }

    if (!env.TALKROUTE_API_KEY || !env.BCDE_TALKROUTE_NUMBER) {
      return json({ error: "Worker secrets are not fully configured." }, 503);
    }

    try {
      if (url.pathname === "/api/verify-number") {
        const data = await talkrouteGet("/v2/virtual-numbers", env);
        const numbers = Array.isArray(data) ? data : (data.data || data.virtualNumbers || data.virtual_numbers || []);
        const target = String(env.BCDE_TALKROUTE_NUMBER).replace(/[^+0-9]/g, "");
        const match = numbers.find(item => {
          const value = String(item.phoneNumber || item.phone_number || item.number || "").replace(/[^+0-9]/g, "");
          return value === target;
        });

        if (!match) {
          return json({ verified: false, message: "The configured Black Capital number was not found. No other number was selected." }, 404);
        }

        return json({
          verified: true,
          business: "Black Capital Debt Exchange",
          phoneNumber: match.phoneNumber || match.phone_number || match.number,
          description: match.description || null,
          textMessagingAllowed: match.textMessagingAllowed ?? match.text_messaging_allowed ?? null,
          voiceEnabled: match.voiceEnabled ?? match.voice_enabled ?? null,
          mode: "read-only"
        });
      }

      if (url.pathname === "/api/account-check") {
        // Minimal connectivity check; return no account profile or personal data.
        await talkrouteGet("/v2/account", env);
        return json({ connected: true, provider: "Talkroute", mode: "read-only" });
      }

      return json({ error: "Not found" }, 404);
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "Upstream request failed" }, 502);
    }
  }
};
