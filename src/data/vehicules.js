// Fonctions d'affichage partagées par les pages véhicules (les données viennent de
// l'API Symfony : GET /api/vehicules et GET /api/vehicules/{id}).
// Le jeu ci-dessous n'est plus utilisé par les pages publiques : il ne sert qu'aux
// tableaux de bord de démonstration (src/data/admin.js) en attendant leur branchement.

const MARQUES = {
  renault: "5f1c1a10-0000-4000-8000-000000000001",
  volkswagen: "5f1c1a10-0000-4000-8000-000000000002",
  hyundai: "5f1c1a10-0000-4000-8000-000000000003",
  dacia: "5f1c1a10-0000-4000-8000-000000000004",
  peugeot: "5f1c1a10-0000-4000-8000-000000000005",
};

const CATEGORIES = {
  citadine: "6a2d2b20-0000-4000-8000-000000000001",
  compacte: "6a2d2b20-0000-4000-8000-000000000002",
  berline: "6a2d2b20-0000-4000-8000-000000000003",
  suv: "6a2d2b20-0000-4000-8000-000000000004",
};

const CARBURANTS = {
  diesel: "7b3e3c30-0000-4000-8000-000000000001",
  essence: "7b3e3c30-0000-4000-8000-000000000002",
};

const BOITES = {
  manuelle: "8c4f4d40-0000-4000-8000-000000000001",
  automatique: "8c4f4d40-0000-4000-8000-000000000002",
};

const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

export const VEHICULES_DEMO = [
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000001",
    matricule: "34123-A-6",
    modele: "Renault Clio 5",
    prix_jour: 300,
    etat: "Disponible",
    image_url: photo("photo-1541899481282-d53bffe3c35d"),
    description:
      "Citadine agile et économique, idéale pour la ville comme pour les longs trajets. Faible consommation, climatisation et Bluetooth de série.",
    marque_id: MARQUES.renault,
    marque: "Renault",
    categorie_id: CATEGORIES.citadine,
    categorie: "Citadine",
    created_at: "2025-11-04T09:15:00+00:00",
    kilometrage: 45200,
    type_carburant: "Diesel",
    type_carburant_id: CARBURANTS.diesel,
    boite_vitesse: "Manuelle",
    boite_vitesse_id: BOITES.manuelle,
    type_voiture: "Hayon 5 portes",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000002",
    matricule: "78201-B-1",
    modele: "Renault Clio 6",
    prix_jour: 400,
    etat: "Disponible",
    image_url: photo("photo-1552519507-da3b142c6e3d"),
    description:
      "La dernière génération de la Clio : habitacle moderne, écran tactile et boîte automatique douce. Parfaite pour les déplacements urbains.",
    marque_id: MARQUES.renault,
    marque: "Renault",
    categorie_id: CATEGORIES.citadine,
    categorie: "Citadine",
    created_at: "2026-01-18T14:40:00+00:00",
    kilometrage: 12800,
    type_carburant: "Essence",
    type_carburant_id: CARBURANTS.essence,
    boite_vitesse: "Automatique",
    boite_vitesse_id: BOITES.automatique,
    type_voiture: "Hayon 5 portes",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000003",
    matricule: "45678-C-2",
    modele: "Volkswagen Golf 8",
    prix_jour: 600,
    etat: "Disponible",
    image_url: photo("photo-1580273916550-e323be2ae537"),
    description:
      "La référence des compactes. Confort de route, finitions soignées et boîte DSG pour une conduite souple et sûr sur autoroute.",
    marque_id: MARQUES.volkswagen,
    marque: "Volkswagen",
    categorie_id: CATEGORIES.compacte,
    categorie: "Compacte",
    created_at: "2025-09-22T08:00:00+00:00",
    kilometrage: 28400,
    type_carburant: "Diesel",
    type_carburant_id: CARBURANTS.diesel,
    boite_vitesse: "Automatique",
    boite_vitesse_id: BOITES.automatique,
    type_voiture: "Berline compacte",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000004",
    matricule: "23456-D-3",
    modele: "Hyundai i30",
    prix_jour: 450,
    etat: "Disponible",
    image_url: photo("photo-1550355291-bbee04a92027"),
    description:
      "Compacte polyvalente au rapport qualité-prix excellent. Espace généreux à l'arrière et coffre pratique pour les bagages.",
    marque_id: MARQUES.hyundai,
    marque: "Hyundai",
    categorie_id: CATEGORIES.compacte,
    categorie: "Compacte",
    created_at: "2025-12-10T11:30:00+00:00",
    kilometrage: 39600,
    type_carburant: "Essence",
    type_carburant_id: CARBURANTS.essence,
    boite_vitesse: "Manuelle",
    boite_vitesse_id: BOITES.manuelle,
    type_voiture: "Berline compacte",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000005",
    matricule: "90123-E-4",
    modele: "Dacia Logan",
    prix_jour: 250,
    etat: "Maintenance",
    image_url: photo("photo-1549317661-bd32c8ce0db2"),
    description:
      "Berline familiale sobre et fiable, avec un grand coffre. Le choix le plus économique pour les longs séjours.",
    marque_id: MARQUES.dacia,
    marque: "Dacia",
    categorie_id: CATEGORIES.berline,
    categorie: "Berline",
    created_at: "2025-06-15T10:00:00+00:00",
    kilometrage: 87300,
    type_carburant: "Diesel",
    type_carburant_id: CARBURANTS.diesel,
    boite_vitesse: "Manuelle",
    boite_vitesse_id: BOITES.manuelle,
    type_voiture: "Berline 4 portes",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000006",
    matricule: "67890-F-5",
    modele: "Dacia Sandero",
    prix_jour: 270,
    etat: "Disponible",
    image_url: photo("photo-1533473359331-0135ef1b58bf"),
    description:
      "Citadine spacieuse et robuste, parfaite pour découvrir le Maroc sans se ruiner. Entretien simple et consommation réduite.",
    marque_id: MARQUES.dacia,
    marque: "Dacia",
    categorie_id: CATEGORIES.citadine,
    categorie: "Citadine",
    created_at: "2025-10-02T16:20:00+00:00",
    kilometrage: 52100,
    type_carburant: "Essence",
    type_carburant_id: CARBURANTS.essence,
    boite_vitesse: "Manuelle",
    boite_vitesse_id: BOITES.manuelle,
    type_voiture: "Hayon 5 portes",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000007",
    matricule: "11223-G-6",
    modele: "Hyundai Accent",
    prix_jour: 320,
    etat: "Disponible",
    image_url: photo("photo-1494976388531-d1058494cdd8"),
    description:
      "Berline confortable avec boîte automatique, très appréciée pour les trajets interurbains. Climatisation efficace et grand coffre.",
    marque_id: MARQUES.hyundai,
    marque: "Hyundai",
    categorie_id: CATEGORIES.berline,
    categorie: "Berline",
    created_at: "2026-02-01T09:05:00+00:00",
    kilometrage: 31200,
    type_carburant: "Diesel",
    type_carburant_id: CARBURANTS.diesel,
    boite_vitesse: "Automatique",
    boite_vitesse_id: BOITES.automatique,
    type_voiture: "Berline 4 portes",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000008",
    matricule: "55667-H-7",
    modele: "Dacia Duster",
    prix_jour: 500,
    etat: "Loué",
    image_url: photo("photo-1568605117036-5fe5e7bab0b7"),
    description:
      "SUV robuste pour les routes de montagne et les pistes. Position de conduite surélevée, grand volume de chargement et moteur diesel endurant.",
    marque_id: MARQUES.dacia,
    marque: "Dacia",
    categorie_id: CATEGORIES.suv,
    categorie: "SUV",
    created_at: "2025-08-19T12:45:00+00:00",
    kilometrage: 26400,
    type_carburant: "Diesel",
    type_carburant_id: CARBURANTS.diesel,
    boite_vitesse: "Manuelle",
    boite_vitesse_id: BOITES.manuelle,
    type_voiture: "SUV 5 places",
  },
  {
    id: "a1b2c3d4-1111-4aaa-8bbb-000000000009",
    matricule: "88990-I-8",
    modele: "Peugeot 208",
    prix_jour: 350,
    etat: "Disponible",
    image_url: photo("photo-1503376780353-7e6692767b70"),
    description:
      "Citadine au design affirmé avec i-Cockpit, écran tactile et boîte automatique. Très agréable en ville et facile à garer.",
    marque_id: MARQUES.peugeot,
    marque: "Peugeot",
    categorie_id: CATEGORIES.citadine,
    categorie: "Citadine",
    created_at: "2026-03-08T15:10:00+00:00",
    kilometrage: 9800,
    type_carburant: "Essence",
    type_carburant_id: CARBURANTS.essence,
    boite_vitesse: "Automatique",
    boite_vitesse_id: BOITES.automatique,
    type_voiture: "Hayon 5 portes",
  },
];

