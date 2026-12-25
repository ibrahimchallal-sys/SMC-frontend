import axios from "axios";

export const baseURL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

export const TOKEN_KEY = "smc_token";
export const UTILISATEUR_KEY = "smc_utilisateur";

const api = axios.create({
  baseURL,
  headers: { Accept: "application/json" },
});

// Routes publiques : inutile (et risqué avec un vieux jeton expiré) d'envoyer le Bearer.
const CHEMINS_PUBLICS = ["/api/login", "/api/register", "/api/vehicules"];
const estCheminPublic = (url = "") =>
  CHEMINS_PUBLICS.some((chemin) => url === chemin || url.startsWith(`${chemin}/`) || url.startsWith(`${chemin}?`));

api.interceptors.request.use((config) => {
  if (!estCheminPublic(config.url)) {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch {
      /* stockage indisponible */
    }
  }
  return config;
});

api.interceptors.response.use(
  (reponse) => reponse,
  (error) => {
    // Jeton expiré / invalide sur une requête authentifiée : on nettoie la session locale.
    if (error?.response?.status === 401 && error.config?.headers?.Authorization) {
      const url = error.config.url || "";
      if (!url.startsWith("/api/login")) {
        try {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(UTILISATEUR_KEY);
          window.dispatchEvent(new Event("smc-auth"));
        } catch {
          /* stockage indisponible */
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
