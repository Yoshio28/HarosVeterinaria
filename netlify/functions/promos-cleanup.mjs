// Función programada: todos los días a las 00:05 de Hermosillo (07:05 UTC)
// elimina las promociones cuya fecha de terminación ya pasó, junto con sus fotos.
import { getStore } from "@netlify/blobs";
import { pruneExpired } from "../lib/common.mjs";

export default async () => {
  const store = getStore("promos");
  const list = (await store.get("list", { type: "json" })) || [];
  const { list: keep, removed } = await pruneExpired(list);
  if (removed.length) await store.setJSON("list", keep);
  console.log(`Promociones vencidas eliminadas: ${removed.length}`);
};

export const config = { schedule: "5 7 * * *" };
