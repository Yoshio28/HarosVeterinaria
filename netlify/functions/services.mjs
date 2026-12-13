// Servicios de Haros Veterinaria.
// GET /api/services          -> lista pública de servicios
// PUT /api/services?id=...   -> edita {title, description, price, image} (requiere contraseña)
import { getStore } from "@netlify/blobs";
import { json, authorized, cleanImage, cleanPrice, text, deleteImage } from "../lib/common.mjs";

const KEY = "list";
// Valores iniciales. Los precios son de ejemplo (placeholder: true) hasta que se editen.
const DEFAULTS = [
  { id: "consulta", title: "Consulta", description: "Revisión de tu mascota y orientación clara sobre lo que necesita.", price: 350, image: "", placeholder: true },
  { id: "preventiva", title: "Medicina preventiva", description: "Vacunas, desparasitación y revisiones para mantenerla sana.", price: 250, image: "", placeholder: true },
  { id: "hospital", title: "Hospital veterinario", description: "Atención para cuando tu mascota necesita cuidados más de cerca.", price: 800, image: "", placeholder: true },
  { id: "seguimiento", title: "Seguimiento", description: "Te acompañamos después de la consulta para ver cómo evoluciona.", price: 200, image: "", placeholder: true },
];

export default async (req) => {
  const store = getStore("services");
  const url = new URL(req.url);
  const list = (await store.get(KEY, { type: "json" })) || DEFAULTS;

  if (req.method === "GET") {
    const admin = url.searchParams.get("all") === "1";
    if (admin && !authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);
    return json(admin ? list : list.map(({ placeholder, ...s }) => s));
  }

  if (!authorized(req)) return json({ error: "Contraseña incorrecta." }, 401);

  if (req.method === "PUT") {
    const i = list.findIndex((s) => s.id === url.searchParams.get("id"));
    if (i < 0) return json({ error: "No existe ese servicio." }, 404);
    let body;
    try { body = await req.json(); } catch { return json({ error: "Datos inválidos." }, 400); }
    const title = text(body.title, 80);
    const description = text(body.description, 280);
    const price = cleanPrice(body.price);
    const image = cleanImage(body.image);
    if (!title) return json({ error: "Escribe el nombre del servicio." }, 400);
    if (price === null) return json({ error: "Escribe un precio válido." }, 400);
    if (list[i].image && list[i].image !== image) await deleteImage(list[i].image);
    list[i] = { id: list[i].id, title, description, price, image, updated: new Date().toISOString() };
    await store.setJSON(KEY, list);
    return json(list[i]);
  }

  return json({ error: "Método no permitido." }, 405);
};

export const config = { path: "/api/services" };