export const formatPrix = (montant, devise = "MAD") =>
  new Intl.NumberFormat("fr-MA", {
    style: "currency",
    currency: devise,
    maximumFractionDigits: 0,
  }).format(Number(montant) || 0);

export const formatDate = (iso) =>
  iso ? new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(iso)) : "—";

export const formatKm = (km) =>
  km === null || km === undefined ? "—" : new Intl.NumberFormat("fr-FR").format(km) + " km";

export const etatSlug = (etat = "") =>
  String(etat)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z]+/g, "-");

const capitaliser = (texte) => (texte ? texte.charAt(0).toUpperCase() + texte.slice(1) : "");

const LIBELLES_ETAT = {
  disponible: "Disponible",
  loue: "Loué",
  maintenance: "Maintenance",
};

const LIBELLES_CARBURANT = {
  diesel: "Diesel",
  essence: "Essence",
  hybride: "Hybride",
};

const LIBELLES_BOITE = {
  manuel: "Manuelle",
  auto: "Automatique",
};

// Les libellés sont déduits du code stocké dans `vehicules` (les ids de référence
// de la base ne sont pas toujours cohérents avec le texte).
export const etatLabel = (etat) => {
  const code = String(etat ?? "").toLowerCase();
  return LIBELLES_ETAT[code] ?? capitaliser(String(etat ?? ""));
};

export const estDisponible = (vehicule) => etatSlug(vehicule?.etat) === "disponible";

export const carburantCodeLabel = (code) =>
  LIBELLES_CARBURANT[String(code ?? "").toLowerCase()] ?? capitaliser(String(code ?? ""));

export const carburantLabel = (vehicule) =>
  carburantCodeLabel(vehicule?.type_carburant) || vehicule?.type_carburant_libelle || "—";

export const boiteCodeLabel = (code) =>
  LIBELLES_BOITE[String(code ?? "").toLowerCase()] ?? capitaliser(String(code ?? ""));

export const boiteLabel = (vehicule) =>
  boiteCodeLabel(vehicule?.boite_vitesse) || vehicule?.boite_vitesse_libelle || "—";

export const typeVoitureLabel = (vehicule) => capitaliser(vehicule?.type_voiture) || "—";
