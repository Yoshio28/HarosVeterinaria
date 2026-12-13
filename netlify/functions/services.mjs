// Servicios de Haros Veterinaria.
// GET    /api/services          -> lista pública de servicios
// GET    /api/services?all=1    -> lista con marcas de administrador (requiere contraseña)
// POST   /api/services          -> crea {title, description, price, image} (requiere contraseña)
// PUT    /api/services?id=...   -> edita un servicio (requiere contraseña)
// DELETE /api/services?id=...   -> elimina un servicio y su foto (requiere contraseña)
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { json, authorized, cleanImage, cleanPrice, text, deleteImage } from "../lib/common.mjs";

const KEY = "list";
const MAX_SERVICES = 30;
// Valores iniciales. Los precios son de ejemplo (placeholder: true) hasta que se editen.
const DEFAULTS = [
  { id: "consulta", title: "Consulta", description: "Revisión de tu mascota y orientación clara sobre lo que necesita.", price: 350, image: "", placeholder: true },
  { id: "preventiva", title: "Medicina preventiva", description: "Vacunas, desparasitación y revisiones para mantenerla sana.", price: 250, image: "", placeholder: true },
  { id: "hospital", title: "Hospital veterinario", description: "Atención para cuando tu mascota necesita cuidados más de cerca.", price: 800, image: "", placeholder: true },
  { id: "seguimiento", title: "Seguimiento", description: "Te acompañamos después de la consulta para ver cómo evoluciona.", price: 200, image: "", placeholder: true },
];

function read(body) {
  const s = { title: text(body.title, 80), description: text(body.description, 280), price: cleanPrice(body.price), image: cleanImage(body.image) };
  if (!s.title) return { error: "Escribe el nombre del servicio." };
  if (s.price === null) return { error: "Escribe un precio válido." };
  return { s };
}

export default async (req) => {
  const store = getStore("services");
  const url = new URL(req.url);
  const list = (await store.get(KEY, { type: "json" })) || DEFAULTS.map((s) => ({ ...s }));

  if (req.method === "GET") {
    const admin = url.searchParams.get("all") === "1";
    if (admin && !authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);
    return json(admin ? list : list.map(({ placeholder, ...s }) => s));
  }

  if (!authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);
  const id = url.searchParams.get("id");

  if (req.method === "POST" || req.method === "PUT") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "Datos inválidos." }, 400); }
    const { s, error } = read(body);
    if (error) return json({ error }, 400);
    if (req.method === "POST") {
      if (list.length >= MAX_SERVICES) return json({ error: `Puedes tener hasta ${MAX_SERVICES} servicios.` }, 400);
      const svc = { id: randomUUID(), ...s, created: new Date().toISOString() };
      list.push(svc);
      await store.setJSON(KEY, list);
      return json(svc, 201);
    }
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return json({ error: "No existe ese servicio." }, 404);
    if (list[i].image && list[i].image !== s.image) await deleteImage(list[i].image);
    list[i] = { id: list[i].id, ...s, updated: new Date().toISOString() };
    await store.setJSON(KEY, list);
    return json(list[i]);
  }

  if (req.method === "DELETE") {
    const gone = list.find((x) => x.id === id);
    if (!gone) return json({ error: "No existe ese servicio." }, 404);
    await store.setJSON(KEY, list.filter((x) => x.id !== id));
    await deleteImage(gone.image);
    return json({ ok: true });
  }

  return json({ error: "Método no permitido." }, 405);
};

export const config = { path: "/api/services" };
