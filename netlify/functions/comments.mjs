import { getStore } from "@netlify/blobs";

const JSON_HEADERS = { "Content-Type": "application/json" };
// Anı numarası: zaman damgası + tire + 36 karakterlik rastgele kod
const ID_PATTERN = /^[0-9]+-[0-9a-f-]{36}$/;

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

export default async (req) => {
  const comments = getStore("comments");

  if (req.method === "GET") {
    const memoryId = new URL(req.url).searchParams.get("memoryId") || "";
    if (!ID_PATTERN.test(memoryId)) return reply({ error: "Geçersiz anı." }, 400);

    const { blobs } = await comments.list({ prefix: memoryId + "/" });
    const items = await Promise.all(
      blobs.map((b) => comments.get(b.key, { type: "json" }))
    );
    const list = items
      .filter((c) => c && c.text)
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    return reply(list);
  }

  if (req.method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return reply({ error: "Geçersiz istek." }, 400);
    }

    const memoryId = String(body.memoryId || "");
    const name = String(body.name || "").trim();
    const text = String(body.text || "").trim();

    if (!ID_PATTERN.test(memoryId)) return reply({ error: "Geçersiz anı." }, 400);
    if (!name || !text) return reply({ error: "Ad ve yorum boş olamaz." }, 400);

    const memory = await getStore("memories").get(memoryId, { type: "json" });
    if (!memory) return reply({ error: "Bu anı bulunamadı." }, 404);

    const createdAt = Date.now();
    const key = memoryId + "/" + createdAt + "-" + crypto.randomUUID();
    await comments.setJSON(key, { name, text, createdAt });
    return reply({ ok: true });
  }

  return new Response("Method not allowed", { status: 405 });
};
