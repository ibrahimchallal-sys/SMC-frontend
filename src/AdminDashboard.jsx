import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import CarImage from "./components/CarImage.jsx";
import { Icon } from "./components/Icon.jsx";
import "./EmployeDashboard.css";
import "./AdminDashboard.css";
import { espacePourRole, fetchMe, getToken, getUtilisateur, logout } from "./api/auth.js";
import {
  basculerUtilisateurAdmin,
  changerStatutCautionAdmin,
  changerStatutPenaliteAdmin,
  changerStatutReservationAdmin,
  creerCautionAdmin,
  creerCategorieAdmin,
  creerMarqueAdmin,
  creerPenaliteAdmin,
  creerReservationAdmin,
  creerUtilisateurAdmin,
  creerVehiculeAdmin,
  fetchEspaceAdmin,
  messageErreurAdmin,
  modifierCautionAdmin,
  modifierCategorieAdmin,
  modifierMarqueAdmin,
  modifierPenaliteAdmin,
  modifierTauxPenaliteAdmin,
  modifierUtilisateurAdmin,
  modifierVehiculeAdmin,
  supprimerCautionAdmin,
  supprimerCategorieAdmin,
  supprimerMarqueAdmin,
  supprimerPenaliteAdmin,
  supprimerReservationAdmin,
  supprimerUtilisateurAdmin,
  supprimerVehiculeAdmin,
} from "./api/espaceAdmin.js";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
);
ChartJS.defaults.font.family = "Barlow, system-ui, sans-serif";
ChartJS.defaults.color = "#3e3636";

/* ============================================================
   Constantes
   ============================================================ */
const TITRES = {
  apercu: "Vue d’ensemble",
  reservations: "Réservations",
  vehicules: "Véhicules",
  categories: "Catégories & marques",
  utilisateurs: "Comptes & employés",
  cautions: "Cautions",
  penalites: "Pénalités",
  finance: "Financement",
};

const ICONES_NAV = {
  apercu: "gauge",
  reservations: "calendar",
  vehicules: "car",
  categories: "layers",
  utilisateurs: "user",
  cautions: "lock",
  penalites: "tag",
  finance: "route",
};

const COULEURS = ["#d72323", "#3e3636", "#000000", "rgba(215, 35, 35, 0.55)", "rgba(62, 54, 54, 0.55)"];
const GRILLE = "rgba(62, 54, 54, 0.12)";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LIBELLES = { enattente: "En attente", confirmee: "Confirmée", encours: "En location", terminee: "Terminée", annulee: "Annulée" };
const CODE_ETAT = { Disponible: "disponible", Loué: "loue", Maintenance: "maintenance" };
const CODE_CARBURANT = { Diesel: "diesel", Essence: "essence", Hybride: "hybride", Électrique: "electrique" };
const CODE_BOITE = { Manuelle: "manuel", Automatique: "auto" };

const dh = (n) => `${Math.round(Number(n) || 0).toLocaleString("en-US")} DH`;
const dateFr = (s) =>
  s ? new Date(`${s}T12:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "—";
const aujourdhui = () => new Date().toISOString().slice(0, 10);
const dans = (jours) => {
  const d = new Date();
  d.setDate(d.getDate() + jours);
  return d.toISOString().slice(0, 10);
};
const initiales = (nom) =>
  String(nom || "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase() || "?";

const TOOLTIP = {
  backgroundColor: "#000000",
  titleFont: { family: "Barlow", size: 13, weight: "600" },
  bodyFont: { family: "Barlow", size: 12 },
  padding: 12,
  cornerRadius: 8,
  boxWidth: 8,
  boxHeight: 8,
};

const LEGENDE = {
  labels: {
    usePointStyle: true,
    pointStyle: "circle",
    boxWidth: 8,
    boxHeight: 8,
    padding: 16,
    font: { family: "Barlow", size: 12, weight: "600" },
  },
};

const LINE_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: "index", intersect: false },
  layout: { padding: { top: 4, right: 8 } },
  plugins: { legend: LEGENDE, tooltip: TOOLTIP },
  scales: {
    x: {
      grid: { display: false },
      border: { display: false },
      ticks: { font: { family: "Barlow", size: 11, weight: "600" } },
    },
    y: {
      beginAtZero: true,
      grid: { color: GRILLE },
      border: { display: false },
      ticks: {
        font: { family: "Barlow", size: 11 },
        callback: (v) => `${Math.round(v / 1000)}k`,
      },
    },
  },
};

const DOUGHNUT_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: "64%",
  plugins: {
    legend: {
      position: "bottom",
      labels: {
        usePointStyle: true,
        pointStyle: "circle",
        padding: 14,
        font: { family: "Barlow", size: 12, weight: "600" },
      },
    },
    tooltip: {
      ...TOOLTIP,
      callbacks: { label: (ctx) => ` ${ctx.label} : ${ctx.raw} locations` },
    },
  },
};

const MONTHLY_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: "index", intersect: false },
  layout: { padding: { left: 4, right: 8, top: 4 } },
  plugins: {
    legend: LEGENDE,
    tooltip: {
      ...TOOLTIP,
      callbacks: {
        label: (ctx) =>
          ctx.dataset.yAxisID === "y1"
            ? ` ${ctx.dataset.label} : ${dh(ctx.raw)}`
            : ` ${ctx.dataset.label} : ${ctx.raw}`,
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      border: { display: false },
      ticks: { font: { family: "Barlow", size: 11, weight: "600" } },
    },
    y: {
      beginAtZero: true,
      grid: { color: GRILLE },
      border: { display: false },
      title: { display: true, text: "Locations", font: { family: "Barlow", size: 11, weight: "600" } },
      ticks: { precision: 0, font: { family: "Barlow", size: 11 } },
    },
    y1: {
      beginAtZero: true,
      grid: { drawOnChartArea: false },
      border: { display: false },
      title: { display: true, text: "Revenus (DH)", font: { family: "Barlow", size: 11, weight: "600" } },
      ticks: {
        font: { family: "Barlow", size: 11 },
        callback: (v) => `${Math.round(v / 1000)}k`,
      },
    },
  },
};

/* ============================================================
   Petits composants
   ============================================================ */
function Modale({ titre, fermer, large = false, children }) {
  return (
    <div className="d-voile" onClick={fermer}>
      <div
        className={`d-modal${large ? " a-modal-large" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="d-fermer" onClick={fermer} aria-label="Fermer">
          ×
        </button>
        <h2>{titre}</h2>
        {children}
      </div>
    </div>
  );
}

