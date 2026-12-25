import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./components/Icon.jsx";
import "./EmployeDashboard.css";
import { espacePourRole, fetchMe, getToken, getUtilisateur, logout } from "./api/auth.js";
import {
  basculerClientEmploye,
  confirmerReservation,
  creerClientEmploye,
  enregistrerDepart,
  enregistrerRetour,
  entretenirVehicule,
  fetchCalendrierEmploye,
  fetchEspaceEmploye,
  messageErreurEmploye,
  modifierClientEmploye,
  refuserReservation,
} from "./api/espaceEmploye.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TITRES = { accueil: "Vue d’ensemble", reservations: "Réservations", mouvements: "Départs & Retours", calendrier: "Calendrier & Flotte", comptes: "Comptes clients" };
const CARBURANT = ["1/4", "1/2", "3/4", "Plein"];
const GROUPES = { enattente: ["enattente"], confirmees: ["confirmee", "encours", "terminee"], annulee: ["annulee"] };
const LIBELLES = { enattente: "En attente", confirmee: "Confirmée", encours: "En location", terminee: "Terminée", annulee: "Annulée" };
const ICONES = {
  cloche: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  alerte: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  cle: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
};

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fd = (s) => (s ? new Date(`${s}T12:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" }) : "—");
const dh = (n) => `${Number(n || 0).toLocaleString("fr-FR")} DH`;
const nomVeh = (v) => v?.nom || v?.modele || "Véhicule";
const plaqueVeh = (v) => v?.plaque || v?.matricule || "—";
const initialesDe = (nom) =>
  String(nom || "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot[0].toUpperCase())
    .join("") || "?";
const enConflit = (resas, x) =>
  resas.some(
    (o) =>
      o.id !== x.id &&
      o.vehicule === x.vehicule &&
      ["confirmee", "encours"].includes(o.statut) &&
      o.debut <= x.fin &&
      o.fin >= x.debut,
  );

function Ico({ n }) {
  return <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONES[n] }} />;
}

// Affiche une liste d'alertes techniques (encarts rouges)
function Alertes({ liste = [] }) {
  if (!Array.isArray(liste) || !liste.length) return null;
  return liste.map((a, index) => (
    <p className="d-alerte" key={`${a.type}-${index}-${a.texte}`}><Ico n={a.type === "vidange" ? "alerte" : "cle"} /> {a.texte}</p>
  ));
}

function Modale({ titre, fermer, children }) {
  return (
    <div className="d-voile" onClick={fermer}>
      <div className="d-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="d-fermer" onClick={fermer} aria-label="Fermer">×</button>
        <h2>{titre}</h2>
        {children}
      </div>
    </div>
  );
}

function FormRefus({ valider }) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");

  const soumettre = async (e) => {
    e.preventDefault();
    const motif = String(new FormData(e.currentTarget).get("motif") || "").trim();
    if (!motif) {
      setErreur("Le motif du refus est obligatoire.");
      return;
    }
    setEnCours(true);
    setErreur("");
    try {
      await valider(motif);
    } catch (err) {
      setErreur(messageErreurEmploye(err));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <label>Motif du refus<textarea name="motif" rows="3" required placeholder="Ex. : permis non valide, véhicule indisponible…" /></label>
      {erreur && <p className="d-erreur" role="alert">{erreur}</p>}
      <div className="d-modal-actions"><button type="submit" className="btn" disabled={enCours}>{enCours ? "Refus…" : "Refuser la demande"}</button></div>
    </form>
  );
}

function FormDepart({ v, valider }) {
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const kmActuel = v?.km ?? v?.kilometrage ?? 0;

  const soumettre = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const km = Number(f.get("km"));
    if (!Number.isFinite(km) || km < 0) {
      setErreur("Le kilométrage de départ est obligatoire.");
      return;
    }
    const payload = {
      km,
      carburant: String(f.get("carburant") || ""),
      controles: f.getAll("controles").map(String),
      remarques: String(f.get("remarques") || "").trim() || null,
    };
    setEnCours(true);
    setErreur("");
    try {
      await valider(payload);
    } catch (err) {
      setErreur(messageErreurEmploye(err));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <Alertes liste={v?.alertes} />
      <label>Kilométrage actuel<input type="number" name="km" defaultValue={kmActuel} min="0" step="1" required /></label>
      <label>Niveau de carburant<select name="carburant" defaultValue="Plein">{CARBURANT.map((c) => <option key={c}>{c}</option>)}</select></label>
      <fieldset className="d-controle">
        <legend>État du véhicule</legend>
        {["Carrosserie", "Pneus", "Intérieur", "Papiers"].map((c) => (
          <label className="d-case" key={c}><input type="checkbox" name="controles" value={c} defaultChecked /> {c} contrôlé</label>
        ))}
      </fieldset>
      <label>Remarques ou rayures existantes<textarea name="remarques" rows="2" /></label>
      {erreur && <p className="d-erreur" role="alert">{erreur}</p>}
      <div className="d-modal-actions"><button type="submit" className="btn" disabled={enCours}>{enCours ? "Enregistrement…" : "Valider le départ"}</button></div>
    </form>
  );
}

function FormRetour({ v, x, valider }) {
  const departKm = Number(x?.depart?.km ?? 0);
  const [km, setKm] = useState(String(x?.depart?.km ?? v?.km ?? v?.kilometrage ?? 0));
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const parcourus = Math.max(0, (Number(km) || 0) - departKm);

  const soumettre = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const kmRetour = Number(f.get("km"));
    const frais = Number(f.get("frais") || 0);
    if (!Number.isFinite(kmRetour) || kmRetour < 0) {
      setErreur("Le kilométrage au retour est obligatoire.");
      return;
    }
    if (!Number.isFinite(frais) || frais < 0) {
      setErreur("Les frais supplémentaires doivent être un nombre positif.");
      return;
    }
    const payload = {
      km: kmRetour,
      carburant: String(f.get("carburant") || ""),
      etat: String(f.get("etat") || ""),
      frais,
      tech: f.get("tech") === "on",
      note: String(f.get("note") || "").trim() || null,
    };
    setEnCours(true);
    setErreur("");
    try {
      await valider(payload);
    } catch (err) {
      setErreur(messageErreurEmploye(err));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <label>Kilométrage au retour<input type="number" name="km" value={km} min={departKm} step="1" onChange={(e) => setKm(e.target.value)} required /></label>
      <p className="d-recap">Kilomètres parcourus : <b>{parcourus.toLocaleString("fr-FR")} km</b></p>
      <label>Niveau de carburant<select name="carburant" defaultValue="Plein">{CARBURANT.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label>État au retour<select name="etat"><option>Conforme</option><option>Dégâts constatés</option></select></label>
      <label>Frais supplémentaires (DH)<input type="number" name="frais" defaultValue="0" min="0" /></label>
      <label className="d-case"><input type="checkbox" name="tech" /> Signaler un besoin technique / vidange à faire</label>
      <input name="note" placeholder="Précisez le besoin (facultatif)" />
      {erreur && <p className="d-erreur" role="alert">{erreur}</p>}
      <div className="d-modal-actions"><button type="submit" className="btn" disabled={enCours}>{enCours ? "Enregistrement…" : "Valider le retour"}</button></div>
    </form>
  );
}

function FormClient({ initial, clients, enregistrer }) {
  const [f, setF] = useState(() => ({
    nom: initial?.nom ?? "",
    email: initial?.email ?? "",
    tel: initial?.tel ?? initial?.telephone ?? "",
    statut: initial?.statut ?? "Actif",
    mdp: "",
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
    const nom = f.nom.trim();
    const email = f.email.trim().toLowerCase();
    if (!nom) return setErreur("Le nom complet est obligatoire.");
    if (!EMAIL_RE.test(email)) return setErreur("Saisissez une adresse e-mail valide.");
    if (clients.some((c) => String(c.email || "").toLowerCase() === email && c.id !== initial?.id)) {
      return setErreur("Un compte client utilise déjà cette adresse e-mail.");
    }
    if (!initial && f.mdp.length < 8) return setErreur("Le mot de passe doit contenir au moins 8 caractères.");
    if (initial && f.mdp && f.mdp.length < 8) return setErreur("Le nouveau mot de passe doit contenir au moins 8 caractères.");

    const payload = {
      nom,
      email,
      tel: f.tel.trim(),
      actif: f.statut === "Actif",
    };
    if (f.mdp) payload.mdp = f.mdp;

    setEnCours(true);
    setErreur("");
    try {
      await enregistrer(payload);
    } catch (err) {
      setErreur(messageErreurEmploye(err));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <form onSubmit={soumettre}>
      <p className="d-recap">Rôle du compte : <b>Client</b> — l’employé ne peut créer que des comptes clients.</p>
      <label>
        Nom complet
        <input name="nom" value={f.nom} onChange={maj} placeholder="Salma Benjelloun" required />
      </label>
      <label>
        Adresse e-mail
        <input type="email" name="email" value={f.email} onChange={maj} placeholder="prenom.nom@email.ma" required />
      </label>
      <label>
        Téléphone
        <input name="tel" value={f.tel} onChange={maj} placeholder="06 61 23 45 67" />
      </label>
      <label>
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
      <label>
        Statut
        <select name="statut" value={f.statut} onChange={maj}>
          <option>Actif</option>
          <option>Inactif</option>
        </select>
      </label>
      {erreur && <p className="d-erreur" role="alert">{erreur}</p>}
      <div className="d-modal-actions">
        <button type="submit" className="btn" disabled={enCours}>
          {enCours ? "Enregistrement…" : initial ? "Enregistrer les modifications" : "Créer le compte client"}
        </button>
      </div>
    </form>
  );
}

export default function EmployeDashboard({ vueInitiale = "accueil" }) {
  const navigate = useNavigate();
  const [utilisateur, setUtilisateur] = useState(() => getUtilisateur());
  const [pret, setPret] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [erreurChargement, setErreurChargement] = useState("");
  const [vehicules, setVehicules] = useState([]);
  const [resas, setResas] = useState([]);
  const [clients, setClients] = useState([]);
  const [aujourdHui, setAujourdHui] = useState(() => iso(new Date()));
  const [filtreClient, setFiltreClient] = useState("Tous");
  const [vue, setVue] = useState(vueInitiale);
  const [filtre, setFiltre] = useState("enattente");
  const [onglet, setOnglet] = useState("departs");
  const [jour, setJour] = useState(() => iso(new Date()));
  const [mois, setMois] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [recherche, setRecherche] = useState("");
  const [cloche, setCloche] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reduit, setReduit] = useState(false);
  const [modale, setModale] = useState(null); // { type: "refus" | "depart" | "retour" | "client", id?, client? }
  const [toast, setToast] = useState(null);
  const [actionEnCours, setActionEnCours] = useState(false);
  const [calendrier, setCalendrier] = useState({ chargement: false, erreur: "", evenements: [] });
  const toastTimer = useRef(null);

  const notifier = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    document.title = "Espace employé — SMC CAR";
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const chargerDonnees = useCallback(async ({ silencieux = false } = {}) => {
    if (!silencieux) {
      setChargement(true);
      setErreurChargement("");
    }
    try {
      const data = await fetchEspaceEmploye();
      if (data?.aujourd_hui) setAujourdHui(data.aujourd_hui);
      setVehicules(Array.isArray(data?.vehicules) ? data.vehicules : []);
      setResas(Array.isArray(data?.reservations) ? data.reservations : []);
      setClients(Array.isArray(data?.clients) ? data.clients : []);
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
      const message = messageErreurEmploye(err, "Impossible de charger l’espace employé.");
      if (silencieux) notifier(message);
      else setErreurChargement(message);
    } finally {
      if (!silencieux) setChargement(false);
    }
  }, [navigate, notifier]);

  const chargerCalendrier = useCallback(async (moisCible) => {
    const y = moisCible.getFullYear();
    const m = moisCible.getMonth();
    const debut = iso(new Date(y, m, 1));
    const fin = iso(new Date(y, m + 1, 0));
    setCalendrier((c) => ({ ...c, chargement: true, erreur: "" }));
    try {
      const data = await fetchCalendrierEmploye({ debut, fin });
      setCalendrier({
        chargement: false,
        erreur: "",
        evenements: Array.isArray(data?.evenements) ? data.evenements : [],
      });
    } catch (err) {
      const statut = err?.response?.status;
      if (statut === 401) {
        setPret(false);
        navigate("/connexion", { replace: true });
        return;
      }
      setCalendrier({
        chargement: false,
        erreur: messageErreurEmploye(err, "Impossible de charger le calendrier."),
        evenements: [],
      });
    }
  }, [navigate]);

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
      if (!["employe", "administrateur"].includes(u?.role)) {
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

  useEffect(() => {
    if (!pret || vue !== "calendrier") return;
    chargerCalendrier(mois);
  }, [pret, vue, mois, chargerCalendrier]);

  const rafraichirApresMutation = useCallback(() => {
    chargerDonnees({ silencieux: true });
    if (vue === "calendrier") chargerCalendrier(mois);
  }, [chargerDonnees, chargerCalendrier, vue, mois]);

  // ----- Outils -----
  const veh = (id) => vehicules.find((v) => v.id === id);
  const vehiculeDe = (x) => veh(x.vehicule) || x.vehicule_details || {};
  const alertesDe = (v) => (Array.isArray(v?.alertes) ? v.alertes : []);
  const appliquerReservation = (reservation) => {
    if (!reservation?.id) return;
    setResas((l) => l.map((x) => (x.id === reservation.id ? reservation : x)));
  };
  const remplacerVehicule = (vehicule) => {
    if (!vehicule?.id) return;
    setVehicules((l) => l.map((v) => (v.id === vehicule.id ? vehicule : v)));
  };
  const remplacerClient = (client) => {
    if (!client?.id) return;
    setClients((l) => l.map((c) => (c.id === client.id ? client : c)));
  };
  const aller = (v) => { setVue(v); setMenu(false); setCloche(false); };
  const voirJour = (k) => { setJour(k); setMois(new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, 1)); aller("calendrier"); };
  const sortAvecAlerte = (x) => x.statut === "confirmee" && alertesDe(vehiculeDe(x)).length > 0;
  const correspond = (x) => {
    const v = vehiculeDe(x);
    const texte = [x.dossier, x.client, x.tel, v.nom, v.modele, v.plaque, v.matricule].filter(Boolean).join(" ").toLowerCase();
    return !recherche || texte.includes(recherche.toLowerCase());
  };

  // ----- Actions -----
  const confirmer = async (x) => {
    if (actionEnCours) return;
    setActionEnCours(true);
    try {
      const data = await confirmerReservation(x.id);
      if (data?.reservation) appliquerReservation(data.reservation);
      notifier(data?.message || `Réservation ${x.dossier} confirmée.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurEmploye(err, "Impossible de confirmer la réservation."));
    } finally {
      setActionEnCours(false);
    }
  };

  const refuser = async (x, motif) => {
    const data = await refuserReservation(x.id, motif);
    if (data?.reservation) appliquerReservation(data.reservation);
    setModale(null);
    notifier(data?.message || `Réservation ${x.dossier} refusée.`);
    rafraichirApresMutation();
  };

  const partir = async (x, payload) => {
    const data = await enregistrerDepart(x.id, payload);
    if (data?.reservation) appliquerReservation(data.reservation);
    setModale(null);
    notifier(data?.message || `Départ enregistré pour ${x.dossier}.`);
    rafraichirApresMutation();
  };

  const revenir = async (x, payload) => {
    const data = await enregistrerRetour(x.id, payload);
    if (data?.reservation) appliquerReservation(data.reservation);
    setModale(null);
    notifier(data?.message || `Retour enregistré pour ${x.dossier}.`);
    rafraichirApresMutation();
  };

  const entretenir = async (v) => {
    if (actionEnCours) return;
    setActionEnCours(true);
    try {
      const data = await entretenirVehicule(v.id);
      if (data?.vehicule) remplacerVehicule(data.vehicule);
      notifier(data?.message || `${nomVeh(v)} marqué comme entretenu.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurEmploye(err, "Impossible de marquer ce véhicule comme entretenu."));
    } finally {
      setActionEnCours(false);
    }
  };

  const enregistrerClient = async (data) => {
    if (modale?.client) {
      const reponse = await modifierClientEmploye(modale.client.id, data);
      if (reponse?.client) remplacerClient(reponse.client);
      setModale(null);
      notifier(reponse?.message || `Compte client de ${data.nom} mis à jour.`);
    } else {
      const reponse = await creerClientEmploye(data);
      if (reponse?.client) setClients((l) => [reponse.client, ...l]);
      setModale(null);
      notifier(reponse?.message || `Compte client créé pour ${data.nom}.`);
    }
    rafraichirApresMutation();
  };

  const basculerClient = async (c) => {
    if (actionEnCours) return;
    setActionEnCours(true);
    try {
      const reponse = await basculerClientEmploye(c.id);
      if (reponse?.client) remplacerClient(reponse.client);
      notifier(reponse?.message || `Compte client de ${c.nom} mis à jour.`);
      rafraichirApresMutation();
    } catch (err) {
      notifier(messageErreurEmploye(err, "Impossible de modifier ce compte client."));
    } finally {
      setActionEnCours(false);
    }
  };

  const clientsFiltres = clients
    .filter((c) => filtreClient === "Tous" || c.statut === filtreClient)
    .filter((c) => !recherche || [c.nom, c.email, c.tel, c.telephone].filter(Boolean).join(" ").toLowerCase().includes(recherche.toLowerCase()));

  // ----- Chiffres du jour -----
  const enAttente = resas.filter((x) => x.statut === "enattente");
  const sortiesJ = resas.filter((x) => x.debut === aujourdHui && ["confirmee", "encours", "terminee"].includes(x.statut));
  const aSortir = sortiesJ.filter((x) => x.statut === "confirmee");
  const retoursJ = resas.filter((x) => x.fin === aujourdHui && ["encours", "terminee"].includes(x.statut));
  const aRentrer = retoursJ.filter((x) => x.statut === "encours");
  const urgents = aSortir.filter(sortAvecAlerte);
  const alertesCloche = resas.filter(sortAvecAlerte).sort((a, b) => (a.debut > b.debut ? 1 : -1));
  const nbAlertes = vehicules.filter((v) => alertesDe(v).length > 0).length;

  // Une ligne de départ/retour du jour (page d'accueil)
  const ligne = (x, bouton) => {
    const v = vehiculeDe(x);
    return (
      <div className="d-ligne" key={x.id}>
        <div><b>{x.client}</b><p>{nomVeh(v)} · {plaqueVeh(v)}</p><p>{fd(x.debut)} → {fd(x.fin)}</p></div>
        {sortAvecAlerte(x) && <span className="d-badge s-annulee">Entretien</span>}
        {bouton}
      </div>
    );
  };

  // ================= VUE 1 : accueil =================
  const accueil = () => (
    <>
      {urgents.length > 0 && (
        <div className="d-carte d-bandeau">
          <Ico n="alerte" />
          <div><b>{urgents.length} véhicule(s) sortent aujourd’hui avec un besoin technique</b><p>{urgents.map((x) => nomVeh(vehiculeDe(x))).join(", ")}</p></div>
          <button className="btn btn-clair" onClick={() => voirJour(aujourdHui)}>Voir les détails</button>
        </div>
      )}
      <div className="d-kpis">
        <div className="d-carte d-kpi"><span>Réservations à confirmer</span><strong className="rouge">{enAttente.length}</strong></div>
        <div className="d-carte d-kpi"><span>Départs prévus aujourd’hui</span><strong>{sortiesJ.length}</strong><small>{aSortir.length} à enregistrer</small></div>
        <div className="d-carte d-kpi"><span>Retours prévus aujourd’hui</span><strong>{retoursJ.length}</strong><small>{aRentrer.length} à enregistrer</small></div>
        <div className="d-carte d-kpi"><span>Alertes entretien actives</span><strong>{nbAlertes}</strong><small>véhicules concernés</small></div>
      </div>
      <div className="d-duo">
        <div className="d-carte">
          <h2 className="d-titre-liste">Prochains départs du jour</h2>
          {aSortir.map((x) => ligne(x, <button className="btn btn-petit" disabled={actionEnCours} onClick={() => setModale({ type: "depart", id: x.id })}>Enregistrer le départ</button>))}
          {!aSortir.length && <p className="d-vide">Aucun départ à enregistrer.</p>}
        </div>
        <div className="d-carte">
          <h2 className="d-titre-liste">Retours attendus aujourd’hui</h2>
          {aRentrer.map((x) => ligne(x, <button className="btn btn-petit" disabled={actionEnCours} onClick={() => setModale({ type: "retour", id: x.id })}>Enregistrer le retour</button>))}
          {!aRentrer.length && <p className="d-vide">Aucun retour à enregistrer.</p>}
        </div>
      </div>
    </>
  );

  // ================= VUE 2 : confirmation des réservations =================
  const reservations = () => (
    <>
      <div className="d-filtres">
        {[["enattente", "En attente"], ["confirmees", "Confirmées"], ["annulee", "Refusées"]].map(([k, l]) => (
          <button key={k} className={filtre === k ? "actif" : ""} onClick={() => setFiltre(k)}>{l} ({resas.filter((x) => GROUPES[k].includes(x.statut)).length})</button>
        ))}
      </div>
      <div className="d-liste">
        {resas.filter((x) => GROUPES[filtre].includes(x.statut) && correspond(x)).map((x) => {
          const v = vehiculeDe(x), al = alertesDe(v), conflit = enConflit(resas, x);
          const ouvert = x.statut === "enattente" || x.statut === "confirmee";
          return (
            <article className="d-resa" key={x.id}>
              <div className="d-resa-info">
                <h3>{x.dossier} · {x.client}</h3>
                <p>{x.tel || "—"}</p>
                <p>{nomVeh(v)} ({plaqueVeh(v)}) · {fd(x.debut)} → {fd(x.fin)}</p>
                <p>Options : {Array.isArray(x.options) && x.options.length ? x.options.join(", ") : "aucune"} · <b>{dh(x.montant)}</b></p>
                {x.motif && <p>Motif du refus : {x.motif}</p>}
              </div>
              <div className="d-resa-fin">
                <span className={`d-badge s-${x.statut}`}>{x.statut_label || LIBELLES[x.statut] || x.statut}</span>
                {ouvert && <span className={`d-dispo${conflit || al.length ? " non" : ""}`}>{conflit ? "Conflit de dates" : al.length ? `Attention : ${al[0].type === "vidange" ? "vidange proche" : "besoin technique"}` : "Disponible"}</span>}
                {x.statut === "enattente" && (
                  <div className="d-actions">
                    <button className="btn btn-petit" disabled={conflit || actionEnCours} onClick={() => confirmer(x)}>Confirmer</button>
                    <button className="btn btn-ligne btn-petit" disabled={actionEnCours} onClick={() => setModale({ type: "refus", id: x.id })}>Refuser</button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
        {!resas.filter((x) => GROUPES[filtre].includes(x.statut) && correspond(x)).length && <p className="d-vide">Aucune réservation dans cette catégorie.</p>}
      </div>
    </>
  );

  // ================= VUE 3 : départs & retours =================
  const mouvements = () => {
    const dep = onglet === "departs";
    const liste = resas.filter((x) => x.statut === (dep ? "confirmee" : "encours") && correspond(x)).sort((a, b) => ((dep ? a.debut > b.debut : a.fin > b.fin) ? 1 : -1));
    return (
      <>
        <div className="d-filtres">
          <button className={dep ? "actif" : ""} onClick={() => setOnglet("departs")}>Départs (Check-out) · {resas.filter((x) => x.statut === "confirmee").length}</button>
          <button className={dep ? "" : "actif"} onClick={() => setOnglet("retours")}>Retours (Check-in) · {resas.filter((x) => x.statut === "encours").length}</button>
        </div>
        <div className="d-liste">
          {liste.map((x) => {
            const v = vehiculeDe(x), d = dep ? x.debut : x.fin, retard = !dep && d < aujourdHui;
            return (
              <article className="d-resa" key={x.id}>
                <div className="d-resa-info">
                  <h3>{x.dossier} · {x.client}</h3>
                  <p>{nomVeh(v)} ({plaqueVeh(v)}) · {Number(v.km ?? v.kilometrage ?? 0).toLocaleString("fr-FR")} km</p>
                  <p>{fd(x.debut)} → {fd(x.fin)} · {x.tel || "—"}</p>
                  {dep && <Alertes liste={alertesDe(v)} />}
                </div>
                <div className="d-resa-fin">
                  <span className={`d-badge ${d === aujourdHui ? "s-encours" : retard ? "s-annulee" : "s-confirmee"}`}>{d === aujourdHui ? "Aujourd’hui" : retard ? "En retard" : fd(d)}</span>
                  <button className="btn" disabled={actionEnCours} onClick={() => setModale({ type: dep ? "depart" : "retour", id: x.id })}>Enregistrer le {dep ? "départ" : "retour"}</button>
                </div>
              </article>
            );
          })}
          {!liste.length && <p className="d-vide">Aucun {dep ? "départ" : "retour"} à enregistrer.</p>}
        </div>
      </>
    );
  };

  // ================= VUE 4 : calendrier & flotte =================
  const calendrierVue = () => {
    const y = mois.getFullYear(), m = mois.getMonth();
    const decal = (new Date(y, m, 1).getDay() + 6) % 7, nb = new Date(y, m + 1, 0).getDate();
    const parDate = {};
    for (const e of calendrier.evenements) {
      const reservation = resas.find((r) => r.id === e.reservation_id) || e.reservation;
      if (!reservation) continue;
      if (!parDate[e.date]) parDate[e.date] = [];
      parDate[e.date].push({ ...e, x: reservation });
    }
    const evJour = parDate[jour] || [];
    const sorties = evJour.filter((e) => e.type === "sortie");
    const retours = evJour.filter((e) => e.type === "retour");
    const bloc = (e) => {
      const vComplet = veh(e.x.vehicule);
      const v = vComplet || e.x.vehicule_details || {};
      const al = e.type === "sortie" && e.x.statut === "confirmee" ? alertesDe(v) : [];
      return (
        <div className="d-bloc" key={e.id || `${e.type}-${e.x.id}`}>
          <b>{nomVeh(v)}</b> <span>· {plaqueVeh(v)}</span>
          <p>{e.x.client} · {e.x.dossier}</p>
          <Alertes liste={al} />
          {al.length > 0 && vComplet && <button className="btn btn-petit" disabled={actionEnCours} onClick={() => entretenir(vComplet)}>Marquer comme entretenu</button>}
        </div>
      );
    };
    return (
      <>
        <div className="d-legende">
          <span><i style={{ background: "var(--rouge)" }} />Véhicules qui vont sortir / être loués</span>
          <span><i style={{ background: "var(--charbon)" }} />Véhicules de retour</span>
          <span className="rouge"><Ico n="alerte" /> Alerte technique avant la sortie</span>
        </div>
        {calendrier.chargement && <p className="d-vide" role="status">Chargement du calendrier…</p>}
        {calendrier.erreur && (
          <div className="d-erreur" role="alert">
            {calendrier.erreur}{" "}
            <button type="button" className="btn btn-petit" onClick={() => chargerCalendrier(mois)}>Réessayer</button>
          </div>
        )}
        <div className="d-cal-zone">
          <div className="d-carte">
            <div className="d-cal-tete">
              <h2 className="d-titre-liste">{mois.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</h2>
              <button className="btn btn-ligne btn-petit" onClick={() => setMois(new Date(y, m - 1, 1))} aria-label="Mois précédent">‹</button>
              <button className="btn btn-ligne btn-petit" onClick={() => { setJour(aujourdHui); setMois(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); }}>Aujourd’hui</button>
              <button className="btn btn-ligne btn-petit" onClick={() => setMois(new Date(y, m + 1, 1))} aria-label="Mois suivant">›</button>
            </div>
            <div className="d-cal">
              {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((j) => <b className="d-jn" key={j}>{j}</b>)}
              {Array.from({ length: decal }, (_, i) => <span key={"v" + i} />)}
              {Array.from({ length: nb }, (_, i) => {
                const k = iso(new Date(y, m, i + 1)), evs = parDate[k] || [];
                return (
                  <button key={k} className={`d-jour${k === aujourdHui ? " auj" : ""}${k === jour ? " sel" : ""}`} onClick={() => setJour(k)}>
                    <b>{i + 1}</b>
                    {evs.slice(0, 2).map((e) => (
                      <span key={e.id || `${e.type}-${e.x.id}`} className={`d-ev ${e.type}`}>
                        {e.type === "sortie" && sortAvecAlerte(e.x) && <Ico n="alerte" />}{nomVeh(vehiculeDe(e.x))}
                      </span>
                    ))}
                    {evs.length > 2 && <small>+{evs.length - 2}</small>}
                  </button>
                );
              })}
            </div>
          </div>
          <aside className="d-carte d-panneau">
            <h2 className="d-titre-liste">{new Date(jour + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</h2>
            <h3>Départs ({sorties.length})</h3>
            {sorties.map(bloc)}{!sorties.length && <p className="d-vide">Aucun départ.</p>}
            <h3>Retours ({retours.length})</h3>
            {retours.map(bloc)}{!retours.length && <p className="d-vide">Aucun retour.</p>}
          </aside>
        </div>
      </>
    );
  };

  // ================= VUE 5 : comptes clients =================
  const comptes = () => (
    <>
      <div className="d-comptes-barre">
        <div className="d-filtres">
          {[["Tous", "Tous les comptes"], ["Actif", "Actifs"], ["Inactif", "Inactifs"]].map(([k, l]) => (
            <button key={k} className={filtreClient === k ? "actif" : ""} onClick={() => setFiltreClient(k)}>
              {l} ({k === "Tous" ? clients.length : clients.filter((c) => c.statut === k).length})
            </button>
          ))}
        </div>
        <button className="btn btn-petit" disabled={actionEnCours} onClick={() => setModale({ type: "client", client: null })}>Créer un compte client</button>
      </div>
      <div className="d-liste">
        {clientsFiltres.map((c) => (
          <article className="d-resa" key={c.id}>
            <div className="d-resa-info">
              <h3>{c.nom}</h3>
              <p>{c.email}</p>
              <p>{c.tel || c.telephone || "—"} · Compte créé le {fd(c.cree)}</p>
            </div>
            <div className="d-resa-fin">
              <span className={`d-badge ${c.statut === "Actif" ? "s-confirmee" : "s-enattente"}`}>{c.statut || (c.actif ? "Actif" : "Inactif")}</span>
              <span className="d-dispo">Client</span>
              <div className="d-actions">
                <button className="btn btn-ligne btn-petit" disabled={actionEnCours} onClick={() => setModale({ type: "client", client: c })}>Modifier</button>
                <button className="btn btn-ligne btn-petit" disabled={actionEnCours} onClick={() => basculerClient(c)}>{(c.statut || (c.actif ? "Actif" : "Inactif")) === "Actif" ? "Désactiver" : "Activer"}</button>
              </div>
            </div>
          </article>
        ))}
        {!clientsFiltres.length && <p className="d-vide">Aucun compte client ne correspond à cette recherche.</p>}
      </div>
    </>
  );

  if (!pret || (chargement && !erreurChargement)) {
    return <div className={`dash${reduit ? " reduit" : ""}`}><div className="d-chargement" role="status">Chargement de l’espace employé…</div></div>;
  }

  if (erreurChargement) {
    return (
      <div className="dash">
        <div className="d-erreur-page" role="alert">
          <p>{erreurChargement}</p>
          <button type="button" className="btn" onClick={() => chargerDonnees()}>Réessayer</button>
        </div>
      </div>
    );
  }

  const VUES = { accueil, reservations, mouvements, calendrier: calendrierVue, comptes };
  const x = modale && (modale.type === "refus" || modale.type === "depart" || modale.type === "retour") ? resas.find((z) => z.id === modale.id) : null;
  const vehiculeModale = x ? vehiculeDe(x) : null;
  const profil = utilisateur || {};
  const roleProfil = profil.role === "administrateur" ? "Administrateur" : "Agent de location";

  return (
    <div className={`dash${reduit ? " reduit" : ""}`}>
      <aside className={`d-side${menu ? " ouvert" : ""}`}>
        <button type="button" className="d-collapse" onClick={() => setReduit(r=>!r)} aria-label="Réduire le menu" title="Réduire">{reduit ? "»" : "«"}</button>
        <a className="d-logo" href="#">SMC <b>CAR</b></a>
        <nav>
          {Object.keys(TITRES).map((k) => (
            <button key={k} className={vue === k ? "actif" : ""} onClick={() => aller(k)}>
              {TITRES[k]}{k === "reservations" && enAttente.length > 0 && <span className="d-n">{enAttente.length}</span>}
            </button>
          ))}
        </nav>
        <div className="d-bas">
          <div className="d-profil">
            <span>{initialesDe(profil.nom)}</span>
            <div><b>{profil.nom || "Utilisateur"}</b><small>{roleProfil}</small></div>
          </div>
          <button
            type="button"
            className="d-deconnexion"
            onClick={() => { setMenu(false); logout(); navigate("/connexion", { replace: true }); }}
          >
            <Icon name="logout" width="17" height="17" /> Se déconnecter
          </button>
        </div>
      </aside>

      <div className="d-main">
        <header className="d-haut">
          <button className="d-burger" onClick={() => setMenu(!menu)} aria-label="Menu"><Ico n="menu" /></button>
          <h1>{TITRES[vue]}</h1>
          <input type="search" placeholder="Client, contrat ou plaque…" value={recherche}
            onChange={(e) => { setRecherche(e.target.value); if (e.target.value && (vue === "accueil" || vue === "calendrier")) setVue("reservations"); }} />
          <div className="d-cloche">
            <button onClick={() => setCloche(!cloche)} aria-label="Alertes d’entretien"><Ico n="cloche" />{alertesCloche.length > 0 && <i>{alertesCloche.length}</i>}</button>
            {cloche && (
              <ul>
                {alertesCloche.map((r) => {
                  const v = vehiculeDe(r);
                  const alerte = alertesDe(v)[0];
                  return (
                    <li key={r.id} className={r.debut === aujourdHui ? "nl" : ""}>
                      <b>{nomVeh(v)}</b> sort le {fd(r.debut)}<br />{alerte?.texte}<br />
                      <button className="lien-n" onClick={() => voirJour(r.debut)}>Voir au calendrier</button>
                    </li>
                  );
                })}
                {!alertesCloche.length && <li>Aucune alerte avant sortie.</li>}
              </ul>
            )}
          </div>
        </header>
        <main className="d-contenu" key={vue}>{VUES[vue]()}</main>
      </div>

      {modale?.type === "refus" && x && <Modale titre={`Refuser ${x.dossier}`} fermer={() => setModale(null)}><FormRefus valider={(motif) => refuser(x, motif)} /></Modale>}
      {modale?.type === "depart" && x && <Modale titre={`Fiche de départ · ${nomVeh(vehiculeModale)}`} fermer={() => setModale(null)}><FormDepart v={vehiculeModale} valider={(payload) => partir(x, payload)} /></Modale>}
      {modale?.type === "retour" && x && <Modale titre={`Fiche de retour · ${nomVeh(vehiculeModale)}`} fermer={() => setModale(null)}><FormRetour v={vehiculeModale} x={x} valider={(payload) => revenir(x, payload)} /></Modale>}
      {modale?.type === "client" && (
        <Modale titre={modale.client ? "Modifier le compte client" : "Créer un compte client"} fermer={() => setModale(null)}>
          <FormClient initial={modale.client} clients={clients} enregistrer={enregistrerClient} />
        </Modale>
      )}
      {toast && <div className="d-toast" role="status">{toast}</div>}
    </div>
  );
}
