// Promociones de Haros Veterinaria.
// GET    /api/promos          -> promociones vigentes hoy (hora de Hermosillo), público
// GET    /api/promos?all=1    -> todas (requiere contraseña)
// POST   /api/promos          -> crea una promoción {title, description, start, end} (requiere contraseña)
// DELETE /api/promos?id=...   -> elimina una promoción (requiere contraseña)
// La contraseña se define en Netlify: Site configuration → Environment variables → ADMIN_PASSWORD
// y se envía en el encabezado "x-admin-password".
import { getStore } from "@netlify/blobs";
import { timingSafeEqual, randomUUID } from "node:crypto";

const KEY = "list";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const todayHermosillo = () => new Date(Date.now() - 7 * 3600e3).toISOString().slice(0, 10);

function authorized(req) {
  const expected = process.env.ADMIN_PASSWORD || "";
  const given = req.headers.get("x-admin-password") || "";
  if (!expected) return false;
  const a = Buffer.from(expected), b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

const validDate = (d) => DATE.test(d) && !Number.isNaN(Date.parse(d + "T00:00:00Z"));

export default async (req) => {
  const store = getStore("promos");
  const url = new URL(req.url);
  const list = (await store.get(KEY, { type: "json" })) || [];

  if (req.method === "GET") {
    if (url.searchParams.get("all") === "1") {
      if (!authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);
      return json(list);
    }
    const t = todayHermosillo();
    return json(list.filter((p) => p.start <= t && t <= p.end));
  }

  if (!authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "Datos inválidos." }, 400); }
    const title = String(body.title || "").trim().slice(0, 80);
    const description = String(body.description || "").trim().slice(0, 280);
    const start = String(body.start || "");
    const end = String(body.end || "");
    if (!title) return json({ error: "Escribe el nombre de la promoción." }, 400);
    if (!validDate(start) || !validDate(end)) return json({ error: "Fechas inválidas." }, 400);
    if (end < start) return json({ error: "La fecha de terminación no puede ser antes de la de inicio." }, 400);
    if (list.length >= 100) return json({ error: "Hay demasiadas promociones guardadas; elimina algunas." }, 400);
    const promo = { id: randomUUID(), title, description, start, end, created: new Date().toISOString() };
    list.push(promo);
    await store.setJSON(KEY, list);
    return json(promo, 201);
  }

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id");
    const next = list.filter((p) => p.id !== id);
    if (next.length === list.length) return json({ error: "No existe esa promoción." }, 404);
    await store.setJSON(KEY, next);
    return json({ ok: true });
  }

  return json({ error: "Método no permitido." }, 405);
};

export const config = { path: "/api/promos" };
