import api from "./client.js";

const chemin = (valeur) => encodeURIComponent(String(valeur));

export async function fetchEspaceEmploye() {
  const { data } = await api.get("/api/employe/dashboard");
  return data;
}

export async function fetchReservationsEmploye() {
  const { data } = await api.get("/api/employe/reservations");
  return Array.isArray(data) ? data : [];
}

export async function fetchVehiculesEmploye() {
  const { data } = await api.get("/api/employe/vehicules");
  return Array.isArray(data) ? data : [];
}

export async function confirmerReservation(id) {
  const { data } = await api.post(`/api/employe/reservations/${chemin(id)}/confirmer`);
  return data;
}

export async function refuserReservation(id, motif) {
  const { data } = await api.post(`/api/employe/reservations/${chemin(id)}/refuser`, { motif });
  return data;
}

export async function enregistrerDepart(id, { km, carburant, controles, remarques }) {
  const { data } = await api.post(`/api/employe/reservations/${chemin(id)}/depart`, {
    km,
    carburant,
    controles,
    remarques,
  });
  return data;
}

export async function enregistrerRetour(id, { km, carburant, etat, frais, tech, note }) {
  const { data } = await api.post(`/api/employe/reservations/${chemin(id)}/retour`, {
    km,
    carburant,
    etat,
    frais,
    tech,
    note,
  });
  return data;
}

export async function fetchCalendrierEmploye({ debut, fin } = {}) {
  const params = {};
  if (debut) params.debut = debut;
  if (fin) params.fin = fin;
  const { data } = await api.get("/api/employe/calendrier", { params });
  return data;
}

export async function fetchClientsEmploye(params = {}) {
  const { data } = await api.get("/api/employe/clients", { params });
  return Array.isArray(data) ? data : [];
}

export async function creerClientEmploye(payload) {
  const { data } = await api.post("/api/employe/clients", payload);
  return data;
}

export async function modifierClientEmploye(id, payload) {
  const { data } = await api.patch(`/api/employe/clients/${chemin(id)}`, payload);
  return data;
}

export async function basculerClientEmploye(id) {
  const { data } = await api.post(`/api/employe/clients/${chemin(id)}/basculer`);
  return data;
}

export async function supprimerClientEmploye(id) {
  const { data } = await api.delete(`/api/employe/clients/${chemin(id)}`);
  return data;
}

export async function entretenirVehicule(id) {
  const { data } = await api.post(`/api/employe/vehicules/${chemin(id)}/entretenir`);
  return data;
}

export async function signalerBesoinVehicule(id, note) {
  const { data } = await api.post(`/api/employe/vehicules/${chemin(id)}/signaler`, { note });
  return data;
}

export function messageErreurEmploye(error, fallback = "Impossible de contacter le serveur.") {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const premier = Object.values(data.errors)[0];
    if (premier) return String(premier);
  }
  if (error?.response?.status === 401) {
    return data?.error || "Session expirée. Veuillez vous reconnecter.";
  }
  if (error?.response?.status === 403) {
    return data?.error || "Accès refusé : cet espace est réservé aux employés.";
  }
  return data?.error || data?.message || error?.message || fallback;
}
