import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import Champ from "../components/Champ.jsx";
import { Icon } from "../components/Icon.jsx";
import { cheminRetour, destinationApresAuth, register } from "../api/auth.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEL_RE = /^(?:(?:\+|00)212|0)[5-7]\d{8}$/;

const VILLES = ["Casablanca", "Rabat", "Marrakech", "Tanger", "Agadir", "Fès", "Autre"];

const CRITERES = [
  { id: "long", label: "8 caractères minimum", test: (v) => v.length >= 8 },
  { id: "casse", label: "Majuscule et minuscule", test: (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { id: "chiffre", label: "Un chiffre", test: (v) => /\d/.test(v) },
  { id: "symbole", label: "Un symbole (! ? # …)", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

const POINTS = [
  "−20 % sur votre première location",
  "250 points de fidélité offerts",
  "Réservation et suivi en ligne",
];

const initialesDe = (nom) =>
  nom
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join("");

export default function Inscription() {
  const [searchParams] = useSearchParams();
  const redirect = cheminRetour(searchParams.get("redirect"));
  const lienConnexion = redirect ? `/connexion?redirect=${encodeURIComponent(redirect)}` : "/connexion";
  const [etape, setEtape] = useState(1);
  const [form, setForm] = useState({
    nom: "",
    email: "",
    telephone: "",
    ville: "",
    password: "",
    confirm: "",
  });
  const [erreurs, setErreurs] = useState({});
  const [voirMdp, setVoirMdp] = useState(false);
  const [voirConfirm, setVoirConfirm] = useState(false);
  const [cgu, setCgu] = useState(false);
  const [cree, setCree] = useState(false);
  const [utilisateur, setUtilisateur] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const [erreurServeur, setErreurServeur] = useState("");

  useEffect(() => {
    document.title = "Inscription — SMC CAR";
  }, []);

  const maj = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErreurs((er) => {
      if (!er[name] && !(name === "password" && er.confirm)) return er;
      return { ...er, [name]: undefined, ...(name === "password" ? { confirm: undefined } : {}) };
    });
  };

  const score = CRITERES.filter((c) => c.test(form.password)).length;
  const longueurOk = form.password.length >= 8;
  const solide = longueurOk && score >= 3;
  const labelJauge = !form.password
    ? "En attente"
    : !longueurOk
      ? "Trop court"
      : score >= 4
        ? "Imparable"
        : score === 3
          ? "Solide"
          : score === 2
            ? "Moyen"
            : "Faible";
  const correspond = Boolean(form.confirm) && form.confirm === form.password;

  const validerEtape1 = () => {
    const err = {};
    if (form.nom.trim().length < 3) err.nom = "Indiquez votre nom complet (3 caractères minimum).";
    if (!EMAIL_RE.test(form.email.trim())) err.email = "Saisissez une adresse e-mail valide.";
    const tel = form.telephone.replace(/[\s.-]/g, "");
    if (tel && !TEL_RE.test(tel)) err.telephone = "Numéro invalide. Exemple : 0612345678.";
    if (!form.ville) err.ville = "Choisissez votre ville.";
    setErreurs(err);
    if (Object.keys(err).length === 0) setEtape(2);
  };

  const validerEtape2 = async () => {
    const err = {};
    if (!solide) err.password = "8 caractères minimum, avec au moins 3 critères validés.";
    if (!form.confirm) err.confirm = "Confirmez votre mot de passe.";
    else if (form.confirm !== form.password) err.confirm = "Les mots de passe ne correspondent pas.";
    if (!cgu) err.cgu = "Vous devez accepter les conditions pour créer votre compte.";
    setErreurs(err);
    if (Object.keys(err).length > 0) return;

    setEnCours(true);
    setErreurServeur("");
    try {
      const { utilisateur: compte } = await register({
        nom: form.nom.trim(),
        email: form.email.trim(),
        telephone: form.telephone.replace(/[\s.-]/g, ""),
        password: form.password,
      });
      setUtilisateur(compte);
      setCree(true);
    } catch (error) {
      const details = error?.response?.data?.errors;
      if (details?.email) {
        setEtape(1);
        setErreurs({ email: String(details.email) });
        setErreurServeur("");
      } else {
        setErreurServeur(error?.response?.data?.error || error?.message || "Impossible de créer le compte.");
      }
    } finally {
      setEnCours(false);
    }
  };

  const soumettre = (e) => {
    e.preventDefault();
    if (enCours) return;
    if (etape === 1) validerEtape1();
    else validerEtape2();
  };

  const retourEtape1 = () => {
    setErreurs({});
    setErreurServeur("");
    setEtape(1);
  };

  const majCgu = (e) => {
    setCgu(e.target.checked);
    if (erreurs.cgu) setErreurs((er) => ({ ...er, cgu: undefined }));
  };

  const initiales = initialesDe(form.nom);
  const prenom = form.nom.trim().split(/\s+/)[0] || "";

  return (
    <AuthLayout
      variante="inscription"
      eyebrow="Nouveau conducteur"
      titre={
        <>
          Votre première location <em>commence ici.</em>
        </>
      }
      points={POINTS}
      cote="Inscription gratuite · Sans engagement"
    >
      {cree ? (
        <div className="auth-succes" role="status">
          <span className="auth-succes-cercle">
            <Icon name="check" width="36" height="36" />
          </span>
          <p className="auth-eyebrow">Compte créé</p>
          <h2>
            Bienvenue à bord{prenom ? `, ${prenom}` : ""} <em>!</em>
          </h2>
          <p>
            Votre compte SMC CAR est prêt. Vous bénéficiez de −20 % sur votre première location et de 250 points de
            fidélité offerts.
          </p>
          <div className="auth-succes-actions">
            <Link to={destinationApresAuth(utilisateur, redirect)} className="btn">
              {redirect ? "Continuer ma réservation" : "Accéder à mon espace"}{" "}
              <Icon name="arrow" width="18" height="18" />
            </Link>
            <Link to="/voitures" className="btn ligne">
              Voir les voitures
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="auth-entete">
            <span className="auth-badge">
              <Icon name="user" width="14" height="14" /> Inscription
            </span>
            <h1>
              Prenez <em>le départ.</em>
            </h1>
            <p>Deux étapes, une minute : votre carte de conducteur se remplit en direct.</p>
          </div>

          <ol className="inscr-etapes" aria-label="Étapes de l’inscription">
            <li className={etape === 1 ? "actif" : "fait"}>
              <span>{etape > 1 ? <Icon name="check" width="14" height="14" /> : "1"}</span> Profil
            </li>
            <li className={etape === 2 ? "actif" : ""} aria-current={etape === 2 ? "step" : undefined}>
              <span>2</span> Sécurité
            </li>
          </ol>

          <div className="inscr-carte" aria-hidden="true">
            <div className="inscr-carte-id">
              <span className="inscr-avatar">{initiales || <Icon name="user" width="20" height="20" />}</span>
              <div>
                <small>Carte de conducteur</small>
                <strong>{form.nom.trim() || "Votre nom"}</strong>
              </div>
            </div>
            <div className="inscr-carte-meta">
              <span>
                <Icon name="pin" width="13" height="13" /> {form.ville || "Ville"}
              </span>
              <span className="inscr-carte-palier">Silver</span>
            </div>
          </div>

          <form className="auth-form" onSubmit={soumettre} noValidate>
            {etape === 1 ? (
              <div key="etape-profil" className="auth-step">
                <Champ
                  id="nom"
                  name="nom"
                  label="Nom complet"
                  icone="user"
                  value={form.nom}
                  onChange={maj}
                  erreur={erreurs.nom}
                  autoComplete="name"
                  aria-invalid={Boolean(erreurs.nom)}
                />

                <Champ
                  id="email"
                  name="email"
                  type="email"
                  label="Adresse e-mail"
                  icone="mail"
                  value={form.email}
                  onChange={maj}
                  erreur={erreurs.email}
                  autoComplete="email"
                  aria-invalid={Boolean(erreurs.email)}
                />

                <div className="auth-row">
                  <Champ
                    id="telephone"
                    name="telephone"
                    type="tel"
                    label="Téléphone (facultatif)"
                    icone="phone"
                    value={form.telephone}
                    onChange={maj}
                    erreur={erreurs.telephone}
                    autoComplete="tel"
                    aria-invalid={Boolean(erreurs.telephone)}
                  />
                  <Champ
                    id="ville"
                    name="ville"
                    as="select"
                    label="Ville"
                    icone="pin"
                    value={form.ville}
                    onChange={maj}
                    options={VILLES}
                    erreur={erreurs.ville}
                    aria-invalid={Boolean(erreurs.ville)}
                  />
                </div>

                <button type="submit" className="btn auth-submit">
                  Continuer <Icon name="arrow" width="18" height="18" />
                </button>
              </div>
            ) : (
              <div key="etape-securite" className="auth-step">
                <Champ
                  id="password"
                  name="password"
                  type={voirMdp ? "text" : "password"}
                  label="Mot de passe"
                  icone="lock"
                  value={form.password}
                  onChange={maj}
                  erreur={erreurs.password}
                  autoComplete="new-password"
                  aria-invalid={Boolean(erreurs.password)}
                >
                  <button
                    type="button"
                    className="champ-extra"
                    onClick={() => setVoirMdp((v) => !v)}
                    aria-label={voirMdp ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    aria-pressed={voirMdp}
                  >
                    <Icon name={voirMdp ? "eyeOff" : "eye"} width="19" height="19" />
                  </button>
                </Champ>

                <div className={`jauge jauge--${form.password ? score : 0}`} aria-live="polite">
                  <div className="jauge-tete">
                    <span>Robustesse du mot de passe</span>
                    <strong>{labelJauge}</strong>
                  </div>
                  <div className="jauge-barres" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => (
                      <i key={i} className={form.password && i < score ? "plein" : ""} />
                    ))}
                  </div>
                </div>

                <ul className="jauge-criteres">
                  {CRITERES.map((critere) => {
                    const ok = critere.test(form.password);
                    return (
                      <li key={critere.id} className={ok ? "ok" : ""}>
                        <Icon name={ok ? "check" : "close"} width="13" height="13" /> {critere.label}
                      </li>
                    );
                  })}
                </ul>

                <Champ
                  id="confirm"
                  name="confirm"
                  type={voirConfirm ? "text" : "password"}
                  label="Confirmer le mot de passe"
                  icone="lock"
                  value={form.confirm}
                  onChange={maj}
                  erreur={erreurs.confirm}
                  autoComplete="new-password"
                  aria-invalid={Boolean(erreurs.confirm)}
                >
                  <button
                    type="button"
                    className="champ-extra"
                    onClick={() => setVoirConfirm((v) => !v)}
                    aria-label={voirConfirm ? "Masquer la confirmation" : "Afficher la confirmation"}
                    aria-pressed={voirConfirm}
                  >
                    <Icon name={voirConfirm ? "eyeOff" : "eye"} width="19" height="19" />
                  </button>
                </Champ>

                {correspond && !erreurs.confirm && (
                  <p className="champ-ok" role="status">
                    <Icon name="check" width="15" height="15" /> Les mots de passe correspondent.
                  </p>
                )}

                <div>
                  <label className={`cgu ${erreurs.cgu ? "a-erreur" : ""}`}>
                    <input type="checkbox" checked={cgu} onChange={majCgu} />
                    <span className="cgu-case" aria-hidden="true">
                      <Icon name="check" width="13" height="13" />
                    </span>
                    <span>
                      J’accepte les conditions générales de location et la politique de confidentialité de SMC CAR.
                    </span>
                  </label>
                  {erreurs.cgu && (
                    <p className="champ-erreur" role="alert">
                      {erreurs.cgu}
                    </p>
                  )}
                </div>

                {erreurServeur && (
                  <p className="champ-erreur" role="alert">
                    {erreurServeur}
                  </p>
                )}

                <div className="auth-double">
                  <button type="button" className="btn ligne" onClick={retourEtape1} disabled={enCours}>
                    <Icon name="back" width="17" height="17" /> Retour
                  </button>
                  <button type="submit" className="btn" disabled={enCours}>
                    <Icon name="check" width="17" height="17" /> {enCours ? "Création…" : "Créer mon compte"}
                  </button>
                </div>
              </div>
            )}

            <p className="auth-bascule">
              Déjà inscrit ? <Link to={lienConnexion}>Se connecter</Link>
            </p>

            <p className="auth-note">
              <Icon name="shield" width="16" height="16" />
              <span>Vos informations sont envoyées de façon sécurisée et votre mot de passe est chiffré côté serveur.</span>
            </p>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
