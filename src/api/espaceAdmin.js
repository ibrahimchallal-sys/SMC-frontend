import api from "./client.js";

const chemin = (valeur) => encodeURIComponent(String(valeur));
const liste = (data) => (Array.isArray(data) ? data : []);

export async function fetchEspaceAdmin() {
  const { data } = await api.get("/api/admin/dashboard");
  return data;
}

/* ---------- Véhicules ---------- */
export async function fetchVehiculesAdmin() {
  const { data } = await api.get("/api/admin/vehicules");
  return liste(data);
}

export async function creerVehiculeAdmin(payload) {
  const { data } = await api.post("/api/admin/vehicules", payload);
  return data;
}

export async function modifierVehiculeAdmin(id, payload) {
  const { data } = await api.patch(`/api/admin/vehicules/${chemin(id)}`, payload);
  return data;
}

export async function supprimerVehiculeAdmin(id) {
  const { data } = await api.delete(`/api/admin/vehicules/${chemin(id)}`);
  return data;
}

/* ---------- Utilisateurs ---------- */
export async function fetchUtilisateursAdmin(params = {}) {
  const { data } = await api.get("/api/admin/utilisateurs", { params });
  return liste(data);
}

export async function creerUtilisateurAdmin(payload) {
  const { data } = await api.post("/api/admin/utilisateurs", payload);
  return data;
}

export async function modifierUtilisateurAdmin(id, payload) {
  const { data } = await api.patch(`/api/admin/utilisateurs/${chemin(id)}`, payload);
  return data;
}

export async function basculerUtilisateurAdmin(id) {
  const { data } = await api.post(`/api/admin/utilisateurs/${chemin(id)}/basculer`);
  return data;
}

export async function supprimerUtilisateurAdmin(id) {
  const { data } = await api.delete(`/api/admin/utilisateurs/${chemin(id)}`);
  return data;
}

/* ---------- Catégories ---------- */
export async function fetchCategoriesAdmin() {
  const { data } = await api.get("/api/admin/categories");
  return liste(data);
}

export async function creerCategorieAdmin(payload) {
  const { data } = await api.post("/api/admin/categories", payload);
  return data;
}

export async function modifierCategorieAdmin(id, payload) {
  const { data } = await api.patch(`/api/admin/categories/${chemin(id)}`, payload);
  return data;
}

export async function supprimerCategorieAdmin(id) {
  const { data } = await api.delete(`/api/admin/categories/${chemin(id)}`);
  return data;
}

/* ---------- Marques ---------- */
export async function fetchMarquesAdmin() {
  const { data } = await api.get("/api/admin/marques");
  return liste(data);
}

export async function creerMarqueAdmin(payload) {
  const { data } = await api.post("/api/admin/marques", payload);
  return data;
}

export async function modifierMarqueAdmin(id, payload) {
  const { data } = await api.patch(`/api/admin/marques/${chemin(id)}`, payload);
  return data;
}

export async function supprimerMarqueAdmin(id) {
  const { data } = await api.delete(`/api/admin/marques/${chemin(id)}`);
  return data;
}

/* ---------- Cautions ---------- */
export async function fetchCautionsAdmin() {
  const { data } = await api.get("/api/admin/cautions");
  return liste(data);
}

export async function creerCautionAdmin(payload) {
  const { data } = await api.post("/api/admin/cautions", payload);
  return data;
}

export async function modifierCautionAdmin(id, payload) {
  const { data } = await api.patch(`/api/admin/cautions/${chemin(id)}`, payload);
  return data;
}

export async function changerStatutCautionAdmin(id, statut, note) {
  const payload = { statut };
  if (note !== undefined) payload.note = note;
  const { data } = await api.post(`/api/admin/cautions/${chemin(id)}/statut`, payload);
  return data;
}

export async function supprimerCautionAdmin(id) {
  const { data } = await api.delete(`/api/admin/cautions/${chemin(id)}`);
  return data;
}

/* ---------- Pénalités ---------- */
export async function fetchPenalitesAdmin() {
  const { data } = await api.get("/api/admin/penalites");
  return liste(data);
}

export async function creerPenaliteAdmin(payload) {
  const { data } = await api.post("/api/admin/penalites", payload);
  return data;
}

export async function modifierPenaliteAdmin(id, payload) {
  const { data } = await api.patch(`/api/admin/penalites/${chemin(id)}`, payload);
  return data;
}

export async function changerStatutPenaliteAdmin(id, statut) {
  const { data } = await api.post(`/api/admin/penalites/${chemin(id)}/statut`, { statut });
  return data;
}

export async function supprimerPenaliteAdmin(id) {
  const { data } = await api.delete(`/api/admin/penalites/${chemin(id)}`);
  return data;
}

/* ---------- Paramètres ---------- */
export async function fetchParametresAdmin() {
  const { data } = await api.get("/api/admin/parametres");
  return data;
}

export async function modifierTauxPenaliteAdmin(taux) {
  const { data } = await api.patch("/api/admin/parametres", { taux_penalite: taux });
  return data;
}

/* ---------- Réservations ---------- */
export async function fetchReservationsAdmin() {
  const { data } = await api.get("/api/admin/reservations");
  return liste(data);
}

export async function creerReservationAdmin(payload) {
  const { data } = await api.post("/api/admin/reservations", payload);
  return data;
}

export async function changerStatutReservationAdmin(id, statut, motif) {
  const payload = { statut };
  if (motif !== undefined) payload.motif = motif;
  const { data } = await api.post(`/api/admin/reservations/${chemin(id)}/statut`, payload);
  return data;
}

export async function supprimerReservationAdmin(id) {
  const { data } = await api.delete(`/api/admin/reservations/${chemin(id)}`);
  return data;
}

export function messageErreurAdmin(error, fallback = "Impossible de contacter le serveur.") {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const premier = Object.values(data.errors)[0];
    if (premier) return String(premier);
  }
  if (error?.response?.status === 401) {
    return data?.error || "Session expirée. Veuillez vous reconnecter.";
  }
  if (error?.response?.status === 403) {
    return data?.error || "Accès refusé : cet espace est réservé aux administrateurs.";
  }
  return data?.error || data?.message || error?.message || fallback;
}
