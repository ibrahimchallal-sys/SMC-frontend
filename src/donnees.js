// Données de démonstration : à remplacer plus tard par des appels Axios (/api/reservations, /api/vehicules)
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const decale = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
export const AUJOURDHUI = decale(0);
export const fd = (s) => new Date(s + "T12:00").toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
export const dh = (n) => `${n.toLocaleString("fr-FR")} DH`;

// vidange = kilométrage de la prochaine vidange ; tech = besoins techniques à traiter
export const VEHICULES = [
  { id: 1, nom: "Dacia Logan", plaque: "12345-A-6", km: 9850, vidange: 10000, tech: [] },
  { id: 2, nom: "Peugeot 308", plaque: "23456-B-6", km: 20450, vidange: 20000, tech: [] },
  { id: 3, nom: "Peugeot 2008", plaque: "34567-C-6", km: 11200, vidange: 20000, tech: ["Contrôle technique à vérifier avant remise des clés"] },
  { id: 4, nom: "Renault Clio 5", plaque: "45678-D-6", km: 15200, vidange: 20000, tech: [] },
  { id: 5, nom: "Volkswagen Golf 8", plaque: "56789-E-6", km: 14900, vidange: 25000, tech: ["Plaquettes de frein à contrôler"] },
  { id: 6, nom: "Hyundai Accent", plaque: "67890-F-6", km: 25100, vidange: 30000, tech: [] },
  { id: 7, nom: "Renault Clio 6", plaque: "78901-G-6", km: 3000, vidange: 10000, tech: [] },
  { id: 8, nom: "Volkswagen T-Roc", plaque: "89012-H-6", km: 10400, vidange: 15000, tech: [] },
];

// statut : enattente | confirmee | encours | terminee | annulee  (mêmes noms que les classes s-… du CSS)
const r = (id, dossier, client, tel, vehicule, debut, fin, options, montant, statut, extra) =>
  ({ id, dossier, client, tel, vehicule, debut, fin, options, montant, statut, ...extra });
export const RESERVATIONS = [
  r(1, "R-2041", "Salma Benjelloun", "06 61 23 45 67", 2, decale(1), decale(5), ["GPS", "Siège bébé"], 2400, "enattente"),
  r(2, "R-2042", "Omar Tazi", "06 62 34 56 78", 5, decale(3), decale(8), ["Conducteur additionnel"], 3500, "enattente"),
  r(3, "R-2043", "Imane Chraibi", "06 63 45 67 89", 4, decale(0), decale(3), [], 960, "enattente"),
  r(4, "R-2036", "Karim Idrissi", "06 64 56 78 90", 1, decale(0), decale(4), ["GPS"], 1080, "confirmee"),
  r(5, "R-2037", "Nadia Alaoui", "06 65 67 89 01", 3, decale(0), decale(6), ["Assurance premium"], 3120, "confirmee"),
  r(6, "R-2038", "Mehdi Fassi", "06 66 78 90 12", 4, decale(5), decale(9), [], 1200, "confirmee"),
  r(7, "R-2039", "Lina Sebti", "06 67 89 01 23", 2, decale(8), decale(12), ["GPS"], 1920, "confirmee"),
  r(8, "R-2030", "Hajar Berrada", "06 68 90 12 34", 6, decale(-4), decale(0), [], 1200, "encours", { depart: { km: 24500 } }),
  r(9, "R-2031", "Anas Lahlou", "06 69 01 23 45", 7, decale(-3), decale(2), ["Siège bébé"], 1600, "encours", { depart: { km: 2300 } }),
  r(10, "R-2029", "Reda Naciri", "06 70 12 34 56", 8, decale(-6), decale(0), [], 2400, "encours", { depart: { km: 9500 } }),
  r(11, "R-2025", "Sara Kabbaj", "06 71 23 45 67", 1, decale(-9), decale(-6), [], 810, "terminee", { depart: { km: 9100 } }),
  r(12, "R-2040", "Youssef Mernissi", "06 72 34 56 78", 5, decale(2), decale(4), [], 1000, "annulee", { motif: "Permis non valide" }),
];

export const LIBELLES = { enattente: "En attente", confirmee: "Confirmée", encours: "En location", terminee: "Terminée", annulee: "Refusée" };

// Comptes clients créés depuis l'espace employé (rôle toujours « Client »).
export const CLIENTS_INIT = [
  { id: "cl-1", nom: "Salma Benjelloun", email: "salma.benjelloun@email.ma", tel: "06 61 23 45 67", statut: "Actif", cree: "2026-02-14" },
  { id: "cl-2", nom: "Omar Tazi", email: "omar.tazi@email.ma", tel: "06 62 34 56 78", statut: "Actif", cree: "2026-03-22" },
  { id: "cl-3", nom: "Imane Chraibi", email: "imane.chraibi@email.ma", tel: "06 63 45 67 89", statut: "Actif", cree: "2026-05-09" },
  { id: "cl-4", nom: "Karim Idrissi", email: "karim.idrissi@email.ma", tel: "06 64 56 78 90", statut: "Actif", cree: "2026-06-18" },
  { id: "cl-5", nom: "Nadia Alaoui", email: "nadia.alaoui@email.ma", tel: "06 65 67 89 01", statut: "Inactif", cree: "2026-08-30" },
  { id: "cl-6", nom: "Mehdi Fassi", email: "mehdi.fassi@email.ma", tel: "06 66 78 90 12", statut: "Actif", cree: "2026-10-11" },
];

// Alertes techniques d'un véhicule : vidange (requise ou proche) + besoins techniques
export const alertesDe = (v) => {
  const a = [], reste = v.vidange - v.km;
  if (reste <= 0) a.push({ type: "vidange", texte: `Vidange requise : dépassement de ${-reste} km` });
  else if (reste < 500) a.push({ type: "vidange", texte: `Vidange à prévoir : dans ${reste} km` });
  v.tech.forEach((t) => a.push({ type: "tech", texte: t }));
  return a;
};
// Une réservation est en conflit si le même véhicule est déjà pris aux mêmes dates
export const enConflit = (resas, x) =>
  resas.some((o) => o.id !== x.id && o.vehicule === x.vehicule && ["confirmee", "encours"].includes(o.statut) && o.debut <= x.fin && o.fin >= x.debut);
// Événements d'un jour : sorties (rouge) et retours (charbon)
export const evenementsDuJour = (resas, k) => {
  const e = [];
  resas.forEach((x) => {
    if (!["confirmee", "encours", "terminee"].includes(x.statut)) return;
    if (x.debut === k) e.push({ type: "sortie", x });
    if (x.fin === k) e.push({ type: "retour", x });
  });
  return e;
};