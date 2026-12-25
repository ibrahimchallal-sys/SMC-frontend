import api from "./client.js";
import { TOKEN_KEY, UTILISATEUR_KEY } from "./client.js";

const notifierChangement = () => {
  try {
    window.dispatchEvent(new Event("smc-auth"));
  } catch {
    /* stockage indisponible */
  }
};

const ecrireStockage = (cle, valeur) => {
  try {
    if (valeur === null) localStorage.removeItem(cle);
    else localStorage.setItem(cle, valeur);
  } catch {
    /* stockage indisponible */
  }
};

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getUtilisateur() {
  try {
    const brut = localStorage.getItem(UTILISATEUR_KEY);
    if (!brut) return null;
    const utilisateur = JSON.parse(brut);
    return utilisateur && typeof utilisateur === "object" ? utilisateur : null;
  } catch {
    return null;
  }
}

/**
 * POST /api/login { email, password } -> { token } puis GET /api/me.
 * Le jeton JWT et l'utilisateur sont conservés dans localStorage.
 */
export async function login(email, password) {
  const { data } = await api.post("/api/login", { email: email.trim().toLowerCase(), password });
  const token = data?.token;
  if (!token) throw new Error("Réponse d’authentification invalide.");

  ecrireStockage(TOKEN_KEY, token);
  try {
    const { data: moi } = await api.get("/api/me");
    const utilisateur = moi.utilisateur;
    ecrireStockage(UTILISATEUR_KEY, JSON.stringify(utilisateur));
    notifierChangement();
    return { token, utilisateur };
  } catch (e) {
    ecrireStockage(TOKEN_KEY, null);
    ecrireStockage(UTILISATEUR_KEY, null);
    throw e;
  }
}

/**
 * POST /api/register puis connexion automatique.
 */
export async function register({ nom, email, telephone, password }) {
  await api.post("/api/register", { nom, email, telephone: telephone || null, password });
  return login(email, password);
}

export async function fetchMe() {
  const { data } = await api.get("/api/me");
  ecrireStockage(UTILISATEUR_KEY, JSON.stringify(data.utilisateur));
  return data.utilisateur;
}

export function logout() {
  ecrireStockage(TOKEN_KEY, null);
  ecrireStockage(UTILISATEUR_KEY, null);
  notifierChangement();
}

export function espacePourRole(utilisateur) {
  switch (utilisateur?.role) {
    case "administrateur":
      return "/admin";
    case "employe":
      return "/EmpoleyDashboard";
    default:
      return utilisateur?.id ? `/client/${utilisateur.id}` : "/DashboardClient";
  }
}

// N'accepte qu'un chemin interne (ex. /reserver/...) pour éviter les redirections externes.
export function cheminRetour(redirect) {
  if (typeof redirect !== "string") return null;
  const cible = redirect.trim();
  return cible.startsWith("/") && !cible.startsWith("//") && !cible.startsWith("/\\") ? cible : null;
}

// Après connexion/inscription : retour vers la page demandée pour un client, sinon son espace.
export function destinationApresAuth(utilisateur, redirect) {
  const cible = cheminRetour(redirect);
  if (cible && utilisateur?.role === "client") return cible;
  return espacePourRole(utilisateur);
}

export function messageErreurAuth(error, fallback = "Impossible de contacter le serveur.") {
  const data = error?.response?.data;
  if (data?.errors && typeof data.errors === "object") {
    const premier = Object.values(data.errors)[0];
    if (premier) return String(premier);
  }
  if (error?.response?.status === 401) return "E-mail ou mot de passe incorrect.";
  return data?.error || data?.message || error?.message || fallback;
}
