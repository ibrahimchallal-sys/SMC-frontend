// Données de démonstration de l'espace administrateur.
// À remplacer plus tard par des appels à l'API Symfony (/api/utilisateurs, /api/cautions…).

import { VEHICULES_DEMO as FLOTTE } from "./vehicules.js";

export const TAUX_PENALITE = 1.5;

const CAUTION_CATEGORIE = {
  Citadine: 3000,
  Compacte: 4000,
  Berline: 5000,
  SUV: 6000,
};

// Nombre de locations historiques par véhicule (sert au graphique « voitures les plus louées »).
const LOCATIONS_HISTORIQUE = [42, 35, 31, 27, 22, 18, 14, 9, 6];

export const VEHICULES_INIT = FLOTTE.map((v, i) => ({
  ...v,
  caution: CAUTION_CATEGORIE[v.categorie] ?? 3000,
  locations: LOCATIONS_HISTORIQUE[i] ?? 0,
}));

const vId = (i) => FLOTTE[i]?.id ?? FLOTTE[0].id;

export const MARQUES_INIT = [
  { id: "m-renault", nom: "Renault", pays: "France" },
  { id: "m-volkswagen", nom: "Volkswagen", pays: "Allemagne" },
  { id: "m-hyundai", nom: "Hyundai", pays: "Corée du Sud" },
  { id: "m-dacia", nom: "Dacia", pays: "Roumanie" },
  { id: "m-peugeot", nom: "Peugeot", pays: "France" },
];

export const CATEGORIES_INIT = [
  { id: "c-citadine", nom: "Citadine", description: "Petite, économique et facile à garer en ville.", caution: 3000 },
  { id: "c-compacte", nom: "Compacte", description: "Polyvalente, confortable sur route et en ville.", caution: 4000 },
  { id: "c-berline", nom: "Berline", description: "Grand coffre et confort pour les longs trajets.", caution: 5000 },
  { id: "c-suv", nom: "SUV", description: "Position surélevée, idéale pour la montagne et les pistes.", caution: 6000 },
];

export const UTILISATEURS_INIT = [
  {
    id: "u-admin",
    nom: "Ibrahim Challal",
    email: "ibrahim.challal@smccar.ma",
    tel: "06 61 00 11 22",
    role: "Administrateur",
    statut: "Actif",
    cree: "2026-01-05",
  },
  {
    id: "u-emp-1",
    nom: "Sofia Bennani",
    email: "sofia.bennani@smccar.ma",
    tel: "06 62 14 25 36",
    role: "Employé",
    statut: "Actif",
    cree: "2026-02-12",
  },
  {
    id: "u-emp-2",
    nom: "Yassine Alaoui",
    email: "yassine.alaoui@smccar.ma",
    tel: "06 63 47 58 69",
    role: "Employé",
    statut: "Actif",
    cree: "2026-03-08",
  },
  {
    id: "u-emp-3",
    nom: "Nadia El Fassi",
    email: "nadia.elfassi@smccar.ma",
    tel: "06 64 78 89 10",
    role: "Employé",
    statut: "Inactif",
    cree: "2026-04-21",
  },
  {
    id: "u-cli-1",
    nom: "Salma Benjelloun",
    email: "salma.benjelloun@email.ma",
    tel: "06 65 23 45 67",
    role: "Client",
    statut: "Actif",
    cree: "2026-05-17",
  },
  {
    id: "u-cli-2",
    nom: "Omar Tazi",
    email: "omar.tazi@email.ma",
    tel: "06 66 34 56 78",
    role: "Client",
    statut: "Actif",
    cree: "2026-06-02",
  },
];

