// Servicios de Haros Veterinaria: /api/services (ver netlify/lib/catalog.mjs).
import { catalog } from "../lib/catalog.mjs";

// Valores iniciales. Los precios son de ejemplo (placeholder: true) hasta que se editen.
const DEFAULTS = [
  { id: "consulta", title: "Consulta", description: "Revisión de tu mascota y orientación clara sobre lo que necesita.", price: 350, image: "", placeholder: true },
  { id: "preventiva", title: "Medicina preventiva", description: "Vacunas, desparasitación y revisiones para mantenerla sana.", price: 250, image: "", placeholder: true },
  { id: "hospital", title: "Hospital veterinario", description: "Atención para cuando tu mascota necesita cuidados más de cerca.", price: 800, image: "", placeholder: true },
  { id: "seguimiento", title: "Seguimiento", description: "Te acompañamos después de la consulta para ver cómo evoluciona.", price: 200, image: "", placeholder: true },
];

export default catalog({ store: "services", defaults: DEFAULTS, noun: "servicio" });
export const config = { path: "/api/services" };
