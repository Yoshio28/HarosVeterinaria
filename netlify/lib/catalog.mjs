// Catálogo administrable genérico (servicios, accesorios...).
// GET    ?all=1 opcional (con contraseña muestra marcas de "precio de ejemplo")
// POST   crea {title, description, price, image}
// PUT    ?id=... edita
// DELETE ?id=... elimina (y borra su foto subida)
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import { json, authorized, cleanImage, cleanPrice, text, deleteImage } from "./common.mjs";

export function catalog({ store: storeName, defaults, noun, max = 30 }) {
  const KEY = "list";
  const read = (body) => {
    const s = { title: text(body.title, 80), description: text(body.description, 280), price: cleanPrice(body.price), image: cleanImage(body.image) };
    if (!s.title) return { error: `Escribe el nombre del ${noun}.` };
    if (s.price === null) return { error: "Escribe un precio válido." };
    return { s };
  };

  return async (req) => {
    const store = getStore(storeName);
    const url = new URL(req.url);
    const list = (await store.get(KEY, { type: "json" })) || defaults.map((s) => ({ ...s }));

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
        if (list.length >= max) return json({ error: `Puedes tener hasta ${max} elementos.` }, 400);
        const item = { id: randomUUID(), ...s, created: new Date().toISOString() };
        list.push(item);
        await store.setJSON(KEY, list);
        return json(item, 201);
      }
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return json({ error: `No existe ese ${noun}.` }, 404);
      if (list[i].image && list[i].image !== s.image) await deleteImage(list[i].image);
      list[i] = { id: list[i].id, ...s, updated: new Date().toISOString() };
      await store.setJSON(KEY, list);
      return json(list[i]);
    }

    if (req.method === "DELETE") {
      const gone = list.find((x) => x.id === id);
      if (!gone) return json({ error: `No existe ese ${noun}.` }, 404);
      await store.setJSON(KEY, list.filter((x) => x.id !== id));
      await deleteImage(gone.image);
      return json({ ok: true });
    }

    return json({ error: "Método no permitido." }, 405);
  };
}
