import api from "./client.js";

// Toutes les routes de l'espace client portent l'id de la session active.
// Le backend vérifie que cet id correspond à celui du JWT (sinon 403).

export async function fetchEspaceClient(id) {
  const { data } = await api.get(`/api/client/${encodeURIComponent(id)}/dashboard`);
  return data;
}

export async function creerReservation(id, { vehicule_id, date_debut, date_fin_prevue, lieu, options }) {
  const payload = { vehicule_id, date_debut, date_fin_prevue };
  if (lieu) payload.lieu = lieu;
  if (Array.isArray(options) && options.length > 0) payload.options = options;
  const { data } = await api.post(`/api/client/${encodeURIComponent(id)}/reservations`, payload);
  return data;
}

export async function modifierReservation(id, reservationId, { date_debut, date_fin_prevue }) {
  const { data } = await api.patch(
    `/api/client/${encodeURIComponent(id)}/reservations/${encodeURIComponent(reservationId)}`,
    { date_debut, date_fin_prevue },
  );
  return data;
}

export async function annulerReservation(id, reservationId) {
  const { data } = await api.post(
    `/api/client/${encodeURIComponent(id)}/reservations/${encodeURIComponent(reservationId)}/annuler`,
  );
  return data;
}

export async function marquerNotificationsLues(id) {
  const { data } = await api.post(`/api/client/${encodeURIComponent(id)}/notifications/lire`);
  return data;
}

export function messageErreurClient(error, fallback = "Impossible de contacter le serveur.") {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const premier = Object.values(data.errors)[0];
    if (premier) return String(premier);
  }
  if (error?.response?.status === 403) {
    return data?.error || "Accès refusé : vous ne pouvez consulter que votre propre espace client.";
  }
  return data?.error || data?.message || error?.message || fallback;
}
