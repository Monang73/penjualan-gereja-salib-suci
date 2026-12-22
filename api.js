// Cloudflare Pages Function: /api
// Rahasia disimpan di Cloudflare Pages > Settings > Variables and Secrets.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "no-store"
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function onRequestPost({ request, env }) {
  if (!env.GAS_WEB_APP_URL || !env.API_TOKEN) {
    return json({ ok: false, error: "Konfigurasi API belum lengkap di Cloudflare." }, 500);
  }

  let payload;
  try {
    payload = await request.json();
  } catch (_) {
    return json({ ok: false, error: "Format permintaan tidak valid." }, 400);
  }

  if (!payload || typeof payload.action !== "string" || !Array.isArray(payload.args)) {
    return json({ ok: false, error: "Aksi atau argumen tidak valid." }, 400);
  }

  try {
    const upstream = await fetch(env.GAS_WEB_APP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: env.API_TOKEN,
        action: payload.action,
        args: payload.args
      }),
      redirect: "follow"
    });
    const body = await upstream.text();
    let data;
    try { data = JSON.parse(body); }
    catch (_) { return json({ ok: false, error: "Apps Script tidak mengembalikan JSON. Periksa URL deployment dan akses Web App." }, 502); }
    return json(data, upstream.ok ? 200 : upstream.status);
  } catch (error) {
    return json({ ok: false, error: "Tidak dapat menghubungi Apps Script: " + (error.message || error) }, 502);
  }
}

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" }
  });
}
