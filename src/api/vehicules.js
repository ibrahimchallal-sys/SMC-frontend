import api from "./client.js";

/**
 * Véhicules de la flotte (API Symfony → Supabase `vehicules`).
 * Paramètres supportés côté API : q, marque, categorie, carburant, boite, etat,
 * tri, limit, debut et fin (YYYY-MM-DD).
 */
export async function fetchVehicules(params = {}, config = {}) {
  const { data } = await api.get("/api/vehicules", { params, ...config });
  return Array.isArray(data) ? data : [];
}

export async function fetchVehicule(id, config = {}) {
  const { data } = await api.get(`/api/vehicules/${encodeURIComponent(id)}`, config);
  return data;
}

export function messageErreurApi(error, fallback = "Impossible de charger les véhicules depuis le serveur.") {
  return error?.response?.data?.error || error?.message || fallback;
}
