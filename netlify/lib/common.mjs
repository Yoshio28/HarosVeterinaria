// Utilidades compartidas por las funciones de Haros Veterinaria.
import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// La contraseña vive en la variable de entorno ADMIN_PASSWORD (Netlify) y llega en "x-admin-password".
export function authorized(req) {
  const expected = process.env.ADMIN_PASSWORD || "";
  const given = req.headers.get("x-admin-password") || "";
  if (!expected) return false;
  const a = Buffer.from(expected), b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const todayHermosillo = () => new Date(Date.now() - 7 * 3600e3).toISOString().slice(0, 10);

// Fotos subidas (/api/img/...) o ilustraciones incluidas en el sitio (/assets/products/...).
const IMG = /^(\/api\/img\/[0-9a-f-]{36}|\/assets\/products\/[a-z0-9-]+\.webp)$/;
export const cleanImage = (v) => (typeof v === "string" && IMG.test(v) ? v : "");

// Precio en pesos: número entre 0 y 1,000,000, o null si no es válido.
export function cleanPrice(v) {
  if (v === "" || v === null || v === undefined) return null;
  const n = Math.round(Number(v) * 100) / 100;
  return Number.isFinite(n) && n >= 0 && n <= 1e6 ? n : null;
}

export const text = (v, max) => String(v ?? "").trim().slice(0, max);

export async function deleteImage(url) {
  if (!cleanImage(url) || !url.startsWith("/api/img/")) return;
  try { await getStore("images").delete(url.split("/").pop()); } catch {}
}

// Quita de la lista las promociones cuya fecha de terminación ya pasó (hora de Hermosillo)
// y borra sus fotos. Devuelve { list, removed }.
export async function pruneExpired(list) {
  const t = todayHermosillo();
  const keep = [], removed = [];
  for (const p of list) (p.end && p.end < t ? removed : keep).push(p);
  for (const p of removed) await deleteImage(p.image);
  return { list: keep, removed };
}
