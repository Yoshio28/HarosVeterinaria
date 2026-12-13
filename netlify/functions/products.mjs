// Accesorios a la venta: /api/products (ver netlify/lib/catalog.mjs).
import { catalog } from "../lib/catalog.mjs";

// Valores iniciales con ilustraciones del sitio. Los precios son de ejemplo (placeholder: true) hasta que se editen.
const img = (n) => `/assets/products/${n}.webp`;
export const PRODUCTS = [
  { id: "placa", title: "Placas de identificación", description: "Placa grabada con el nombre de tu mascota y tu teléfono.", price: 150, image: img("placa"), placeholder: true },
  { id: "collar", title: "Collar ajustable", description: "Collar cómodo y resistente, en varias tallas y colores.", price: 180, image: img("collar"), placeholder: true },
  { id: "correa", title: "Correa", description: "Correa resistente con mosquetón metálico para tus paseos.", price: 220, image: img("correa"), placeholder: true },
  { id: "pechera", title: "Pechera", description: "Pechera acolchada que reparte la presión al pasear.", price: 350, image: img("pechera"), placeholder: true },
  { id: "cama", title: "Cama", description: "Cama acolchada para que descanse cómodo en casa.", price: 650, image: img("cama"), placeholder: true },
  { id: "juguete", title: "Juguetes", description: "Pelotas y mordederas para jugar y entretenerse.", price: 120, image: img("juguete"), placeholder: true },
  { id: "plato", title: "Plato para comida y agua", description: "Plato fácil de lavar para su alimento o agua.", price: 160, image: img("plato"), placeholder: true },
  { id: "transportadora", title: "Transportadora", description: "Para llevar a tu perro o gato de forma segura.", price: 850, image: img("transportadora"), placeholder: true },
];

export default catalog({ store: "products", defaults: PRODUCTS, noun: "accesorio", max: 60 });
export const config = { path: "/api/products" };