function ConfirmationModale({ action, fermer }) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");

  const confirmer = async () => {
    if (enCours) return;
    setEnCours(true);
    setErreur("");
    try {
      await action();
      fermer();
    } catch (err) {
      setErreur(messageErreurAdmin(err, "L’action a échoué."));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <>
      {erreur && (
        <p className="a-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="d-modal-actions">
        <button className="btn fonce" onClick={fermer} disabled={enCours}>
          Annuler
        </button>
        <button className="btn" onClick={confirmer} disabled={enCours}>
          {enCours ? "Suppression…" : "Confirmer la suppression"}
        </button>
      </div>
    </>
  );
}

function Kpi({ label, value, small, ton, vedette = false }) {
  return (
    <div className={`d-carte d-kpi${vedette ? " a-kpi-vedette" : ""}`}>
      <span>{label}</span>
      <strong className={ton ? `a-t-${ton}` : undefined}>{value}</strong>
      {small && <small>{small}</small>}
    </div>
  );
}

function Pill({ ton = "neutre", children }) {
  return <span className={`a-pill a-pill--${ton}`}>{children}</span>;
}

const tonVehicule = (etat) => (etat === "Disponible" ? "ok" : etat === "Loué" ? "rouge" : "warn");
const tonCaution = (statut) => (statut === "Restituée" ? "ok" : statut === "Retenue" ? "rouge" : "warn");
const tonPenalite = (statut) => (statut === "Payée" ? "ok" : "warn");
const tonRole = (role) => (role === "Administrateur" ? "dark" : role === "Employé" ? "rouge" : "neutre");

/* ============================================================
   Formulaires (modales)
   ============================================================ */
function FormVehicule({ initial, marques, categories, vehicules, enregistrer }) {
  const [f, setF] = useState(() => ({
    modele: initial?.modele ?? "",
    matricule: initial?.matricule ?? "",
    marque: initial?.marque ?? marques[0]?.nom ?? "",
    categorie: initial?.categorie ?? categories[0]?.nom ?? "",
    prix_jour: initial?.prix_jour ?? 300,
    caution: initial?.caution ?? categories[0]?.caution ?? 3000,
    etat: initial?.etat ?? "Disponible",
    kilometrage: initial?.kilometrage ?? 0,
    type_carburant: initial?.type_carburant ?? "Diesel",
    boite_vitesse: initial?.boite_vitesse ?? "Manuelle",
    type_voiture: initial?.type_voiture ?? "Hayon 5 portes",
    image_url: initial?.image_url ?? "",
    description: initial?.description ?? "",
  }));
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  const maj = (e) => {
    const { name, value } = e.target;
    setF((x) => {
      const suivant = { ...x, [name]: value };
      if (name === "categorie") {
        const cat = categories.find((c) => c.nom === value);
        if (cat) suivant.caution = cat.caution;
      }
      return suivant;
    });
    setErreur("");
  };

  const soumettre = async (e) => {
    e.preventDefault();
    if (!f.modele.trim() || !f.matricule.trim()) return setErreur("Le modèle et la matricule sont obligatoires.");
    if (Number(f.prix_jour) <= 0) return setErreur("Le prix journalier doit être supérieur à 0.");
    if (
      vehicules.some(
        (v) => v.matricule.toLowerCase() === f.matricule.trim().toLowerCase() && v.id !== initial?.id
      )
    ) {
      return setErreur("Cette matricule est déjà utilisée par un autre véhicule.");
    }
    setEnCours(true);
    setErreur("");
    try {
      await enregistrer({
        ...f,
        modele: f.modele.trim(),
        matricule: f.matricule.trim().toUpperCase(),
        prix_jour: Number(f.prix_jour),
        caution: Number(f.caution),
        kilometrage: Number(f.kilometrage),
      });
    } catch (err) {
      setErreur(messageErreurAdmin(err, "Impossible d’enregistrer le véhicule."));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <div className="a-form-grille">
        <label>
          Modèle
          <input name="modele" value={f.modele} onChange={maj} placeholder="Renault Clio 5" required />
        </label>
        <label>
          Matricule
          <input name="matricule" value={f.matricule} onChange={maj} placeholder="12345-A-6" required />
        </label>
        <label>
          Marque
          <select name="marque" value={f.marque} onChange={maj}>
            {marques.map((m) => (
              <option key={m.id}>{m.nom}</option>
            ))}
          </select>
        </label>
        <label>
          Catégorie
          <select name="categorie" value={f.categorie} onChange={maj}>
            {categories.map((c) => (
              <option key={c.id}>{c.nom}</option>
            ))}
          </select>
        </label>
        <label>
          Prix / jour (DH)
          <input type="number" name="prix_jour" min="0" value={f.prix_jour} onChange={maj} required />
        </label>
        <label>
          Caution (DH)
          <input type="number" name="caution" min="0" value={f.caution} onChange={maj} required />
        </label>
        <label>
          État
          <select name="etat" value={f.etat} onChange={maj}>
            <option>Disponible</option>
            <option>Loué</option>
            <option>Maintenance</option>
          </select>
        </label>
        <label>
          Kilométrage
          <input type="number" name="kilometrage" min="0" value={f.kilometrage} onChange={maj} />
        </label>
        <label>
          Carburant
          <select name="type_carburant" value={f.type_carburant} onChange={maj}>
            <option>Diesel</option>
            <option>Essence</option>
            <option>Hybride</option>
            <option>Électrique</option>
          </select>
        </label>
        <label>
          Boîte de vitesse
          <select name="boite_vitesse" value={f.boite_vitesse} onChange={maj}>
            <option>Manuelle</option>
            <option>Automatique</option>
          </select>
        </label>
        <label className="a-plein">
          Type de voiture
          <input name="type_voiture" value={f.type_voiture} onChange={maj} placeholder="Berline compacte" />
        </label>
        <label className="a-plein">
          Photo (URL)
          <input name="image_url" value={f.image_url} onChange={maj} placeholder="https://images.unsplash.com/…" />
        </label>
        <label className="a-plein">
          Description
          <textarea name="description" rows="3" value={f.description} onChange={maj} />
        </label>
      </div>
      {erreur && (
        <p className="a-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="d-modal-actions">
        <button type="submit" className="btn" disabled={enCours}>
          {enCours ? "Enregistrement…" : initial ? "Enregistrer les modifications" : "Ajouter le véhicule"}
        </button>
      </div>
    </form>
  );
}

function FormUtilisateur({ initial, utilisateurs, enregistrer, roles = ["Employé", "Administrateur"] }) {
  const [f, setF] = useState(() => ({
    nom: initial?.nom ?? "",
    email: initial?.email ?? "",
    tel: initial?.tel ?? "",
    role: initial?.role ?? roles[0] ?? "Employé",
    statut: initial?.statut ?? "Actif",
    mdp: "",
  }));
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);
  const optionsRole = initial && !roles.includes(initial.role) ? [initial.role, ...roles] : roles;

  const maj = (e) => {
    const { name, value } = e.target;
    setF((x) => ({ ...x, [name]: value }));
    setErreur("");
  };

  const soumettre = async (e) => {
    e.preventDefault();
    if (!f.nom.trim()) return setErreur("Le nom complet est obligatoire.");
    if (!EMAIL_RE.test(f.email.trim())) return setErreur("Saisissez une adresse e-mail valide.");
    if (
      utilisateurs.some(
        (u) => u.email.toLowerCase() === f.email.trim().toLowerCase() && u.id !== initial?.id
      )
    ) {
      return setErreur("Un compte utilise déjà cette adresse e-mail.");
    }
    if (!initial && f.mdp.length < 8) return setErreur("Le mot de passe doit contenir au moins 8 caractères.");
    if (initial && f.mdp && f.mdp.length < 8) return setErreur("Le nouveau mot de passe doit contenir au moins 8 caractères.");
    setEnCours(true);
    setErreur("");
    try {
      await enregistrer({ ...f, nom: f.nom.trim(), email: f.email.trim().toLowerCase() });
    } catch (err) {
      setErreur(messageErreurAdmin(err, "Impossible d’enregistrer le compte."));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <div className="a-form-grille">
        <label className="a-plein">
          Nom complet
          <input name="nom" value={f.nom} onChange={maj} placeholder="Sofia Bennani" required />
        </label>
        <label>
          Adresse e-mail
          <input type="email" name="email" value={f.email} onChange={maj} placeholder="prenom.nom@smccar.ma" required />
        </label>
        <label>
          Téléphone
          <input name="tel" value={f.tel} onChange={maj} placeholder="06 61 23 45 67" />
        </label>
        <label>
          Rôle
          <select name="role" value={f.role} onChange={maj} disabled={optionsRole.length === 1}>
            {optionsRole.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          Statut
          <select name="statut" value={f.statut} onChange={maj}>
            <option>Actif</option>
            <option>Inactif</option>
          </select>
        </label>
        <label className="a-plein">
          {initial ? "Nouveau mot de passe (facultatif)" : "Mot de passe"}
          <input
            type="password"
            name="mdp"
            value={f.mdp}
            onChange={maj}
            placeholder="8 caractères minimum"
            autoComplete="new-password"
            required={!initial}
          />
        </label>
      </div>
      <p className="a-aide">
        <Icon name="shield" width="15" height="15" /> Les comptes employés et administrateurs sont créés ici. Les comptes
        clients sont créés depuis l’espace employé ; un compte employé accède uniquement à la gestion des réservations.
      </p>
      {erreur && (
        <p className="a-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="d-modal-actions">
        <button type="submit" className="btn" disabled={enCours}>
          {enCours ? "Enregistrement…" : initial ? "Enregistrer les modifications" : "Créer le compte employé"}
        </button>
      </div>
    </form>
  );
}

function FormTaxonomie({ type, initial, existants, enregistrer }) {
  const [f, setF] = useState(() => ({
    nom: initial?.nom ?? "",
    description: initial?.description ?? "",
    caution: initial?.caution ?? 3000,
    pays: initial?.pays ?? "France",
  }));
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  const maj = (e) => {
    const { name, value } = e.target;
    setF((x) => ({ ...x, [name]: value }));
    setErreur("");
  };

  const soumettre = async (e) => {
    e.preventDefault();
    if (!f.nom.trim()) return setErreur("Le nom est obligatoire.");
    if (existants.some((x) => x.nom.toLowerCase() === f.nom.trim().toLowerCase() && x.id !== initial?.id)) {
      return setErreur("Ce nom existe déjà.");
    }
    setEnCours(true);
    setErreur("");
    try {
      await enregistrer(
        type === "categorie"
          ? { ...f, nom: f.nom.trim(), caution: Number(f.caution) }
          : { ...f, nom: f.nom.trim() }
      );
    } catch (err) {
      setErreur(messageErreurAdmin(err, "Impossible d’enregistrer cet élément."));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <label>
        Nom
        <input
          name="nom"
          value={f.nom}
          onChange={maj}
          placeholder={type === "categorie" ? "Ex. : Utilitaire" : "Ex. : Toyota"}
          required
        />
      </label>
      {type === "categorie" ? (
        <>
          <label>
            Description
            <textarea name="description" rows="3" value={f.description} onChange={maj} />
          </label>
          <label>
            Caution par défaut (DH)
            <input type="number" name="caution" min="0" value={f.caution} onChange={maj} />
          </label>
        </>
      ) : (
        <label>
          Pays d’origine
          <input name="pays" value={f.pays} onChange={maj} />
        </label>
      )}
      {erreur && (
        <p className="a-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="d-modal-actions">
        <button type="submit" className="btn" disabled={enCours}>
          {enCours ? "Enregistrement…" : initial ? "Enregistrer" : `Ajouter ${type === "categorie" ? "la catégorie" : "la marque"}`}
        </button>
      </div>
    </form>
  );
}

function FormCaution({ initial, vehicules, reservations = [], enregistrer }) {
  const [f, setF] = useState(() => ({
    dossier: initial?.dossier ?? "",
    client: initial?.client ?? "",
    vehiculeId: initial?.vehiculeId ?? vehicules[0]?.id ?? "",
    montant: initial?.montant ?? vehicules[0]?.caution ?? 3000,
    statut: initial?.statut ?? "Encaissée",
    date: initial?.date ?? aujourdhui(),
    note: initial?.note ?? "",
  }));
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);
  const edition = Boolean(initial);

  const maj = (e) => {
    const { name, value } = e.target;
    setF((x) => {
      const suivant = { ...x, [name]: value };
      if (name === "vehiculeId") {
        const v = vehicules.find((z) => z.id === value);
        if (v) suivant.montant = v.caution ?? suivant.montant;
      }
      if (name === "dossier") {
        const r = reservations.find((z) => z.dossier.toLowerCase() === value.trim().toLowerCase());
        if (r) {
          suivant.client = r.client ?? "";
          if (r.vehiculeId) {
            suivant.vehiculeId = r.vehiculeId;
            const v = vehicules.find((z) => z.id === r.vehiculeId);
            if (v && (v.caution ?? 0) > 0) suivant.montant = v.caution;
          }
        }
      }
      return suivant;
    });
    setErreur("");
  };

  const soumettre = async (e) => {
    e.preventDefault();
    if (!f.dossier.trim() || !f.client.trim()) return setErreur("Le dossier et le client sont obligatoires.");
    if (Number(f.montant) <= 0) return setErreur("Le montant de la caution doit être supérieur à 0.");
    setEnCours(true);
    setErreur("");
    try {
      await enregistrer({ ...f, dossier: f.dossier.trim(), client: f.client.trim(), montant: Number(f.montant) });
    } catch (err) {
      setErreur(messageErreurAdmin(err, "Impossible d’enregistrer la caution."));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <div className="a-form-grille">
        <label>
          Dossier
          <input
            name="dossier"
            value={f.dossier}
            onChange={maj}
            placeholder="R-2050"
            list={edition ? undefined : "a-dossiers-cautions"}
            disabled={edition}
            required
          />
        </label>
        <label>
          Client
          <input name="client" value={f.client} onChange={maj} placeholder="Nom du client" disabled={edition} required />
        </label>
        <label className="a-plein">
          Véhicule
          <select name="vehiculeId" value={f.vehiculeId} onChange={maj} disabled={edition}>
            {vehicules.map((v) => (
              <option key={v.id} value={v.id}>
                {v.modele} · {v.matricule}
              </option>
            ))}
          </select>
        </label>
        <label>
          Montant (DH)
          <input type="number" name="montant" min="0" value={f.montant} onChange={maj} required />
        </label>
        <label>
          Date
          <input type="date" name="date" value={f.date} onChange={maj} />
        </label>
        <label>
          Statut
          <select name="statut" value={f.statut} onChange={maj}>
            <option>Encaissée</option>
            <option>Restituée</option>
            <option>Retenue</option>
          </select>
        </label>
        <label className="a-plein">
          Note
          <input name="note" value={f.note} onChange={maj} placeholder="Mode de paiement, état des lieux…" />
        </label>
      </div>
      {!edition && (
        <datalist id="a-dossiers-cautions">
          {reservations.map((r) => (
            <option key={r.id} value={r.dossier}>
              {r.client} · {r.vehicule_modele || r.dossier}
            </option>
          ))}
        </datalist>
      )}
      {erreur && (
        <p className="a-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="d-modal-actions">
        <button type="submit" className="btn" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer la caution"}
        </button>
      </div>
    </form>
  );
}

function FormPenalite({ initial, vehicules, reservations = [], taux, enregistrer }) {
  const [f, setF] = useState(() => ({
    dossier: initial?.dossier ?? "",
    client: initial?.client ?? "",
    vehiculeId: initial?.vehiculeId ?? vehicules[0]?.id ?? "",
    joursRetard: initial?.joursRetard ?? 1,
    taux: initial?.taux ?? taux,
    statut: initial?.statut ?? "À payer",
    date: initial?.date ?? aujourdhui(),
    note: initial?.note ?? "",
  }));
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);
  const edition = Boolean(initial);

  const maj = (e) => {
    const { name, value } = e.target;
    setF((x) => {
      const suivant = { ...x, [name]: value };
      if (name === "dossier") {
        const r = reservations.find((z) => z.dossier.toLowerCase() === value.trim().toLowerCase());
        if (r) {
          suivant.client = r.client ?? "";
          if (r.vehiculeId) suivant.vehiculeId = r.vehiculeId;
        }
      }
      return suivant;
    });
    setErreur("");
  };

  const vehicule = vehicules.find((v) => v.id === f.vehiculeId);
  const montant = Number(f.joursRetard || 0) * Number(vehicule?.prix_jour || 0) * Number(f.taux || 0);

  const soumettre = async (e) => {
    e.preventDefault();
    if (!f.dossier.trim() || !f.client.trim()) return setErreur("Le dossier et le client sont obligatoires.");
    if (Number(f.joursRetard) <= 0) return setErreur("Le nombre de jours de retard doit être supérieur à 0.");
    setEnCours(true);
    setErreur("");
    try {
      await enregistrer({
        ...f,
        dossier: f.dossier.trim(),
        client: f.client.trim(),
        joursRetard: Number(f.joursRetard),
        taux: Number(f.taux),
        montant,
      });
    } catch (err) {
      setErreur(messageErreurAdmin(err, "Impossible d’enregistrer la pénalité."));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <div className="a-form-grille">
        <label>
          Dossier
          <input
            name="dossier"
            value={f.dossier}
            onChange={maj}
            placeholder="R-2050"
            list={edition ? undefined : "a-dossiers-penalites"}
            disabled={edition}
            required
          />
        </label>
        <label>
          Client
          <input name="client" value={f.client} onChange={maj} placeholder="Nom du client" disabled={edition} required />
        </label>
        <label className="a-plein">
          Véhicule
          <select name="vehiculeId" value={f.vehiculeId} onChange={maj} disabled={edition}>
            {vehicules.map((v) => (
              <option key={v.id} value={v.id}>
                {v.modele} · {dh(v.prix_jour)}/jour
              </option>
            ))}
          </select>
        </label>
        <label>
          Jours de retard
          <input type="number" name="joursRetard" min="1" value={f.joursRetard} onChange={maj} required />
        </label>
        <label>
          Taux appliqué
          <input type="number" name="taux" min="0" step="0.1" value={f.taux} onChange={maj} />
        </label>
        <label>
          Date
          <input type="date" name="date" value={f.date} onChange={maj} />
        </label>
        <label>
          Statut
          <select name="statut" value={f.statut} onChange={maj}>
            <option>À payer</option>
            <option>Payée</option>
          </select>
        </label>
        <label className="a-plein">
          Note
          <input name="note" value={f.note} onChange={maj} placeholder="Motif du retard…" />
        </label>
      </div>
      <p className="d-recap">
        {f.joursRetard || 0} jour(s) × {dh(vehicule?.prix_jour || 0)} × {f.taux || 0} = <strong>{dh(montant)}</strong>
      </p>
      {!edition && (
        <datalist id="a-dossiers-penalites">
          {reservations.map((r) => (
            <option key={r.id} value={r.dossier}>
              {r.client} · {r.vehicule_modele || r.dossier}
            </option>
          ))}
        </datalist>
      )}
      {erreur && (
        <p className="a-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="d-modal-actions">
        <button type="submit" className="btn" disabled={enCours}>
          {enCours ? "Enregistrement…" : initial ? "Enregistrer la pénalité" : "Ajouter la pénalité"}
        </button>
      </div>
    </form>
  );
}

function FormReservation({ vehicules, enregistrer }) {
  const [f, setF] = useState(() => ({
    client: "",
    tel: "",
    vehiculeId: vehicules[0]?.id ?? "",
    debut: aujourdhui(),
    fin: dans(3),
    statut: "enattente",
  }));
  const [erreur, setErreur] = useState("");
  const [enCours, setEnCours] = useState(false);

  const maj = (e) => {
    const { name, value } = e.target;
    setF((x) => ({ ...x, [name]: value }));
    setErreur("");
  };

  const vehicule = vehicules.find((v) => v.id === f.vehiculeId);
  const jours = Math.max(
    0,
    Math.ceil((new Date(`${f.fin}T12:00`) - new Date(`${f.debut}T12:00`)) / 86400000)
  );
  const montant = jours * Number(vehicule?.prix_jour || 0);

  const soumettre = async (e) => {
    e.preventDefault();
    if (!f.client.trim()) return setErreur("Le nom du client est obligatoire.");
    if (!f.debut || !f.fin || new Date(f.fin) <= new Date(f.debut)) {
      return setErreur("La date de fin doit être postérieure à la date de début.");
    }
    setEnCours(true);
    setErreur("");
    try {
      await enregistrer({ ...f, client: f.client.trim(), jours, montant });
    } catch (err) {
      setErreur(messageErreurAdmin(err, "Impossible de créer la réservation."));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <div className="a-form-grille">
        <label>
          Client
          <input name="client" value={f.client} onChange={maj} placeholder="Nom du client" required />
        </label>
        <label>
          Téléphone
          <input name="tel" value={f.tel} onChange={maj} placeholder="06 61 23 45 67" />
        </label>
        <label className="a-plein">
          Véhicule
          <select name="vehiculeId" value={f.vehiculeId} onChange={maj}>
            {vehicules.map((v) => (
              <option key={v.id} value={v.id}>
                {v.modele} · {v.matricule} · {dh(v.prix_jour)}/jour
              </option>
            ))}
          </select>
        </label>
        <label>
          Début
          <input type="date" name="debut" value={f.debut} onChange={maj} required />
        </label>
        <label>
          Fin
          <input type="date" name="fin" min={f.debut} value={f.fin} onChange={maj} required />
        </label>
        <label className="a-plein">
          Statut initial
          <select name="statut" value={f.statut} onChange={maj}>
            {Object.entries(LIBELLES).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="d-recap">
        {jours} jour{jours > 1 ? "s" : ""} × {dh(vehicule?.prix_jour || 0)} = <strong>{dh(montant)}</strong>
      </p>
      {erreur && (
        <p className="a-erreur" role="alert">
          {erreur}
        </p>
      )}
      <div className="d-modal-actions">
        <button type="submit" className="btn" disabled={enCours}>
          {enCours ? "Création…" : "Créer la réservation"}
        </button>
      </div>
    </form>
  );
}

/* ============================================================
   Tableau de bord administrateur
   ============================================================ */
export default function AdminDashboard() {
  const navigate = useNavigate();
  const [utilisateur, setUtilisateur] = useState(() => getUtilisateur());
  const [pret, setPret] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreurChargement, setErreurChargement] = useState("");
  const [actionEnCours, setActionEnCours] = useState(false);
  const [tauxEnCours, setTauxEnCours] = useState(false);

  const [vue, setVue] = useState("apercu");
  const [menu, setMenu] = useState(false);
  const [reduit, setReduit] = useState(false);
  const [cloche, setCloche] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [toast, setToast] = useState(null);
  const [modale, setModale] = useState(null);
  const [periode, setPeriode] = useState(12);

  const [vehicules, setVehicules] = useState([]);
  const [marques, setMarques] = useState([]);
  const [categories, setCategories] = useState([]);
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [cautions, setCautions] = useState([]);
  const [penalites, setPenalites] = useState([]);
  const [finances, setFinances] = useState([]);
  const [topVehiculesServeur, setTopVehiculesServeur] = useState([]);
  const [taux, setTaux] = useState(1.5);
  const [tauxSaisi, setTauxSaisi] = useState("1.5");
  const [resas, setResas] = useState([]);

  const [filtreResa, setFiltreResa] = useState("Toutes");
  const [filtreCat, setFiltreCat] = useState("Toutes");
  const [filtreEtat, setFiltreEtat] = useState("Tous");
  const [filtreRole, setFiltreRole] = useState("Tous");
  const [filtreCaution, setFiltreCaution] = useState("Tous");
  const toastTimer = useRef(null);

  const notifier = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3800);
  }, []);

  useEffect(() => {
    document.title = "Administration — SMC CAR";
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const chargerDonnees = useCallback(
    async ({ silencieux = false } = {}) => {
      if (!silencieux) {
        setChargement(true);
        setErreurChargement("");
      }
      try {
        const data = await fetchEspaceAdmin();
        const tauxServeur = Number(data?.taux_penalite ?? data?.parametres?.taux_penalite ?? 1.5);
        setVehicules(Array.isArray(data?.vehicules) ? data.vehicules : []);
        setMarques(Array.isArray(data?.marques) ? data.marques : []);
        setCategories(Array.isArray(data?.categories) ? data.categories : []);
        setUtilisateurs(Array.isArray(data?.utilisateurs) ? data.utilisateurs : []);
        setCautions(Array.isArray(data?.cautions) ? data.cautions : []);
        setPenalites(Array.isArray(data?.penalites) ? data.penalites : []);
        setResas(Array.isArray(data?.reservations) ? data.reservations : []);
        setFinances(Array.isArray(data?.finances) ? data.finances : []);
        setTopVehiculesServeur(Array.isArray(data?.top_vehicules) ? data.top_vehicules : []);
        const tauxApplique = Number.isFinite(tauxServeur) ? tauxServeur : 1.5;
        setTaux(tauxApplique);
        if (!silencieux) setTauxSaisi(String(tauxApplique));
      } catch (err) {
        const statut = err?.response?.status;
        if (statut === 401) {
          setPret(false);
          navigate("/connexion", { replace: true });
          return;
        }
        if (statut === 403) {
          setPret(false);
          const u = getUtilisateur();
          navigate(u ? espacePourRole(u) : "/connexion", { replace: true });
          return;
        }
        const message = messageErreurAdmin(err, "Impossible de charger l’espace administrateur.");
        if (silencieux) notifier(message);
        else setErreurChargement(message);
      } finally {
        if (!silencieux) setChargement(false);
      }
    },
    [navigate, notifier]
  );

  useEffect(() => {
    let actif = true;
    const initialiser = async () => {
      let u = getUtilisateur();
      if (!u) {
        if (!getToken()) {
          navigate("/connexion", { replace: true });
          return;
        }
        try {
          u = await fetchMe();
        } catch {
          navigate("/connexion", { replace: true });
          return;
        }
      }
      if (!actif) return;
      if (u?.role !== "administrateur") {
        navigate(espacePourRole(u), { replace: true });
        return;
      }
      setUtilisateur(u);
      setPret(true);
      chargerDonnees();
    };
    initialiser();
    return () => {
      actif = false;
    };
  }, [navigate, chargerDonnees]);

  const rafraichirApresMutation = useCallback(() => {
    chargerDonnees({ silencieux: true });
  }, [chargerDonnees]);

  const fermerModale = () => setModale(null);
  const aller = (v) => {
    setVue(v);
    setMenu(false);
    setCloche(false);
  };

  const vehById = (id) =>
    vehicules.find((v) => v.id === id) || { id: "", modele: "Véhicule supprimé", matricule: "—", prix_jour: 0, caution: 0 };

  const correspond = (texte) => !recherche.trim() || texte.toLowerCase().includes(recherche.trim().toLowerCase());

  const remplacerVehicule = (vehicule) => {
    if (!vehicule?.id) return;
    setVehicules((l) =>
      l.some((v) => v.id === vehicule.id) ? l.map((v) => (v.id === vehicule.id ? vehicule : v)) : [vehicule, ...l]
    );
  };
  const remplacerUtilisateur = (u) => {
    if (!u?.id) return;
    setUtilisateurs((l) =>
      l.some((x) => x.id === u.id) ? l.map((x) => (x.id === u.id ? u : x)) : [u, ...l]
    );
  };
  const remplacerCategorie = (categorie) => {
    if (!categorie?.id) return;
    setCategories((l) =>
      l.some((c) => c.id === categorie.id)
        ? l.map((c) => (c.id === categorie.id ? categorie : c))
        : [...l, categorie]
    );
  };
  const remplacerMarque = (marque) => {
    if (!marque?.id) return;
    setMarques((l) =>
      l.some((m) => m.id === marque.id) ? l.map((m) => (m.id === marque.id ? marque : m)) : [...l, marque]
    );
  };
  const remplacerCaution = (caution) => {
    if (!caution?.id) return;
    setCautions((l) =>
      l.some((c) => c.id === caution.id)
        ? l.map((c) => (c.id === caution.id ? caution : c))
        : [caution, ...l]
    );
  };
  const remplacerPenalite = (penalite) => {
    if (!penalite?.id) return;
    setPenalites((l) =>
      l.some((p) => p.id === penalite.id)
        ? l.map((p) => (p.id === penalite.id ? penalite : p))
        : [penalite, ...l]
    );
  };
  const remplacerReservation = (reservation) => {
    if (!reservation?.id) return;
    setResas((l) =>
      l.some((r) => r.id === reservation.id)
        ? l.map((r) => (r.id === reservation.id ? reservation : r))
        : [reservation, ...l]
    );
  };

  /* ---------- Actions véhicules ---------- */
  const payloadVehicule = (data) => {
    const marque = marques.find((m) => m.nom === data.marque);
    const categorie = categories.find((c) => c.nom === data.categorie);
    const payload = {
      modele: data.modele,
      matricule: data.matricule,
      prix_jour: data.prix_jour,
      caution: data.caution,
      etat_code: CODE_ETAT[data.etat] || data.etat,
      kilometrage: data.kilometrage,
      type_carburant_code: CODE_CARBURANT[data.type_carburant] || data.type_carburant,
      boite_vitesse_code: CODE_BOITE[data.boite_vitesse] || data.boite_vitesse,
      type_voiture: data.type_voiture,
      image_url: data.image_url,
      description: data.description,
    };
    if (marque) payload.marque_id = marque.id;
    else if (data.marque) payload.marque = data.marque;
    if (categorie) payload.categorie_id = categorie.id;
    else if (data.categorie) payload.categorie = data.categorie;
    return payload;
  };

  const enregistrerVehicule = async (data) => {
    const edition = Boolean(modale?.vehicule);
    const payload = payloadVehicule(data);
    const reponse = edition
      ? await modifierVehiculeAdmin(modale.vehicule.id, payload)
      : await creerVehiculeAdmin(payload);
    if (reponse?.vehicule) remplacerVehicule(reponse.vehicule);
    fermerModale();
    notifier(reponse?.message || `Véhicule ${data.modele} ${edition ? "mis à jour" : "ajouté à la flotte"}.`);
    rafraichirApresMutation();
  };

  const supprimerVehicule = async (v) => {
    const reponse = await supprimerVehiculeAdmin(v.id);
    setVehicules((l) => l.filter((x) => x.id !== v.id));
    notifier(reponse?.message || `Véhicule ${v.modele} supprimé de la flotte.`);
    rafraichirApresMutation();
  };

  /* ---------- Actions comptes ---------- */
  const enregistrerUtilisateur = async (data) => {
    if (!modale?.utilisateur && data.role === "Client") {
      throw new Error("Les comptes clients sont créés depuis l’espace employé.");
    }
    const edition = Boolean(modale?.utilisateur);
    const payload = {
      nom: data.nom,
      email: data.email,
      tel: data.tel,
      role: data.role,
      statut: data.statut,
    };
    if (data.mdp) payload.mdp = data.mdp;
    const reponse = edition
      ? await modifierUtilisateurAdmin(modale.utilisateur.id, payload)
      : await creerUtilisateurAdmin(payload);
    if (reponse?.utilisateur) remplacerUtilisateur(reponse.utilisateur);
    fermerModale();
    notifier(
      reponse?.message ||
        (edition ? `Compte de ${data.nom} mis à jour.` : `Compte ${data.role.toLowerCase()} créé pour ${data.nom}.`)
    );
    rafraichirApresMutation();
  };

  const basculerUtilisateur = async (u) => {
    if (actionEnCours) return;
    setActionEnCours(true);
    try {
      const reponse = await basculerUtilisateurAdmin(u.id);
      if (reponse?.utilisateur) remplacerUtilisateur(reponse.utilisateur);
      notifier(reponse?.message || `Compte de ${u.nom} ${u.statut === "Actif" ? "désactivé" : "réactivé"}.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurAdmin(err, "Impossible de modifier ce compte."));
    } finally {
      setActionEnCours(false);
    }
  };

  const supprimerUtilisateur = async (u) => {
    const reponse = await supprimerUtilisateurAdmin(u.id);
    setUtilisateurs((l) => l.filter((x) => x.id !== u.id));
    notifier(reponse?.message || `Compte de ${u.nom} supprimé.`);
    rafraichirApresMutation();
  };

  /* ---------- Actions catégories / marques ---------- */
  const enregistrerTaxonomie = async (data) => {
    const type = modale?.taxo;
    const edition = Boolean(modale?.item);
    if (type === "categorie") {
      const payload = { nom: data.nom, description: data.description, caution: data.caution };
      const reponse = edition
        ? await modifierCategorieAdmin(modale.item.id, payload)
        : await creerCategorieAdmin(payload);
      if (reponse?.categorie) remplacerCategorie(reponse.categorie);
      notifier(reponse?.message || `Catégorie ${data.nom} ${edition ? "mise à jour" : "ajoutée"}.`);
    } else {
      const payload = { nom: data.nom, pays: data.pays };
      const reponse = edition
        ? await modifierMarqueAdmin(modale.item.id, payload)
        : await creerMarqueAdmin(payload);
      if (reponse?.marque) remplacerMarque(reponse.marque);
      notifier(reponse?.message || `Marque ${data.nom} ${edition ? "mise à jour" : "ajoutée"}.`);
    }
    fermerModale();
    rafraichirApresMutation();
  };

  const supprimerTaxonomie = async (type, item) => {
    const reponse =
      type === "categorie" ? await supprimerCategorieAdmin(item.id) : await supprimerMarqueAdmin(item.id);
    if (type === "categorie") setCategories((l) => l.filter((c) => c.id !== item.id));
    else setMarques((l) => l.filter((m) => m.id !== item.id));
    notifier(reponse?.message || `${type === "categorie" ? "Catégorie" : "Marque"} ${item.nom} supprimée.`);
    rafraichirApresMutation();
  };

  /* ---------- Actions cautions ---------- */
  const enregistrerCaution = async (data) => {
    const edition = Boolean(modale?.caution);
    const payload = edition
      ? { montant: data.montant, statut: data.statut, date: data.date, note: data.note }
      : {
          dossier: data.dossier,
          montant: data.montant,
          statut: data.statut,
          date: data.date,
          note: data.note,
        };
    const reponse = edition
      ? await modifierCautionAdmin(modale.caution.id, payload)
      : await creerCautionAdmin(payload);
    if (reponse?.caution) remplacerCaution(reponse.caution);
    fermerModale();
    notifier(reponse?.message || `Caution ${data.dossier} ${edition ? "mise à jour" : "enregistrée"}.`);
    rafraichirApresMutation();
  };

  const changerCaution = async (c, statut, note) => {
    if (actionEnCours) return;
    setActionEnCours(true);
    try {
      const reponse = await changerStatutCautionAdmin(c.id, statut, note);
      if (reponse?.caution) remplacerCaution(reponse.caution);
      notifier(reponse?.message || `Caution ${c.dossier} : ${statut.toLowerCase()}.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurAdmin(err, "Impossible de modifier cette caution."));
    } finally {
      setActionEnCours(false);
    }
  };

  const supprimerCaution = async (c) => {
    const reponse = await supprimerCautionAdmin(c.id);
    setCautions((l) => l.filter((x) => x.id !== c.id));
    notifier(reponse?.message || `Caution ${c.dossier} supprimée.`);
    rafraichirApresMutation();
  };

  /* ---------- Actions pénalités ---------- */
  const enregistrerPenalite = async (data) => {
    const edition = Boolean(modale?.penalite);
    const payload = edition
      ? {
          joursRetard: data.joursRetard,
          taux: data.taux,
          statut: data.statut,
          date: data.date,
          note: data.note,
        }
      : {
          dossier: data.dossier,
          joursRetard: data.joursRetard,
          taux: data.taux,
          statut: data.statut,
          date: data.date,
          note: data.note,
        };
    const reponse = edition
      ? await modifierPenaliteAdmin(modale.penalite.id, payload)
      : await creerPenaliteAdmin(payload);
    if (reponse?.penalite) remplacerPenalite(reponse.penalite);
    fermerModale();
    notifier(reponse?.message || `Pénalité ${data.dossier} ${edition ? "mise à jour" : "enregistrée"}.`);
    rafraichirApresMutation();
  };

  const changerStatutPenalite = async (p, statut) => {
    if (actionEnCours) return;
    setActionEnCours(true);
    try {
      const reponse = await changerStatutPenaliteAdmin(p.id, statut);
      if (reponse?.penalite) remplacerPenalite(reponse.penalite);
      notifier(reponse?.message || `Pénalité ${p.dossier} : ${statut.toLowerCase()}.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurAdmin(err, "Impossible de modifier cette pénalité."));
    } finally {
      setActionEnCours(false);
    }
  };

  const supprimerPenalite = async (p) => {
    const reponse = await supprimerPenaliteAdmin(p.id);
    setPenalites((l) => l.filter((x) => x.id !== p.id));
    notifier(reponse?.message || `Pénalité ${p.dossier} supprimée.`);
    rafraichirApresMutation();
  };

  const appliquerTaux = async (e) => {
    e.preventDefault();
    const valeur = Number(tauxSaisi);
    if (!Number.isFinite(valeur) || valeur < 0) return notifier("Le taux doit être un nombre positif.");
    if (tauxEnCours) return;
    setTauxEnCours(true);
    try {
      const reponse = await modifierTauxPenaliteAdmin(valeur);
      const applique = Number(reponse?.taux_penalite ?? reponse?.parametres?.taux_penalite ?? valeur);
      const tauxFinal = Number.isFinite(applique) ? applique : valeur;
      setTaux(tauxFinal);
      setTauxSaisi(String(tauxFinal));
      notifier(reponse?.message || `Taux de pénalité fixé à ${valeur}.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurAdmin(err, "Impossible d’enregistrer le taux de pénalité."));
    } finally {
      setTauxEnCours(false);
    }
  };

  /* ---------- Actions réservations ---------- */
  const changerStatutResa = async (r, statut) => {
    if (actionEnCours || statut === r.statut) return;
    setActionEnCours(true);
    try {
      const reponse = await changerStatutReservationAdmin(r.id, statut);
      if (reponse?.reservation) remplacerReservation(reponse.reservation);
      notifier(reponse?.message || `Réservation ${r.dossier} : ${(LIBELLES[statut] || statut).toLowerCase()}.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurAdmin(err, "Impossible de modifier le statut de la réservation."));
    } finally {
      setActionEnCours(false);
    }
  };

  const supprimerResa = async (r) => {
    const reponse = await supprimerReservationAdmin(r.id);
    setResas((l) => l.filter((x) => x.id !== r.id));
    notifier(reponse?.message || `Réservation ${r.dossier} supprimée.`);
    rafraichirApresMutation();
  };

  const ajouterResa = async (data) => {
    const payload = {
      vehicule_id: data.vehiculeId,
      date_debut: data.debut,
      date_fin_prevue: data.fin,
      statut: data.statut,
      client: data.client,
      tel: data.tel,
    };
    const reponse = await creerReservationAdmin(payload);
    if (reponse?.reservation) remplacerReservation(reponse.reservation);
    fermerModale();
    notifier(reponse?.message || `Réservation ${reponse?.reservation?.dossier || ""} créée.`);
    rafraichirApresMutation();
  };

  /* ---------- Chiffres ---------- */
  const financesAffichees = Array.isArray(finances) ? finances : [];
  const revenusAnnee = financesAffichees.reduce((s, m) => s + Number(m.revenus || 0), 0);
  const locationsAnnee = financesAffichees.reduce((s, m) => s + Number(m.locations || 0), 0);
  const penalitesPayees = penalites.filter((p) => p.statut === "Payée").reduce((s, p) => s + Number(p.montant || 0), 0);
  const financeTotale = revenusAnnee + penalitesPayees;
  const meilleurMois =
    [...financesAffichees].sort((a, b) => Number(b.revenus || 0) - Number(a.revenus || 0))[0] || {
      mois: "—",
      revenus: 0,
    };
  const panierMoyen = locationsAnnee ? revenusAnnee / locationsAnnee : 0;
  const disponibles = vehicules.filter((v) => v.etat === "Disponible").length;
  const employes = utilisateurs.filter((u) => u.role === "Employé");
  const cautionsDetenues = cautions
    .filter((c) => c.statut === "Encaissée")
    .reduce((s, c) => s + Number(c.montant || 0), 0);
  const penalitesAttente = penalites.filter((p) => p.statut === "À payer");
  const penalitesAttenteTotal = penalitesAttente.reduce((s, p) => s + Number(p.montant || 0), 0);
  const enAttenteResa = resas.filter((r) => r.statut === "enattente").length;
  const maintenance = vehicules.filter((v) => v.etat === "Maintenance");
  const cautionsARestituer = cautions.filter((c) => c.statut === "Encaissée");
  const nbAlertes = cautionsARestituer.length + penalitesAttente.length + maintenance.length;

  /* ---------- Données graphiques ---------- */
  const moisAffiches = financesAffichees.slice(-periode);
  const labels = moisAffiches.map((m) => m.mois);

  const lineData = {
    labels,
    datasets: [
      {
        label: "Revenus locations",
        data: moisAffiches.map((m) => Number(m.revenus || 0)),
        borderColor: "#d72323",
        backgroundColor: "rgba(215, 35, 35, 0.12)",
        fill: true,
        tension: 0.38,
        borderWidth: 2.5,
        pointRadius: 3,
        pointHoverRadius: 5,
        pointBackgroundColor: "#d72323",
        pointBorderColor: "#f5eded",
        pointBorderWidth: 2,
      },
      {
        label: "Pénalités",
        data: moisAffiches.map((m) => Number(m.penalites || 0)),
        borderColor: "#3e3636",
        backgroundColor: "rgba(62, 54, 54, 0.08)",
        fill: true,
        tension: 0.38,
        borderWidth: 2,
        pointRadius: 2.5,
        pointHoverRadius: 4,
        pointBackgroundColor: "#3e3636",
        pointBorderColor: "#f5eded",
        pointBorderWidth: 2,
      },
    ],
  };

  const topVehicules = useMemo(() => {
    if (Array.isArray(topVehiculesServeur) && topVehiculesServeur.length) {
      return topVehiculesServeur.slice(0, 5);
    }
    return [...vehicules].sort((a, b) => (b.locations || 0) - (a.locations || 0)).slice(0, 5);
  }, [topVehiculesServeur, vehicules]);

  const doughnutData = {
    labels: topVehicules.map((v) => v.modele),
    datasets: [
      {
        data: topVehicules.map((v) => v.locations || 0),
        backgroundColor: COULEURS,
        borderColor: "#f5eded",
        borderWidth: 3,
        hoverOffset: 8,
      },
    ],
  };

  const monthlyData = {
    labels,
    datasets: [
      {
        type: "bar",
        label: "Locations",
        data: moisAffiches.map((m) => Number(m.locations || 0)),
        backgroundColor: "rgba(215, 35, 35, 0.82)",
        hoverBackgroundColor: "#d72323",
        borderRadius: 7,
        maxBarThickness: 34,
        yAxisID: "y",
        order: 2,
      },
      {
        type: "line",
        label: "Revenus (DH)",
        data: moisAffiches.map((m) => Number(m.revenus || 0)),
        borderColor: "#3e3636",
        backgroundColor: "rgba(62, 54, 54, 0.1)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointRadius: 3,
        pointBackgroundColor: "#3e3636",
        pointBorderColor: "#f5eded",
        pointBorderWidth: 2,
        yAxisID: "y1",
        order: 1,
      },
    ],
  };

  /* ---------- Listes filtrées ---------- */
  const resasFiltrees = resas
    .filter((r) => filtreResa === "Toutes" || r.statut === filtreResa)
    .filter((r) => correspond(`${r.dossier} ${r.client} ${r.tel} ${vehById(r.vehiculeId).modele}`))
    .sort((a, b) => b.debut.localeCompare(a.debut));

  const vehiculesFiltres = vehicules
    .filter((v) => filtreCat === "Toutes" || v.categorie === filtreCat)
    .filter((v) => filtreEtat === "Tous" || v.etat === filtreEtat)
    .filter((v) => correspond(`${v.modele} ${v.marque} ${v.matricule} ${v.categorie}`));

  const utilisateursFiltres = utilisateurs
    .filter((u) => filtreRole === "Tous" || u.role === filtreRole)
    .filter((u) => correspond(`${u.nom} ${u.email} ${u.tel}`));

  const cautionsFiltrees = cautions
    .filter((c) => filtreCaution === "Tous" || c.statut === filtreCaution)
    .filter((c) => correspond(`${c.dossier} ${c.client} ${vehById(c.vehiculeId).modele}`));

  const penalitesFiltrees = penalites.filter((p) =>
    correspond(`${p.dossier} ${p.client} ${vehById(p.vehiculeId).modele}`)
  );

  /* ---------- Vues ---------- */
  const Apercu = () => (
    <>
      <div className="d-kpis">
        <Kpi
          vedette
          label="Revenus cumulés"
          value={dh(financeTotale)}
          small={`${dh(revenusAnnee)} de locations · ${dh(penalitesPayees)} de pénalités`}
        />
        <Kpi label="Locations sur l’année" value={locationsAnnee} small={`Panier moyen ${dh(panierMoyen)}`} />
        <Kpi label="Meilleur mois" value={meilleurMois.mois} small={`${dh(meilleurMois.revenus)} de revenus`} />
        <Kpi
          label="Flotte"
          value={`${vehicules.length} véhicules`}
          small={`${disponibles} disponibles · ${maintenance.length} en maintenance`}
        />
        <Kpi label="Comptes employés" value={employes.length} small={`${employes.filter((e) => e.statut === "Actif").length} actifs`} />
        <Kpi label="Cautions détenues" value={dh(cautionsDetenues)} small={`${cautionsARestituer.length} à restituer`} />
        <Kpi
          label="Pénalités à recouvrer"
          value={dh(penalitesAttenteTotal)}
          small={`${penalitesAttente.length} dossier(s)`}
          ton={penalitesAttente.length ? "rouge" : undefined}
        />
        <Kpi label="Réservations en attente" value={enAttenteResa} small="à confirmer par l’équipe" />
      </div>

      <div className="a-grille a-grille--2">
        <section className="d-carte a-chart-carte">
          <div className="a-carte-tete">
            <div>
              <p className="d-surtitre">Financement</p>
              <h2 className="d-titre-liste">Évolution des revenus</h2>
            </div>
            <Pill ton="ok">12 mois</Pill>
          </div>
          <div className="a-chart a-chart--line">
            <Line data={lineData} options={LINE_OPTIONS} />
          </div>
        </section>

        <section className="d-carte a-chart-carte">
          <div className="a-carte-tete">
            <div>
              <p className="d-surtitre">Flotte</p>
              <h2 className="d-titre-liste">Voitures les plus louées</h2>
            </div>
          </div>
          <div className="a-chart a-chart--doughnut">
            {topVehicules.some((v) => v.locations > 0) ? (
              <Doughnut data={doughnutData} options={DOUGHNUT_OPTIONS} />
            ) : (
              <p className="d-vide">Aucune location enregistrée pour le moment.</p>
            )}
          </div>
        </section>
      </div>

      <section className="d-carte a-chart-carte">
        <div className="a-carte-tete">
          <div>
            <p className="d-surtitre">Saisonnalité</p>
            <h2 className="d-titre-liste">Locations et revenus par mois</h2>
            <p>Nombre de voitures louées chaque mois et chiffre d’affaires correspondant.</p>
          </div>
          <Pill ton="dark">{locationsAnnee} locations</Pill>
        </div>
        <div className="a-chart a-chart--bar">
          <Bar data={monthlyData} options={MONTHLY_OPTIONS} />
        </div>
      </section>

      <div className="a-grille a-grille--2">
        <section className="d-carte">
          <div className="a-carte-tete">
            <h2 className="d-titre-liste">Dernières réservations</h2>
            <button className="btn petit btn-ligne" onClick={() => aller("reservations")}>
              Tout voir
            </button>
          </div>
          <div className="a-liste-simple">
            {[...resas]
              .sort((a, b) => b.debut.localeCompare(a.debut))
              .slice(0, 5)
              .map((r) => {
                const v = vehById(r.vehiculeId);
                return (
                  <div className="a-ligne-simple" key={r.id}>
                    <div>
                      <b>{r.dossier}</b>
                      <small>
                        {r.client} · {v.modele}
                      </small>
                    </div>
                    <div className="a-fin-ligne">
                      <strong>{dh(r.montant)}</strong>
                      <Pill ton={r.statut === "enattente" ? "warn" : r.statut === "annulee" ? "rouge" : r.statut === "encours" ? "rouge" : "ok"}>
                        {LIBELLES[r.statut]}
                      </Pill>
                    </div>
                  </div>
                );
              })}
            {!resas.length && <p className="d-vide">Aucune réservation.</p>}
          </div>
        </section>

        <section className="d-carte">
          <div className="a-carte-tete">
            <h2 className="d-titre-liste">À traiter</h2>
            <Pill ton={nbAlertes ? "warn" : "ok"}>{nbAlertes} alerte(s)</Pill>
          </div>
          <div className="a-liste-simple">
            {cautionsARestituer.slice(0, 2).map((c) => (
              <div className="a-ligne-simple" key={c.id}>
                <div>
                  <b>Caution {c.dossier}</b>
                  <small>
                    {c.client} · {dh(c.montant)} à restituer
                  </small>
                </div>
                <button className="lien-n" onClick={() => aller("cautions")}>
                  Gérer
                </button>
              </div>
            ))}
            {penalitesAttente.slice(0, 2).map((p) => (
              <div className="a-ligne-simple" key={p.id}>
                <div>
                  <b>Pénalité {p.dossier}</b>
                  <small>
                    {p.client} · {p.joursRetard} jour(s) de retard
                  </small>
                </div>
                <button className="lien-n" onClick={() => aller("penalites")}>
                  Encaisser
                </button>
              </div>
            ))}
            {maintenance.slice(0, 2).map((v) => (
              <div className="a-ligne-simple" key={v.id}>
                <div>
                  <b>{v.modele}</b>
                  <small>
                    {v.matricule} · en maintenance
                  </small>
                </div>
                <button className="lien-n" onClick={() => aller("vehicules")}>
                  Voir
                </button>
              </div>
            ))}
            {!nbAlertes && <p className="d-vide">Tout est à jour. Aucune action en attente.</p>}
          </div>
        </section>
      </div>
    </>
  );

  const Reservations = () => (
    <>
      <div className="a-toolbar">
        <div className="d-filtres">
          {[
            ["Toutes", "Toutes"],
            ["enattente", "En attente"],
            ["confirmee", "Confirmées"],
            ["encours", "En location"],
            ["terminee", "Terminées"],
            ["annulee", "Annulées"],
          ].map(([k, l]) => (
            <button key={k} className={filtreResa === k ? "actif" : ""} onClick={() => setFiltreResa(k)}>
              {l} ({k === "Toutes" ? resas.length : resas.filter((r) => r.statut === k).length})
            </button>
          ))}
        </div>
        <span className="a-pousse" />
        <button className="btn petit" onClick={() => setModale({ type: "reservation" })}>
          <Icon name="calendar" width="17" height="17" /> Nouvelle réservation
        </button>
      </div>

      <div className="d-carte">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr>
                <th>Dossier</th>
                <th>Client</th>
                <th>Véhicule</th>
                <th>Période</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {resasFiltrees.map((r) => {
                const v = vehById(r.vehiculeId);
                return (
                  <tr key={r.id}>
                    <td>
                      <b>{r.dossier}</b>
                    </td>
                    <td>
                      <div className="a-cell-user">
                        <span className="a-avatar">{initiales(r.client)}</span>
                        <div>
                          <b>{r.client}</b>
                          <small>{r.tel || "—"}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <b>{v.modele}</b>
                      <div className="a-aide">{v.matricule}</div>
                    </td>
                    <td>
                      {dateFr(r.debut)}
                      <div className="a-aide">→ {dateFr(r.fin)}</div>
                    </td>
                    <td>
                      <b>{dh(r.montant)}</b>
                    </td>
                    <td>
                      <Pill ton={r.statut === "annulee" ? "rouge" : r.statut === "enattente" ? "warn" : "ok"}>
                        {LIBELLES[r.statut]}
                      </Pill>
                    </td>
                    <td>
                      <div className="a-actions">
                        <select
                          className="a-select-mini"
                          value={r.statut}
                          onChange={(e) => changerStatutResa(r, e.target.value)}
                          disabled={actionEnCours}
                          aria-label={`Statut de ${r.dossier}`}
                        >
                          {Object.entries(LIBELLES).map(([k, l]) => (
                            <option key={k} value={k}>
                              {l}
                            </option>
                          ))}
                        </select>
                        <button
                          className="btn petit a-btn-danger"
                          onClick={() =>
                            setModale({
                              type: "confirmation",
                              titre: "Supprimer la réservation",
                              message: `Supprimer définitivement la réservation ${r.dossier} de ${r.client} ?`,
                              action: () => supprimerResa(r),
                            })
                          }
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!resasFiltrees.length && <p className="d-vide">Aucune réservation ne correspond à ce filtre.</p>}
      </div>
    </>
  );

  const Vehicules = () => (
    <>
      <div className="a-toolbar">
        <select value={filtreCat} onChange={(e) => setFiltreCat(e.target.value)} aria-label="Filtrer par catégorie">
          <option value="Toutes">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.nom}>
              {c.nom}
            </option>
          ))}
        </select>
        <select value={filtreEtat} onChange={(e) => setFiltreEtat(e.target.value)} aria-label="Filtrer par état">
          <option value="Tous">Tous les états</option>
          <option>Disponible</option>
          <option>Loué</option>
          <option>Maintenance</option>
        </select>
        <span className="a-pousse" />
        <Pill ton="neutre">
          {vehiculesFiltres.length} / {vehicules.length} véhicules
        </Pill>
        <button className="btn petit" onClick={() => setModale({ type: "vehicule", vehicule: null })}>
          <Icon name="car" width="17" height="17" /> Ajouter un véhicule
        </button>
      </div>

      <div className="d-carte">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr>
                <th>Véhicule</th>
                <th>Matricule</th>
                <th>Catégorie</th>
                <th>Prix / jour</th>
                <th>Caution</th>
                <th>État</th>
                <th>Locations</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {vehiculesFiltres.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div className="a-cell-vehicule">
                      <div className="a-thumb">
                        <CarImage src={v.image_url} alt={v.modele} />
                      </div>
                      <div>
                        <b>{v.modele}</b>
                        <small>
                          {v.marque} · {v.type_voiture}
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>{v.matricule}</td>
                  <td>{v.categorie}</td>
                  <td>
                    <b>{dh(v.prix_jour)}</b>
                  </td>
                  <td>{dh(v.caution)}</td>
                  <td>
                    <Pill ton={tonVehicule(v.etat)}>{v.etat}</Pill>
                  </td>
                  <td>{v.locations || 0}</td>
                  <td>
                    <div className="a-actions">
                      <button
                        className="btn petit fonce a-btn-mini"
                        onClick={() => setModale({ type: "vehicule", vehicule: v })}
                      >
                        Modifier
                      </button>
                      <button
                        className="btn petit a-btn-danger"
                        onClick={() =>
                          setModale({
                            type: "confirmation",
                            titre: "Supprimer le véhicule",
                            message: `Supprimer ${v.modele} (${v.matricule}) de la flotte ? Cette action est définitive.`,
                            action: () => supprimerVehicule(v),
                          })
                        }
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!vehiculesFiltres.length && <p className="d-vide">Aucun véhicule ne correspond à ces filtres.</p>}
      </div>
    </>
  );

  const Categories = () => {
    const nbVehicules = (nom) => vehicules.filter((v) => v.categorie === nom).length;
    const nbMarque = (nom) => vehicules.filter((v) => v.marque === nom).length;
    return (
      <div className="a-grille a-grille--2">
        <section className="d-carte">
          <div className="a-carte-tete">
            <div>
              <p className="d-surtitre">Flotte</p>
              <h2 className="d-titre-liste">Catégories</h2>
              <p>Caution par défaut appliquée aux nouveaux véhicules.</p>
            </div>
            <button
              className="btn petit"
              onClick={() => setModale({ type: "taxo", taxo: "categorie", item: null })}
            >
              + Ajouter
            </button>
          </div>
          <ul className="a-liste-taxo">
            {categories.map((c) => (
              <li key={c.id}>
                <div className="a-taxo-info">
                  <b>{c.nom}</b>
                  <small>{c.description}</small>
                  <span>Caution par défaut : {dh(c.caution)}</span>
                </div>
                <Pill ton="neutre">{c.nb_vehicules ?? nbVehicules(c.nom)} véhicule(s)</Pill>
                <div className="a-actions">
                  <button
                    className="btn petit fonce a-btn-mini"
                    onClick={() => setModale({ type: "taxo", taxo: "categorie", item: c })}
                  >
                    Modifier
                  </button>
                  <button
                    className="btn petit a-btn-danger"
                    onClick={() =>
                      setModale({
                        type: "confirmation",
                        titre: "Supprimer la catégorie",
                        message: `Supprimer la catégorie « ${c.nom} » ?`,
                        action: () => supprimerTaxonomie("categorie", c),
                      })
                    }
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="d-carte">
          <div className="a-carte-tete">
            <div>
              <p className="d-surtitre">Constructeurs</p>
              <h2 className="d-titre-liste">Marques</h2>
              <p>Référentiel des marques disponibles dans la flotte.</p>
            </div>
            <button className="btn petit" onClick={() => setModale({ type: "taxo", taxo: "marque", item: null })}>
              + Ajouter
            </button>
          </div>
          <ul className="a-liste-taxo">
            {marques.map((m) => (
              <li key={m.id}>
                <div className="a-taxo-info">
                  <b>{m.nom}</b>
                  <small>Origine : {m.pays}</small>
                </div>
                <Pill ton="neutre">{m.nb_vehicules ?? nbMarque(m.nom)} véhicule(s)</Pill>
                <div className="a-actions">
                  <button
                    className="btn petit fonce a-btn-mini"
                    onClick={() => setModale({ type: "taxo", taxo: "marque", item: m })}
                  >
                    Modifier
                  </button>
                  <button
                    className="btn petit a-btn-danger"
                    onClick={() =>
                      setModale({
                        type: "confirmation",
                        titre: "Supprimer la marque",
                        message: `Supprimer la marque « ${m.nom} » ?`,
                        action: () => supprimerTaxonomie("marque", m),
                      })
                    }
                  >
                    Supprimer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    );
  };

  const Utilisateurs = () => (
    <>
      <div className="a-toolbar">
        <div className="d-filtres">
          {["Tous", "Administrateur", "Employé", "Client"].map((r) => (
            <button key={r} className={filtreRole === r ? "actif" : ""} onClick={() => setFiltreRole(r)}>
              {r === "Tous" ? "Tous les comptes" : r} ({r === "Tous" ? utilisateurs.length : utilisateurs.filter((u) => u.role === r).length})
            </button>
          ))}
        </div>
        <span className="a-pousse" />
        <button className="btn petit" onClick={() => setModale({ type: "utilisateur", utilisateur: null })}>
          <Icon name="user" width="17" height="17" /> Créer un compte employé
        </button>
      </div>

      <div className="d-carte">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Contact</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Créé le</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {utilisateursFiltres.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="a-cell-user">
                      <span className="a-avatar">{initiales(u.nom)}</span>
                      <div>
                        <b>{u.nom}</b>
                        <small>{u.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{u.tel || "—"}</td>
                  <td>
                    <Pill ton={tonRole(u.role)}>{u.role}</Pill>
                  </td>
                  <td>
                    <Pill ton={u.statut === "Actif" ? "ok" : "warn"}>{u.statut}</Pill>
                  </td>
                  <td>{dateFr(u.cree)}</td>
                  <td>
                    <div className="a-actions">
                      <button
                        className="btn petit fonce a-btn-mini"
                        onClick={() => setModale({ type: "utilisateur", utilisateur: u })}
                      >
                        Modifier
                      </button>
                      <button className="btn petit btn-ligne a-btn-mini" onClick={() => basculerUtilisateur(u)}>
                        {u.statut === "Actif" ? "Désactiver" : "Activer"}
                      </button>
                      <button
                        className="btn petit a-btn-danger"
                        onClick={() =>
                          setModale({
                            type: "confirmation",
                            titre: "Supprimer le compte",
                            message: `Supprimer le compte de ${u.nom} (${u.email}) ?`,
                            action: () => supprimerUtilisateur(u),
                          })
                        }
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!utilisateursFiltres.length && <p className="d-vide">Aucun compte ne correspond à ce filtre.</p>}
      </div>
    </>
  );

  const Cautions = () => (
    <>
      <div className="d-kpis">
        <Kpi label="Cautions détenues" value={dh(cautionsDetenues)} small={`${cautionsARestituer.length} dossier(s)`} />
        <Kpi
          label="Restituées"
          value={cautions.filter((c) => c.statut === "Restituée").length}
          small={dh(cautions.filter((c) => c.statut === "Restituée").reduce((s, c) => s + c.montant, 0))}
        />
        <Kpi
          label="Retenues"
          value={cautions.filter((c) => c.statut === "Retenue").length}
          small={dh(cautions.filter((c) => c.statut === "Retenue").reduce((s, c) => s + c.montant, 0))}
          ton={cautions.some((c) => c.statut === "Retenue") ? "rouge" : undefined}
        />
        <Kpi label="Total encaissé" value={dh(cautions.reduce((s, c) => s + c.montant, 0))} small="toutes cautions confondues" />
      </div>

      <div className="a-toolbar">
        <div className="d-filtres">
          {["Tous", "Encaissée", "Restituée", "Retenue"].map((s) => (
            <button key={s} className={filtreCaution === s ? "actif" : ""} onClick={() => setFiltreCaution(s)}>
              {s === "Tous" ? "Toutes" : s} ({s === "Tous" ? cautions.length : cautions.filter((c) => c.statut === s).length})
            </button>
          ))}
        </div>
        <span className="a-pousse" />
        <button className="btn petit" onClick={() => setModale({ type: "caution", caution: null })}>
          <Icon name="lock" width="17" height="17" /> Enregistrer une caution
        </button>
      </div>

      <div className="d-carte">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr>
                <th>Dossier</th>
                <th>Client</th>
                <th>Véhicule</th>
                <th>Montant</th>
                <th>Date</th>
                <th>Statut</th>
                <th>Note</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {cautionsFiltrees.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.dossier}</b>
                  </td>
                  <td>{c.client}</td>
                  <td>{vehById(c.vehiculeId).modele}</td>
                  <td>
                    <b>{dh(c.montant)}</b>
                  </td>
                  <td>{dateFr(c.date)}</td>
                  <td>
                    <Pill ton={tonCaution(c.statut)}>{c.statut}</Pill>
                  </td>
                  <td className="a-note-cell">{c.note || "—"}</td>
                  <td>
                    <div className="a-actions">
                      {c.statut === "Encaissée" && (
                        <>
                          <button
                            className="btn petit a-btn-mini"
                            disabled={actionEnCours}
                            onClick={() => changerCaution(c, "Restituée", "Restitution intégrale")}
                          >
                            Restituer
                          </button>
                          <button
                            className="btn petit a-btn-danger"
                            disabled={actionEnCours}
                            onClick={() => changerCaution(c, "Retenue", c.note || "Retenue après état des lieux")}
                          >
                            Retenir
                          </button>
                        </>
                      )}
                      <button
                        className="btn petit fonce a-btn-mini"
                        onClick={() => setModale({ type: "caution", caution: c })}
                      >
                        Modifier
                      </button>
                      <button
                        className="btn petit a-btn-danger"
                        onClick={() =>
                          setModale({
                            type: "confirmation",
                            titre: "Supprimer la caution",
                            message: `Supprimer la caution ${c.dossier} de ${c.client} ?`,
                            action: () => supprimerCaution(c),
                          })
                        }
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!cautionsFiltrees.length && <p className="d-vide">Aucune caution ne correspond à ce filtre.</p>}
      </div>
    </>
  );

  const Penalites = () => (
    <>
      <section className="d-carte a-taux">
        <div>
          <p className="d-surtitre">Règle de gestion</p>
          <h2 className="d-titre-liste">Taux de pénalité</h2>
          <p>
            Pénalité = jours de retard × prix journalier × taux. Chaque jour entamé est compté. Exemple : 2 jours de
            retard sur un véhicule à 300 DH/jour = {dh(2 * 300 * taux)}.
          </p>
        </div>
        <form onSubmit={appliquerTaux} className="a-taux-form">
          <label>
            Taux appliqué
            <input
              type="number"
              min="0"
              step="0.1"
              value={tauxSaisi}
              onChange={(e) => setTauxSaisi(e.target.value)}
            />
          </label>
          <button type="submit" className="btn petit" disabled={tauxEnCours}>
            {tauxEnCours ? "Enregistrement…" : "Enregistrer le taux"}
          </button>
        </form>
      </section>

      <div className="d-kpis">
        <Kpi label="Pénalités à recouvrer" value={dh(penalitesAttenteTotal)} small={`${penalitesAttente.length} dossier(s)`} ton="rouge" />
        <Kpi
          label="Pénalités encaissées"
          value={dh(penalitesPayees)}
          small={`${penalites.filter((p) => p.statut === "Payée").length} dossier(s)`}
        />
        <Kpi label="Taux actuel" value={`× ${taux}`} small="modifiable à tout moment" />
        <Kpi
          label="Jours de retard cumulés"
          value={penalites.reduce((s, p) => s + p.joursRetard, 0)}
          small="sur tous les dossiers"
        />
      </div>

      <div className="a-toolbar">
        <span className="a-pousse" />
        <button className="btn petit" onClick={() => setModale({ type: "penalite", penalite: null })}>
          <Icon name="tag" width="17" height="17" /> Ajouter une pénalité
        </button>
      </div>

      <div className="d-carte">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr>
                <th>Dossier</th>
                <th>Client</th>
                <th>Véhicule</th>
                <th>Retard</th>
                <th>Taux</th>
                <th>Montant</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {penalitesFiltrees.map((p) => (
                <tr key={p.id}>
                  <td>
                    <b>{p.dossier}</b>
                  </td>
                  <td>{p.client}</td>
                  <td>{vehById(p.vehiculeId).modele}</td>
                  <td>{p.joursRetard} jour(s)</td>
                  <td>× {p.taux}</td>
                  <td>
                    <b>{dh(p.montant)}</b>
                  </td>
                  <td>
                    <Pill ton={tonPenalite(p.statut)}>{p.statut}</Pill>
                  </td>
                  <td>
                    <div className="a-actions">
                      {p.statut === "À payer" && (
                        <button
                          className="btn petit a-btn-mini"
                          disabled={actionEnCours}
                          onClick={() => changerStatutPenalite(p, "Payée")}
                        >
                          Encaisser
                        </button>
                      )}
                      <button
                        className="btn petit fonce a-btn-mini"
                        onClick={() => setModale({ type: "penalite", penalite: p })}
                      >
                        Modifier
                      </button>
                      <button
                        className="btn petit a-btn-danger"
                        onClick={() =>
                          setModale({
                            type: "confirmation",
                            titre: "Supprimer la pénalité",
                            message: `Supprimer la pénalité ${p.dossier} de ${p.client} ?`,
                            action: () => supprimerPenalite(p),
                          })
                        }
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!penalitesFiltrees.length && <p className="d-vide">Aucune pénalité enregistrée.</p>}
      </div>
    </>
  );

  const Finance = () => {
    const totalPeriode = moisAffiches.reduce((s, m) => s + m.revenus + m.penalites, 0);
    const locationsPeriode = moisAffiches.reduce((s, m) => s + m.locations, 0);
    return (
      <>
        <div className="a-toolbar">
          <div>
            <p className="d-surtitre">Rapport financier</p>
            <h2 className="d-titre-liste">Financement de l’agence</h2>
          </div>
          <span className="a-pousse" />
          <div className="d-filtres">
            {[6, 12].map((p) => (
              <button key={p} className={periode === p ? "actif" : ""} onClick={() => setPeriode(p)}>
                {p === 6 ? "6 derniers mois" : "12 derniers mois"}
              </button>
            ))}
          </div>
        </div>

        <div className="d-kpis">
          <Kpi label="Revenus sur la période" value={dh(totalPeriode)} small="locations + pénalités" />
          <Kpi label="Locations sur la période" value={locationsPeriode} small={`${moisAffiches.length} mois analysés`} />
          <Kpi label="Panier moyen" value={dh(locationsPeriode ? totalPeriode / locationsPeriode : 0)} small="par location" />
          <Kpi label="Meilleur mois" value={meilleurMois.mois} small={`${dh(meilleurMois.revenus)} de revenus`} />
        </div>

        <section className="d-carte a-chart-carte">
          <div className="a-carte-tete">
            <div>
              <p className="d-surtitre">Courbe</p>
              <h2 className="d-titre-liste">Évolution du financement</h2>
            </div>
            <Pill ton="rouge">{periode} mois</Pill>
          </div>
          <div className="a-chart a-chart--line a-chart--grand">
            <Line data={lineData} options={LINE_OPTIONS} />
          </div>
        </section>

        <div className="a-grille a-grille--2">
          <section className="d-carte a-chart-carte">
            <div className="a-carte-tete">
              <div>
                <p className="d-surtitre">Saisonnalité</p>
                <h2 className="d-titre-liste">Locations & revenus</h2>
              </div>
            </div>
            <div className="a-chart a-chart--bar">
              <Bar data={monthlyData} options={MONTHLY_OPTIONS} />
            </div>
          </section>

          <section className="d-carte a-chart-carte">
            <div className="a-carte-tete">
              <div>
                <p className="d-surtitre">Flotte</p>
                <h2 className="d-titre-liste">Top des locations</h2>
              </div>
            </div>
            <div className="a-chart a-chart--doughnut">
              {topVehicules.some((v) => v.locations > 0) ? (
                <Doughnut data={doughnutData} options={DOUGHNUT_OPTIONS} />
              ) : (
                <p className="d-vide">Aucune location enregistrée pour le moment.</p>
              )}
            </div>
          </section>
        </div>

        <section className="d-carte">
          <div className="a-carte-tete">
            <h2 className="d-titre-liste">Détail mensuel</h2>
            <Pill ton="neutre">{dh(totalPeriode)} au total</Pill>
          </div>
          <div className="a-table-scroll">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Mois</th>
                  <th>Locations</th>
                  <th>Revenus locations</th>
                  <th>Pénalités</th>
                  <th>Total</th>
                  <th>Évolution</th>
                </tr>
              </thead>
              <tbody>
                {moisAffiches.map((m, i) => {
                  const precedent = moisAffiches[i - 1];
                  const evolution =
                    precedent && Number(precedent.revenus) > 0
                      ? ((Number(m.revenus) - Number(precedent.revenus)) / Number(precedent.revenus)) * 100
                      : null;
                  return (
                    <tr key={m.mois_cle || `${m.mois}-${i}`}>
                      <td>
                        <b>{m.mois}</b>
                      </td>
                      <td>{m.locations}</td>
                      <td>{dh(m.revenus)}</td>
                      <td>{dh(m.penalites)}</td>
                      <td>
                        <b>{dh(m.revenus + m.penalites)}</b>
                      </td>
                      <td>
                        {evolution === null ? (
                          <span className="a-aide">—</span>
                        ) : (
                          <Pill ton={evolution >= 0 ? "ok" : "rouge"}>
                            {evolution >= 0 ? "+" : ""}
                            {evolution.toFixed(1)} %
                          </Pill>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td>{locationsPeriode}</td>
                  <td>{dh(moisAffiches.reduce((s, m) => s + m.revenus, 0))}</td>
                  <td>{dh(moisAffiches.reduce((s, m) => s + m.penalites, 0))}</td>
                  <td>{dh(totalPeriode)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </>
    );
  };

  if (!pret || (chargement && !erreurChargement)) {
    return (
      <div className={`dash a-admin${reduit ? " reduit" : ""}`}>
        <div className="d-chargement" role="status">
          Chargement de l’espace administrateur…
        </div>
      </div>
    );
  }

  if (erreurChargement) {
    return (
      <div className="dash a-admin">
        <div className="d-erreur-page" role="alert">
          <p>{erreurChargement}</p>
          <button type="button" className="btn" onClick={() => chargerDonnees()}>
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  const VUES = {
    apercu: Apercu,
    reservations: Reservations,
    vehicules: Vehicules,
    categories: Categories,
    utilisateurs: Utilisateurs,
    cautions: Cautions,
    penalites: Penalites,
    finance: Finance,
  };

  const badges = {
    reservations: enAttenteResa,
    cautions: cautionsARestituer.length,
    penalites: penalitesAttente.length,
  };

  return (
    <div className="dash a-admin">
      <aside className={`d-side${menu ? " ouvert" : ""}`}>
        <Link to="/" className="d-logo">
          SMC <b>CAR</b>
        </Link>
        <p className="a-side-titre">Administration</p>
        <button type="button" className="d-collapse" onClick={() => setReduit(r=>!r)} aria-label="Réduire le menu" title="Réduire">{reduit ? "»" : "«"}</button>
        <nav>
          {Object.entries(TITRES).map(([k, l]) => (
            <button key={k} className={vue === k ? "actif" : ""} onClick={() => aller(k)}>
              <span className="a-nav-lien">
                <Icon name={ICONES_NAV[k]} width="18" height="18" />
                {l}
              </span>
              {badges[k] > 0 && <span className="d-n">{badges[k]}</span>}
            </button>
          ))}
        </nav>
        <div className="d-bas">
          <div className="d-profil">
            <span aria-hidden="true">{initiales(utilisateur?.nom)}</span>
            <div>
              <b>{utilisateur?.nom || "Administrateur"}</b>
              <small>Administrateur</small>
            </div>
          </div>
          <button
            type="button"
            className="d-deconnexion"
            onClick={() => {
              setMenu(false);
              logout();
              navigate("/connexion", { replace: true });
            }}
          >
            <Icon name="logout" width="17" height="17" /> Se déconnecter
          </button>
        </div>
      </aside>

      <div className="d-main">
        <header className="d-haut">
          <button className="d-burger" onClick={() => setMenu(!menu)} aria-label="Ouvrir le menu">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1>{TITRES[vue]}</h1>
          <input
            type="search"
            placeholder="Rechercher un client, un véhicule…"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            aria-label="Rechercher"
          />
          <Link to="/" className="a-lien-site">
            Voir le site
          </Link>
          <div className="d-cloche">
            <button onClick={() => setCloche(!cloche)} aria-label="Alertes" aria-expanded={cloche}>
              <Icon name="shield" width="21" height="21" />
              {nbAlertes > 0 && <i>{nbAlertes}</i>}
            </button>
            {cloche && (
              <ul>
                {cautionsARestituer.slice(0, 3).map((c) => (
                  <li key={c.id} className="nl">
                    <b>Caution {c.dossier}</b> · {c.client}
                    <br />
                    {dh(c.montant)} à restituer
                    <br />
                    <button className="lien-n" onClick={() => aller("cautions")}>
                      Gérer la caution
                    </button>
                  </li>
                ))}
                {penalitesAttente.slice(0, 3).map((p) => (
                  <li key={p.id}>
                    <b>Pénalité {p.dossier}</b> · {p.client}
                    <br />
                    {dh(p.montant)} à encaisser
                    <br />
                    <button className="lien-n" onClick={() => aller("penalites")}>
                      Voir les pénalités
                    </button>
                  </li>
                ))}
                {maintenance.map((v) => (
                  <li key={v.id}>
                    <b>{v.modele}</b> ({v.matricule}) est en maintenance.
                  </li>
                ))}
                {!nbAlertes && <li>Aucune alerte. Tout est à jour.</li>}
              </ul>
            )}
          </div>
        </header>

        <main className="d-contenu" key={vue}>
          {VUES[vue]()}
        </main>
      </div>

      {modale?.type === "vehicule" && (
        <Modale
          titre={modale.vehicule ? `Modifier · ${modale.vehicule.modele}` : "Ajouter un véhicule"}
          fermer={fermerModale}
          large
        >
          <FormVehicule
            initial={modale.vehicule}
            marques={marques}
            categories={categories}
            vehicules={vehicules}
            enregistrer={enregistrerVehicule}
          />
        </Modale>
      )}

      {modale?.type === "utilisateur" && (
        <Modale
          titre={modale.utilisateur ? `Modifier · ${modale.utilisateur.nom}` : "Créer un compte employé"}
          fermer={fermerModale}
          large
        >
          <FormUtilisateur
            initial={modale.utilisateur}
            utilisateurs={utilisateurs}
            roles={modale.utilisateur?.role === "Client" ? ["Client"] : ["Employé", "Administrateur"]}
            enregistrer={enregistrerUtilisateur}
          />
        </Modale>
      )}

      {modale?.type === "taxo" && (
        <Modale
          titre={
            modale.item
              ? `Modifier · ${modale.item.nom}`
              : `Ajouter ${modale.taxo === "categorie" ? "une catégorie" : "une marque"}`
          }
          fermer={fermerModale}
        >
          <FormTaxonomie
            type={modale.taxo}
            initial={modale.item}
            existants={modale.taxo === "categorie" ? categories : marques}
            enregistrer={enregistrerTaxonomie}
          />
        </Modale>
      )}

      {modale?.type === "caution" && (
        <Modale
          titre={modale.caution ? `Modifier la caution · ${modale.caution.dossier}` : "Enregistrer une caution"}
          fermer={fermerModale}
          large
        >
          <FormCaution
            initial={modale.caution}
            vehicules={vehicules}
            reservations={resas}
            enregistrer={enregistrerCaution}
          />
        </Modale>
      )}

      {modale?.type === "penalite" && (
        <Modale
          titre={modale.penalite ? `Modifier la pénalité · ${modale.penalite.dossier}` : "Ajouter une pénalité"}
          fermer={fermerModale}
          large
        >
          <FormPenalite
            initial={modale.penalite}
            vehicules={vehicules}
            reservations={resas}
            taux={taux}
            enregistrer={enregistrerPenalite}
          />
        </Modale>
      )}

      {modale?.type === "reservation" && (
        <Modale titre="Nouvelle réservation" fermer={fermerModale} large>
          <FormReservation vehicules={vehicules} enregistrer={ajouterResa} />
        </Modale>
      )}

      {modale?.type === "confirmation" && (
        <Modale titre={modale.titre} fermer={fermerModale}>
          <p>{modale.message}</p>
          <ConfirmationModale action={modale.action} fermer={fermerModale} />
        </Modale>
      )}

      {toast && (
        <div className="d-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