export const CAUTIONS_INIT = [
  {
    id: "ca-1",
    dossier: "R-2041",
    client: "Salma Benjelloun",
    vehiculeId: vId(1),
    montant: 4000,
    statut: "Encaissée",
    date: "2026-12-15",
    note: "Carte bancaire · empreinte conservée",
  },
  {
    id: "ca-2",
    dossier: "R-2043",
    client: "Imane Chraibi",
    vehiculeId: vId(3),
    montant: 4000,
    statut: "Encaissée",
    date: "2026-12-16",
    note: "Espèces",
  },
  {
    id: "ca-3",
    dossier: "R-2036",
    client: "Karim Idrissi",
    vehiculeId: vId(0),
    montant: 3000,
    statut: "Restituée",
    date: "2026-12-10",
    note: "Véhicule rendu conforme",
  },
  {
    id: "ca-4",
    dossier: "R-2030",
    client: "Hajar Berrada",
    vehiculeId: vId(5),
    montant: 5000,
    statut: "Retenue",
    date: "2026-12-08",
    note: "Rayure sur l'aile avant droite",
  },
  {
    id: "ca-5",
    dossier: "R-2038",
    client: "Mehdi Fassi",
    vehiculeId: vId(3),
    montant: 4000,
    statut: "Encaissée",
    date: "2026-12-18",
    note: "Carte bancaire",
  },
  {
    id: "ca-6",
    dossier: "R-2029",
    client: "Reda Naciri",
    vehiculeId: vId(7),
    montant: 6000,
    statut: "Restituée",
    date: "2026-11-29",
    note: "Restitution intégrale",
  },
];

export const PENALITES_INIT = [
  {
    id: "pe-1",
    dossier: "R-2030",
    client: "Hajar Berrada",
    vehiculeId: vId(5),
    joursRetard: 2,
    taux: 1.5,
    montant: 2 * FLOTTE[5].prix_jour * 1.5,
    statut: "À payer",
    date: "2026-12-16",
    note: "Retour tardif de 2 jours",
  },
  {
    id: "pe-2",
    dossier: "R-2025",
    client: "Sara Kabbaj",
    vehiculeId: vId(0),
    joursRetard: 1,
    taux: 1.5,
    montant: 1 * FLOTTE[0].prix_jour * 1.5,
    statut: "Payée",
    date: "2026-11-24",
    note: "Réglée à la restitution",
  },
  {
    id: "pe-3",
    dossier: "R-2018",
    client: "Anas Lahlou",
    vehiculeId: vId(7),
    joursRetard: 3,
    taux: 1.5,
    montant: 3 * FLOTTE[7].prix_jour * 1.5,
    statut: "À payer",
    date: "2026-12-12",
    note: "Client injoignable",
  },
  {
    id: "pe-4",
    dossier: "R-2009",
    client: "Lina Sebti",
    vehiculeId: vId(2),
    joursRetard: 1,
    taux: 1.5,
    montant: 1 * FLOTTE[2].prix_jour * 1.5,
    statut: "Payée",
    date: "2026-10-30",
    note: "Payée par carte",
  },
];

// Douze derniers mois : locations et revenus (DH) pour les graphiques.
export const FINANCES_MENSUELLES = [
  { mois: "Jan", locations: 18, revenus: 54000, penalites: 1800 },
  { mois: "Fév", locations: 22, revenus: 68200, penalites: 2400 },
  { mois: "Mar", locations: 26, revenus: 81400, penalites: 1500 },
  { mois: "Avr", locations: 31, revenus: 96800, penalites: 3600 },
  { mois: "Mai", locations: 38, revenus: 118500, penalites: 2700 },
  { mois: "Juin", locations: 45, revenus: 142000, penalites: 4200 },
  { mois: "Juil", locations: 52, revenus: 168400, penalites: 5400 },
  { mois: "Août", locations: 58, revenus: 186200, penalites: 4800 },
  { mois: "Sep", locations: 41, revenus: 128600, penalites: 3900 },
  { mois: "Oct", locations: 33, revenus: 102400, penalites: 2100 },
  { mois: "Nov", locations: 27, revenus: 84600, penalites: 1800 },
  { mois: "Déc", locations: 36, revenus: 112800, penalites: 3300 },
];
