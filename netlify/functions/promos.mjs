// Promociones de Haros Veterinaria.
// GET    /api/promos          -> promociones vigentes hoy (hora de Hermosillo), público
// GET    /api/promos?all=1    -> todas (requiere contraseña)
// POST   /api/promos          -> crea {title, description, price, image, start, end} (requiere contraseña)
// PUT    /api/promos?id=...   -> edita una promoción (requiere contraseña)
// DELETE /api/promos?id=...   -> elimina una promoción y su foto (requiere contraseña)
// Las promociones vencidas se eliminan solas: aquí en cada lectura y a diario en promos-cleanup.mjs.
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { json, authorized, todayHermosillo, cleanImage, cleanPrice, text, deleteImage, pruneExpired } from "../lib/common.mjs";

const KEY = "list";
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PLACEHOLDER_PRICE = 299; // precio de ejemplo para promociones creadas antes de pedir precio
const validDate = (d) => DATE.test(d) && !Number.isNaN(Date.parse(d + "T00:00:00Z"));

function read(body, prev = {}) {
  const p = {
    title: text(body.title ?? prev.title, 80),
    description: text(body.description ?? prev.description, 280),
    start: String(body.start ?? prev.start ?? ""),
    end: String(body.end ?? prev.end ?? ""),
    price: cleanPrice(body.price ?? prev.price),
    image: "image" in body ? cleanImage(body.image) : (prev.image || ""),
  };
  if (!p.title) return { error: "Escribe el nombre de la promoción." };
  if (p.price === null) return { error: "Escribe un precio válido." };
  if (!validDate(p.start) || !validDate(p.end)) return { error: "Fechas inválidas." };
  if (p.end < p.start) return { error: "La fecha de terminación no puede ser antes de la de inicio." };
  if (p.end < todayHermosillo()) return { error: "La fecha de terminación ya pasó." };
  return { p };
}

export default async (req) => {
  const store = getStore("promos");
  const url = new URL(req.url);
  let list = (await store.get(KEY, { type: "json" })) || [];

  // Las promociones creadas antes de existir el campo de precio reciben un precio de ejemplo.
  let dirty = false;
  if (list.some((p) => p.price === undefined || p.price === null)) {
    list = list.map((p) => (p.price === undefined || p.price === null ? { ...p, price: PLACEHOLDER_PRICE, placeholder: true } : p));
    dirty = true;
  }
  const pruned = await pruneExpired(list);
  if (pruned.removed.length) { list = pruned.list; dirty = true; }
  if (dirty) await store.setJSON(KEY, list);

  if (req.method === "GET") {
    if (url.searchParams.get("all") === "1") {
      if (!authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);
      return json(list);
    }
    const t = todayHermosillo();
    return json(list.filter((p) => p.start <= t && t <= p.end).map(({ placeholder, ...p }) => p));
  }

  if (!authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);
  const id = url.searchParams.get("id");

  if (req.method === "POST" || req.method === "PUT") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "Datos inválidos." }, 400); }
    if (req.method === "POST") {
      if (list.length >= 100) return json({ error: "Hay demasiadas promociones guardadas; elimina algunas." }, 400);
      const { p, error } = read(body);
      if (error) return json({ error }, 400);
      const promo = { id: randomUUID(), ...p, created: new Date().toISOString() };
      list.push(promo);
      await store.setJSON(KEY, list);
      return json(promo, 201);
    }
    const i = list.findIndex((p) => p.id === id);
    if (i < 0) return json({ error: "No existe esa promoción." }, 404);
    const { p, error } = read(body, list[i]);
    if (error) return json({ error }, 400);
    if (list[i].image && list[i].image !== p.image) await deleteImage(list[i].image);
    const { placeholder, ...prev } = list[i];
    list[i] = { ...prev, ...p, updated: new Date().toISOString() };
    await store.setJSON(KEY, list);
    return json(list[i]);
  }

  if (req.method === "DELETE") {
    const gone = list.find((p) => p.id === id);
    if (!gone) return json({ error: "No existe esa promoción." }, 404);
    await store.setJSON(KEY, list.filter((p) => p.id !== id));
    await deleteImage(gone.image);
    return json({ ok: true });
  }

  return json({ error: "Método no permitido." }, 405);
};

export const config = { path: "/api/promos" };
