import { getStore } from "@netlify/blobs";

const JSON_HEADERS = { "Content-Type": "application/json" };

export default async (req) => {
  const store = getStore("memories");

  if (req.method === "GET") {
    const { blobs } = await store.list();
    const items = await Promise.all(
      blobs.map(async (b) => {
        const m = await store.get(b.key, { type: "json" });
        return m ? { ...m, id: b.key } : null;
      })
    );
    const memories = items
      .filter((m) => m && m.text)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return new Response(JSON.stringify(memories), { headers: JSON_HEADERS });
  }

  if (req.method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return new Response(JSON.stringify({ error: "Geçersiz istek." }), { status: 400, headers: JSON_HEADERS });
    }

    const name = String(body.name || "").trim();
    const text = String(body.text || "").trim();
    const photoData = String(body.photoData || "");

    if (!name || !text) {
      return new Response(JSON.stringify({ error: "Ad ve anı boş olamaz." }), { status: 400, headers: JSON_HEADERS });
    }
    if (photoData && !photoData.startsWith("data:image/")) {
      return new Response(JSON.stringify({ error: "Geçersiz fotoğraf." }), { status: 400, headers: JSON_HEADERS });
    }

    const createdAt = Date.now();
    const key = createdAt + "-" + crypto.randomUUID();
    await store.setJSON(key, { name, text, photoData, createdAt });

    return new Response(JSON.stringify({ ok: true }), { headers: JSON_HEADERS });
  }

  return new Response("Method not allowed", { status: 405 });
};
