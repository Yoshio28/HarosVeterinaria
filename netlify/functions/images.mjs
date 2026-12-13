// Fotos de promociones y servicios, guardadas en Netlify Blobs.
// POST /api/img        -> sube una imagen (webp, jpeg o png, máx. 3 MB) y devuelve {url} (requiere contraseña)
// GET  /api/img/:id    -> sirve la imagen
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { json, authorized } from "../lib/common.mjs";

const TYPES = ["image/webp", "image/jpeg", "image/png"];
const MAX = 3 * 1024 * 1024;

export default async (req, context) => {
  const store = getStore("images");

  if (req.method === "GET") {
    const id = context.params?.id || "";
    if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("No encontrada", { status: 404 });
    const r = await store.getWithMetadata(id, { type: "arrayBuffer" });
    if (!r) return new Response("No encontrada", { status: 404 });
    return new Response(r.data, {
      headers: { "content-type": r.metadata?.type || "image/webp", "cache-control": "public, max-age=31536000, immutable" },
    });
  }

  if (req.method === "POST") {
    if (!authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);
    const type = (req.headers.get("content-type") || "").split(";")[0].trim();
    if (!TYPES.includes(type)) return json({ error: "Formato de imagen no permitido. Usa JPG, PNG o WebP." }, 400);
    const buf = await req.arrayBuffer();
    if (!buf.byteLength) return json({ error: "La imagen está vacía." }, 400);
    if (buf.byteLength > MAX) return json({ error: "La imagen pesa demasiado (máximo 3 MB)." }, 400);
    const id = randomUUID();
    await store.set(id, buf, { metadata: { type } });
    return json({ url: `/api/img/${id}` }, 201);
  }

  return json({ error: "Método no permitido." }, 405);
};

export const config = { path: ["/api/img", "/api/img/:id"] };
