import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import CarImage from "../components/CarImage.jsx";
import { Icon } from "../components/Icon.jsx";
import { espacePourRole, fetchMe, getToken, getUtilisateur } from "../api/auth.js";
import { creerReservation, messageErreurClient } from "../api/espaceClient.js";
import { fetchVehicule, messageErreurApi } from "../api/vehicules.js";
import { boiteLabel, carburantLabel, estDisponible, etatLabel, typeVoitureLabel } from "../data/vehicules.js";
import "./checkout.css";

const MS = 864e5;

const AGENCES = [
  "Casablanca Centre",
  "Casablanca Aéroport",
  "Rabat Agdal",
  "Marrakech Guéliz",
  "Tanger Malabata",
  "Agadir Founty",
];

const ROLE_LABELS = {
  administrateur: "administrateur",
  employe: "employé",
  client: "client",
};

const isoJour = (d) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const j = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${j}`;
};

const aujourdHui = () => isoJour(new Date());

const dansJours = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoJour(d);
};

const estDateIso = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && !Number.isNaN(new Date(`${v}T00:00:00`).getTime());

const ajouterJours = (iso, n) => {
  const [y, m, j] = iso.split("-").map(Number);
  const d = new Date(y, m - 1, j);
  d.setDate(d.getDate() + n);
  return isoJour(d);
};

const joursEntre = (debut, fin) => {
  if (!estDateIso(debut) || !estDateIso(fin)) return 0;
  const a = new Date(`${debut}T00:00:00`);
  const b = new Date(`${fin}T00:00:00`);
  return Math.max(0, Math.round((b - a) / MS));
};

const dateFr = (iso) => {
  if (!estDateIso(iso)) return "—";
  const [y, m, j] = iso.split("-").map(Number);
  return new Date(y, m - 1, j).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
};

const mad = (n) => `${Math.round(Number(n) || 0).toLocaleString("fr-FR")} DH`;

const formatCarte = (valeur) =>
  String(valeur || "")
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();

const formatExpiration = (valeur) =>
  String(valeur || "")
    .replace(/\D/g, "")
    .slice(0, 4)
    .replace(/^(\d{2})(\d)/, "$1/$2");

const ErreurChamp = ({ id, children }) =>
  children ? (
    <p className="co-champ-erreur" id={id} role="alert">
      {children}
    </p>
  ) : null;

export default function Reserver() {
  const { vehiculeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  /* ---------- Session : seuls les clients peuvent réserver ---------- */
  const [phase, setPhase] = useState("verif"); // "verif" | "ok" | "role"
  const [utilisateur, setUtilisateur] = useState(() => getUtilisateur());

  useEffect(() => {
    let actif = true;
    const retour = encodeURIComponent(location.pathname + location.search);

    const verifierSession = async () => {
      let u = getUtilisateur();
      if (!u) {
        if (!getToken()) {
          navigate(`/connexion?redirect=${retour}`, { replace: true });
          return;
        }
        try {
          u = await fetchMe();
        } catch {
          if (actif) navigate(`/connexion?redirect=${retour}`, { replace: true });
          return;
        }
      }
      if (!actif) return;
      setUtilisateur(u);
      setPhase(u?.role === "client" ? "ok" : "role");
    };

    verifierSession();
    return () => {
      actif = false;
    };
  }, [navigate, location.pathname, location.search]);

  /* ---------- Véhicule ---------- */
  const [vehicule, setVehicule] = useState(null);
  const [chargementVehicule, setChargementVehicule] = useState(true);
  const [erreurVehicule, setErreurVehicule] = useState("");
  const [introuvable, setIntrouvable] = useState(false);
  const [recharger, setRecharger] = useState(0);

  useEffect(() => {
    let actif = true;

    fetchVehicule(vehiculeId)
      .then((v) => {
        if (actif) setVehicule(v);
      })
      .catch((e) => {
        if (!actif) return;
        if (e?.response?.status === 404) setIntrouvable(true);
        else setErreurVehicule(messageErreurApi(e, "Impossible de charger ce véhicule depuis le serveur."));
      })
      .finally(() => {
        if (actif) setChargementVehicule(false);
      });

    return () => {
      actif = false;
    };
  }, [vehiculeId, recharger]);

  useEffect(() => {
    document.title = vehicule
      ? `Réserver ${vehicule.modele} — SMC CAR`
      : "Réservation — SMC CAR";
  }, [vehicule]);

  /* ---------- Formulaire de réservation et paiement ---------- */
  const params = new URLSearchParams(location.search);
  const [debut, setDebut] = useState(() => {
    const q = params.get("debut");
    return estDateIso(q) && q >= aujourdHui() ? q : dansJours(1);
  });
  const [fin, setFin] = useState(() => {
    const qDebut = params.get("debut");
    const debutPropose = estDateIso(qDebut) && qDebut >= aujourdHui() ? qDebut : dansJours(1);
    const qFin = params.get("fin");
    return estDateIso(qFin) && qFin > debutPropose ? qFin : ajouterJours(debutPropose, 2);
  });
  const [lieu, setLieu] = useState(AGENCES[0]);
  const [methode, setMethode] = useState("carte"); // "carte" | "agence"
  const [carte, setCarte] = useState({ titulaire: "", numero: "", expiration: "", cvv: "" });
  const [erreurs, setErreurs] = useState({});
  const [erreurApi, setErreurApi] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const envoiRef = useRef(false);

  const dateMin = aujourdHui();
  const minFin = estDateIso(debut) && debut >= dateMin ? ajouterJours(debut, 1) : dateMin;
  const nbJours = joursEntre(debut, fin);
  const prixJour = Number(vehicule?.prix_jour) || 0;
  const total = nbJours * prixJour;
  const caution = Number(vehicule?.caution) || 0;
  const disponible = Boolean(vehicule && estDisponible(vehicule));

  const changerDebut = (valeur) => {
    setDebut(valeur);
    setErreurApi("");
    if (erreurs.debut) setErreurs((e) => ({ ...e, debut: undefined }));
    if (erreurs.fin) setErreurs((e) => ({ ...e, fin: undefined }));
    if (estDateIso(valeur) && estDateIso(fin) && fin <= valeur) {
      setFin(ajouterJours(valeur, 2));
    }
  };

  const changerFin = (valeur) => {
    setFin(valeur);
    setErreurApi("");
    if (erreurs.fin) setErreurs((e) => ({ ...e, fin: undefined }));
  };

  const majCarte = (champ, valeur) => {
    setCarte((c) => ({ ...c, [champ]: valeur }));
    if (erreurs[champ]) setErreurs((e) => ({ ...e, [champ]: undefined }));
    if (erreurApi) setErreurApi("");
  };

  const soumettre = async (ev) => {
    ev.preventDefault();
    if (envoiRef.current) return;
    setErreurApi("");

    const err = {};
    if (!estDateIso(debut)) err.debut = "Choisissez une date de début valide.";
    else if (debut < dateMin) err.debut = "La date de début ne peut pas être dans le passé.";

    if (!estDateIso(fin)) err.fin = "Choisissez une date de fin valide.";
    else if (estDateIso(debut) && fin <= debut) err.fin = "La date de fin doit être postérieure à la date de début.";

    if (!lieu.trim()) err.lieu = "Choisissez un lieu de prise en charge.";

    if (methode === "carte") {
      if (carte.titulaire.trim().length < 3) err.titulaire = "Indiquez le nom inscrit sur la carte.";
      if (!/^\d{16}$/.test(carte.numero.replace(/\s+/g, ""))) {
        err.numero = "Le numéro de carte doit comporter 16 chiffres.";
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(carte.expiration.trim())) {
        err.expiration = "Format attendu : MM/AA.";
      } else {
        const [mm, aa] = carte.expiration.trim().split("/").map(Number);
        const finValidite = new Date(2000 + aa, mm, 0, 23, 59, 59);
        if (finValidite < new Date()) err.expiration = "Cette carte est expirée.";
      }
      if (!/^\d{3,4}$/.test(carte.cvv.trim())) err.cvv = "CVV invalide (3 chiffres).";
    }

    setErreurs(err);
    if (Object.keys(err).length > 0) return;
    if (!vehicule || !utilisateur?.id) return;
    if (!disponible) {
      setErreurApi("Ce véhicule n’est actuellement pas disponible à la réservation.");
      return;
    }

    envoiRef.current = true;
    setEnvoi(true);
    try {
      const data = await creerReservation(utilisateur.id, {
        vehicule_id: vehicule.id,
        date_debut: debut,
        date_fin_prevue: fin,
        lieu: lieu.trim(),
      });
      const r = data?.reservation;
      const nomVehicule = `${vehicule.marque ? `${vehicule.marque} ` : ""}${vehicule.modele}`.trim();
      navigate(`/client/${utilisateur.id}`, {
        replace: true,
        state: {
          onglet: "reservations",
          nouvelleReservation: r?.id || null,
          toast: r
            ? `Réservation ${r.id} créée : ${nomVehicule} du ${dateFr(r.date_debut || debut)} au ${dateFr(
                r.date_fin_prevue || fin,
              )}. En attente de confirmation.`
            : "Réservation créée. Elle est en attente de confirmation.",
        },
      });
    } catch (e) {
      if (e?.response?.status === 401) {
        navigate(`/connexion?redirect=${encodeURIComponent(location.pathname + location.search)}`, {
          replace: true,
        });
        return;
      }
      setErreurApi(messageErreurClient(e, "Impossible de créer la réservation."));
      envoiRef.current = false;
      setEnvoi(false);
    }
  };

  /* ---------- Rendu ---------- */
  const enTete = (
    <div className="co-entete">
      <p className="fl-eyebrow">
        <Icon name="shield" width="16" height="16" /> Paiement sécurisé
      </p>
      <h1>
        Finalisez <em>votre réservation.</em>
      </h1>
      <p>
        Vérifiez votre véhicule, choisissez vos dates puis confirmez : votre réservation est enregistrée immédiatement
        dans votre espace client, en attente de confirmation par l’agence.
      </p>
      <ol className="co-etapes" aria-label="Étapes de la réservation">
        <li className="actif">
          <span>1</span> Véhicule
        </li>
        <li className="actif">
          <span>2</span> Dates
        </li>
        <li className="actif">
          <span>3</span> Paiement
        </li>
        <li>
          <span>4</span> Confirmation
        </li>
      </ol>
    </div>
  );

  if (phase === "verif") {
    return (
      <div className="page page-voitures co-page">
        <Header />
        <main className="co-main">
          <section className="co-etat" role="status" aria-live="polite">
            <span className="co-chargement" aria-hidden="true" />
            <h1>Vérification de votre session…</h1>
            <p>Préparation de votre espace de réservation.</p>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  if (phase === "role") {
    const role = ROLE_LABELS[utilisateur?.role] || utilisateur?.role || "utilisateur";
    return (
      <div className="page page-voitures co-page">
        <Header />
        <main className="co-main">
          <section className="co-etat" role="status">
            <span className="co-etat-icone">
              <Icon name="lock" width="26" height="26" />
            </span>
            <p className="fl-eyebrow">Accès réservé aux clients</p>
            <h1>
              Réservez depuis <em>un compte client.</em>
            </h1>
            <p>
              Votre compte {role} ne permet pas de réserver un véhicule depuis cette page. Les réservations en ligne
              sont réservées aux clients ; employés et administrateurs passent par leur espace de gestion.
            </p>
            <div className="co-etat-actions">
              <Link to={espacePourRole(utilisateur)} className="btn">
                Accéder à mon espace <Icon name="arrow" width="18" height="18" />
              </Link>
              <Link to="/voitures" className="btn ghost">
                Retour aux voitures
              </Link>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    );
  }

  let contenu;

  if (chargementVehicule) {
    contenu = (
      <section className="co-etat" role="status" aria-live="polite">
        <span className="co-chargement" aria-hidden="true" />
        <h1>Chargement du véhicule…</h1>
        <p>Récupération des informations depuis la base de données.</p>
      </section>
    );
  } else if (erreurVehicule) {
    contenu = (
      <section className="co-etat" role="alert">
        <span className="co-etat-icone">
          <Icon name="car" width="26" height="26" />
        </span>
        <h1>Impossible de charger le véhicule</h1>
        <p>{erreurVehicule}</p>
        <div className="co-etat-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              setVehicule(null);
              setErreurVehicule("");
              setIntrouvable(false);
              setChargementVehicule(true);
              setRecharger((n) => n + 1);
            }}
          >
            Réessayer
          </button>
          <Link to="/voitures" className="btn ghost">
            Retour à la flotte
          </Link>
        </div>
      </section>
    );
  } else if (introuvable || !vehicule) {
    contenu = (
      <section className="co-etat">
        <span className="co-etat-icone">
          <Icon name="car" width="26" height="26" />
        </span>
        <p className="fl-eyebrow">Erreur 404</p>
        <h1>Véhicule introuvable</h1>
        <p>Ce véhicule n’existe pas ou n’est plus disponible dans notre flotte.</p>
        <div className="co-etat-actions">
          <Link to="/voitures" className="btn">
            <Icon name="back" width="18" height="18" /> Retour à la flotte
          </Link>
        </div>
      </section>
    );
  } else {
    const v = vehicule;
    const nomVehicule = `${v.marque ? `${v.marque} ` : ""}${v.modele}`.trim();

    contenu = (
      <>
        {enTete}

        <form className="co-grid" onSubmit={soumettre} noValidate>
          <div className="co-col">
            {/* 1. Véhicule */}
            <section className="co-bloc" aria-labelledby="co-titre-vehicule">
              <div className="co-bloc-tete">
                <span className="co-num" aria-hidden="true">
                  1
                </span>
                <div>
                  <h2 id="co-titre-vehicule">Votre véhicule</h2>
                  <p>Vérifiez qu’il s’agit bien du modèle choisi.</p>
                </div>
              </div>

              <div className="co-vehicule">
                <div className="co-vehicule-visuel">
                  <CarImage src={v.image_url} alt={nomVehicule} />
                </div>
                <div className="co-vehicule-infos">
                  <p className="co-surtitre">{[v.marque, v.categorie].filter(Boolean).join(" · ") || "Notre flotte"}</p>
                  <h3>{v.modele}</h3>
                  <p className="co-vehicule-meta">
                    <span>{typeVoitureLabel(v)}</span>
                    <span>{carburantLabel(v)}</span>
                    <span>{boiteLabel(v)}</span>
                    {v.matricule && <span>Plaque {v.matricule}</span>}
                  </p>
                  <div className="co-vehicule-pied">
                    <span className="co-prix">
                      <strong>{mad(prixJour)}</strong> / jour
                    </span>
                    <Link to={`/voitures/${v.id}`} className="co-lien">
                      Voir la fiche du véhicule
                    </Link>
                  </div>
                </div>
              </div>

              {!disponible && (
                <p className="co-alerte-vehicule" role="alert">
                  <Icon name="close" width="17" height="17" /> Ce véhicule est actuellement {etatLabel(v.etat).toLowerCase()} :
                  il ne peut pas être réservé.
                </p>
              )}
            </section>

            {/* 2. Dates et agence */}
            <section className="co-bloc" aria-labelledby="co-titre-dates">
              <div className="co-bloc-tete">
                <span className="co-num" aria-hidden="true">
                  2
                </span>
                <div>
                  <h2 id="co-titre-dates">Dates et agence</h2>
                  <p>Le montant est calculé automatiquement : jours × prix par jour.</p>
                </div>
              </div>

              <div className="co-champs">
                <div className="co-champ co-champ--large">
                  <label htmlFor="lieu">Lieu de prise en charge</label>
                  <select
                    id="lieu"
                    name="lieu"
                    value={lieu}
                    onChange={(e) => {
                      setLieu(e.target.value);
                      if (erreurs.lieu) setErreurs((er) => ({ ...er, lieu: undefined }));
                    }}
                    aria-invalid={Boolean(erreurs.lieu)}
                    aria-describedby={erreurs.lieu ? "err-lieu" : undefined}
                  >
                    {AGENCES.map((agence) => (
                      <option key={agence} value={agence}>
                        {agence}
                      </option>
                    ))}
                  </select>
                  <ErreurChamp id="err-lieu">{erreurs.lieu}</ErreurChamp>
                </div>

                <div className="co-champ">
                  <label htmlFor="date_debut">Date de départ</label>
                  <input
                    id="date_debut"
                    name="date_debut"
                    type="date"
                    min={dateMin}
                    value={debut}
                    onChange={(e) => changerDebut(e.target.value)}
                    aria-invalid={Boolean(erreurs.debut)}
                    aria-describedby={erreurs.debut ? "err-debut" : undefined}
                    required
                  />
                  <ErreurChamp id="err-debut">{erreurs.debut}</ErreurChamp>
                </div>

                <div className="co-champ">
                  <label htmlFor="date_fin_prevue">Date de retour</label>
                  <input
                    id="date_fin_prevue"
                    name="date_fin_prevue"
                    type="date"
                    min={minFin}
                    value={fin}
                    onChange={(e) => changerFin(e.target.value)}
                    aria-invalid={Boolean(erreurs.fin)}
                    aria-describedby={erreurs.fin ? "err-fin" : undefined}
                    required
                  />
                  <ErreurChamp id="err-fin">{erreurs.fin}</ErreurChamp>
                </div>
              </div>

              <p className="co-aide" role="status">
                {nbJours > 0
                  ? `${nbJours} jour${nbJours > 1 ? "s" : ""} de location · du ${dateFr(debut)} au ${dateFr(fin)}.`
                  : "Choisissez une date de retour postérieure à la date de départ."}
              </p>
            </section>

            {/* 3. Paiement */}
            <section className="co-bloc" aria-labelledby="co-titre-paiement">
              <div className="co-bloc-tete">
                <span className="co-num" aria-hidden="true">
                  3
                </span>
                <div>
                  <h2 id="co-titre-paiement">Paiement</h2>
                  <p>Choisissez votre moyen de règlement pour finaliser la réservation.</p>
                </div>
              </div>

              <fieldset className="co-methodes">
                <legend>Moyen de paiement</legend>
                <label className={`co-methode ${methode === "carte" ? "actif" : ""}`}>
                  <input
                    type="radio"
                    name="methode_paiement"
                    value="carte"
                    checked={methode === "carte"}
                    onChange={() => {
                      setMethode("carte");
                      setErreurApi("");
                    }}
                  />
                  <strong>
                    <Icon name="shield" width="16" height="16" /> Carte bancaire
                  </strong>
                  <small>Visa, Mastercard — paiement en ligne</small>
                </label>
                <label className={`co-methode ${methode === "agence" ? "actif" : ""}`}>
                  <input
                    type="radio"
                    name="methode_paiement"
                    value="agence"
                    checked={methode === "agence"}
                    onChange={() => {
                      setMethode("agence");
                      setErreurApi("");
                    }}
                  />
                  <strong>
                    <Icon name="pin" width="16" height="16" /> À l’agence
                  </strong>
                  <small>Règlement au retrait du véhicule</small>
                </label>
              </fieldset>

              {methode === "carte" && (
                <div className="co-champs">
                  <div className="co-champ co-champ--large">
                    <label htmlFor="titulaire">Titulaire de la carte</label>
                    <input
                      id="titulaire"
                      name="titulaire"
                      type="text"
                      autoComplete="cc-name"
                      placeholder="Prénom Nom"
                      value={carte.titulaire}
                      onChange={(e) => majCarte("titulaire", e.target.value)}
                      aria-invalid={Boolean(erreurs.titulaire)}
                      aria-describedby={erreurs.titulaire ? "err-titulaire" : undefined}
                    />
                    <ErreurChamp id="err-titulaire">{erreurs.titulaire}</ErreurChamp>
                  </div>

                  <div className="co-champ co-champ--large">
                    <label htmlFor="numero_carte">Numéro de carte</label>
                    <input
                      id="numero_carte"
                      name="numero_carte"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="1234 5678 9012 3456"
                      maxLength={19}
                      value={carte.numero}
                      onChange={(e) => majCarte("numero", formatCarte(e.target.value))}
                      aria-invalid={Boolean(erreurs.numero)}
                      aria-describedby={erreurs.numero ? "err-numero" : undefined}
                    />
                    <ErreurChamp id="err-numero">{erreurs.numero}</ErreurChamp>
                  </div>

                  <div className="co-champ">
                    <label htmlFor="expiration">Date d’expiration</label>
                    <input
                      id="expiration"
                      name="expiration"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder="MM/AA"
                      maxLength={5}
                      value={carte.expiration}
                      onChange={(e) => majCarte("expiration", formatExpiration(e.target.value))}
                      aria-invalid={Boolean(erreurs.expiration)}
                      aria-describedby={erreurs.expiration ? "err-expiration" : undefined}
                    />
                    <ErreurChamp id="err-expiration">{erreurs.expiration}</ErreurChamp>
                  </div>

                  <div className="co-champ">
                    <label htmlFor="cvv">CVV</label>
                    <input
                      id="cvv"
                      name="cvv"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder="123"
                      maxLength={4}
                      value={carte.cvv}
                      onChange={(e) => majCarte("cvv", e.target.value.replace(/\D/g, "").slice(0, 4))}
                      aria-invalid={Boolean(erreurs.cvv)}
                      aria-describedby={erreurs.cvv ? "err-cvv" : undefined}
                    />
                    <ErreurChamp id="err-cvv">{erreurs.cvv}</ErreurChamp>
                  </div>
                </div>
              )}

              <p className="co-note">
                <Icon name="lock" width="17" height="17" />
                <span>
                  Paiement de démonstration : aucun montant n’est réellement débité. Votre réservation est enregistrée
                  dans votre espace client et reste en attente de confirmation par l’agence.
                </span>
              </p>
            </section>
          </div>

          {/* Récapitulatif */}
          <aside className="co-recap" aria-label="Récapitulatif de la réservation">
            <div className="co-recap-tete">
              <h2>Récapitulatif</h2>
              <span>
                <Icon name="shield" width="13" height="13" /> Sécurisé
              </span>
            </div>

            <div className="co-recap-vehicule">
              <div className="co-recap-vehicule-visuel">
                <CarImage src={v.image_url} alt={nomVehicule} />
              </div>
              <div>
                <strong>{nomVehicule}</strong>
                <small>
                  {[v.categorie, v.matricule].filter(Boolean).join(" · ") || "Véhicule de location"}
                </small>
              </div>
            </div>

            <dl className="co-recap-lignes">
              <div>
                <dt>Départ</dt>
                <dd>{dateFr(debut)}</dd>
              </div>
              <div>
                <dt>Retour</dt>
                <dd>{dateFr(fin)}</dd>
              </div>
              <div>
                <dt>Durée</dt>
                <dd>
                  {nbJours} jour{nbJours > 1 ? "s" : ""}
                </dd>
              </div>
              <div>
                <dt>Prix / jour</dt>
                <dd>{mad(prixJour)}</dd>
              </div>
              <div>
                <dt>Agence</dt>
                <dd>{lieu}</dd>
              </div>
            </dl>

            <div className="co-recap-total" aria-live="polite">
              <span>Total à payer</span>
              <strong>{mad(total)}</strong>
            </div>

            {caution > 0 && (
              <p className="co-aide">
                Caution demandée à l’agence : {mad(caution)} (non débitée, restituée au retour du véhicule).
              </p>
            )}

            {erreurApi && (
              <p className="co-erreur" role="alert">
                <Icon name="close" width="17" height="17" /> {erreurApi}
              </p>
            )}

            <button type="submit" className="btn co-submit" disabled={envoi || !disponible}>
              <Icon name="lock" width="18" height="18" />
              {envoi
                ? "Enregistrement en cours…"
                : methode === "carte"
                  ? `Confirmer et payer ${mad(total)}`
                  : `Confirmer la réservation${nbJours > 0 ? ` · ${mad(total)}` : ""}`}
            </button>

            <ul className="co-inclus">
              <li>
                <Icon name="check" width="15" height="15" /> Assurance et entretien inclus
              </li>
              <li>
                <Icon name="check" width="15" height="15" /> Annulation gratuite avant le départ
              </li>
              <li>
                <Icon name="check" width="15" height="15" /> Suivi de la réservation dans votre espace client
              </li>
            </ul>
          </aside>
        </form>
      </>
    );
  }

  return (
    <div className="page page-voitures co-page">
      <Header />
      <main className="co-main">
        <nav className="co-fil" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link>
          <span aria-hidden="true">/</span>
          <Link to="/voitures">Nos voitures</Link>
          {vehicule && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={`/voitures/${vehicule.id}`}>{vehicule.modele}</Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page">Réservation</span>
        </nav>
        {contenu}
      </main>
      <Footer />
    </div>
  );
}
