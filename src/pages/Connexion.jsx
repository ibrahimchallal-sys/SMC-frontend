import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import Champ from "../components/Champ.jsx";
import { Icon } from "../components/Icon.jsx";
import { cheminRetour, destinationApresAuth, login, messageErreurAuth } from "../api/auth.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const POINTS = [
  "Réservations et points fidélité au même endroit",
  "Prix transparents, sans frais cachés",
  "Annulation gratuite avant le départ",
];

export default function Connexion() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = cheminRetour(searchParams.get("redirect"));
  const lienInscription = redirect ? `/inscription?redirect=${encodeURIComponent(redirect)}` : "/inscription";
  const [mode, setMode] = useState("login"); // "login" | "forgot"
  const [form, setForm] = useState({ email: "", password: "" });
  const [erreurs, setErreurs] = useState({});
  const [voirMdp, setVoirMdp] = useState(false);
  const [souvenir, setSouvenir] = useState(true);
  const [enCours, setEnCours] = useState(false);
  const [erreurServeur, setErreurServeur] = useState("");
  const [lienEnvoye, setLienEnvoye] = useState(false);

  useEffect(() => {
    document.title = "Connexion — SMC CAR";
  }, []);

  const maj = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (erreurs[name]) setErreurs((er) => ({ ...er, [name]: undefined }));
    if (erreurServeur) setErreurServeur("");
  };

  const emailValide = EMAIL_RE.test(form.email.trim());
  const mdpValide = form.password.length >= 8;
  const pretADemarrer = emailValide && mdpValide;

  const soumettre = async (e) => {
    e.preventDefault();

    if (mode === "forgot") {
      const err = {};
      if (!emailValide) err.email = "Saisissez une adresse e-mail valide.";
      setErreurs(err);
      if (Object.keys(err).length === 0) setLienEnvoye(true);
      return;
    }

    const err = {};
    if (!emailValide) err.email = "Saisissez une adresse e-mail valide.";
    if (!mdpValide) err.password = "Le mot de passe doit contenir au moins 8 caractères.";
    setErreurs(err);
    if (Object.keys(err).length > 0) return;

    setEnCours(true);
    setErreurServeur("");
    try {
      const { utilisateur } = await login(form.email, form.password);
      navigate(destinationApresAuth(utilisateur, redirect), { replace: true });
    } catch (error) {
      setErreurServeur(messageErreurAuth(error, "E-mail ou mot de passe incorrect."));
    } finally {
      setEnCours(false);
    }
  };

  const passerEnOubli = () => {
    setMode("forgot");
    setErreurs({});
    setErreurServeur("");
    setLienEnvoye(false);
    setVoirMdp(false);
  };

  const retourConnexion = () => {
    setMode("login");
    setErreurs({});
    setErreurServeur("");
    setLienEnvoye(false);
    setForm({ email: "", password: "" });
    setVoirMdp(false);
  };

  return (
    <AuthLayout
      variante="connexion"
      eyebrow="Connexion sécurisée"
      titre={
        <>
          Votre voiture <em>vous attend.</em>
        </>
      }
      points={POINTS}
      cote="Paiement sécurisé · Assistance 7j/7"
    >
      {mode === "forgot" && lienEnvoye ? (
        <div className="auth-succes" role="status">
          <span className="auth-succes-cercle">
            <Icon name="mail" width="34" height="34" />
          </span>
          <p className="auth-eyebrow">E-mail envoyé</p>
          <h2>
            Vérifiez <em>votre boîte.</em>
          </h2>
          <p>
            Si un compte existe pour <strong>{form.email.trim()}</strong>, un lien de réinitialisation vient d’être envoyé
            (démonstration).
          </p>
          <div className="auth-succes-actions">
            <button type="button" className="btn" onClick={retourConnexion}>
              <Icon name="back" width="18" height="18" /> Retour à la connexion
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="auth-entete">
            <span className="auth-badge">
              <Icon name={mode === "login" ? "key" : "mail"} width="14" height="14" />
              {mode === "login" ? "Espace client" : "Mot de passe oublié"}
            </span>
            <h1>
              {mode === "login" ? (
                <>
                  Reprenez <em>le volant.</em>
                </>
              ) : (
                <>
                  Un oubli ? <em>Ça arrive.</em>
                </>
              )}
            </h1>
            <p>
              {mode === "login"
                ? "Connectez-vous pour retrouver vos réservations, vos points fidélité et vos voitures préférées."
                : "Indiquez l’adresse e-mail de votre compte : nous vous enverrons un lien pour choisir un nouveau mot de passe."}
            </p>
          </div>

          <form className="auth-form" onSubmit={soumettre} noValidate>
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

            {mode === "login" && (
              <>
                <Champ
                  id="password"
                  name="password"
                  type={voirMdp ? "text" : "password"}
                  label="Mot de passe"
                  icone="lock"
                  value={form.password}
                  onChange={maj}
                  erreur={erreurs.password}
                  autoComplete="current-password"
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

                <div className="auth-options">
                  <label className="interrupteur">
                    <input type="checkbox" checked={souvenir} onChange={(e) => setSouvenir(e.target.checked)} />
                    <span className="interrupteur-piste" aria-hidden="true" />
                    Se souvenir de moi
                  </label>
                  <button type="button" className="auth-lien" onClick={passerEnOubli}>
                    Mot de passe oublié ?
                  </button>
                </div>

                <div className="auth-sequence" aria-live="polite">
                  <span className={emailValide ? "ok" : ""}>
                    <i aria-hidden="true" /> E-mail
                  </span>
                  <span className={mdpValide ? "ok" : ""}>
                    <i aria-hidden="true" /> Mot de passe
                  </span>
                  <span className={pretADemarrer ? "ok" : ""}>
                    <i aria-hidden="true" /> {pretADemarrer ? "Prêt à démarrer" : "En attente"}
                  </span>
                </div>

                {erreurServeur && (
                  <p className="champ-erreur" role="alert">
                    {erreurServeur}
                  </p>
                )}

                <button type="submit" className="btn auth-submit" disabled={enCours}>
                  <Icon name="key" width="18" height="18" /> {enCours ? "Connexion…" : "Démarrer"}{" "}
                  <Icon name="arrow" width="18" height="18" />
                </button>
              </>
            )}

            {mode === "forgot" && (
              <button type="submit" className="btn auth-submit">
                <Icon name="mail" width="18" height="18" /> Envoyer le lien
              </button>
            )}

            <p className="auth-bascule">
              {mode === "login" ? (
                <>
                  Pas encore de compte ? <Link to={lienInscription}>Créer un compte</Link>
                </>
              ) : (
                <button type="button" className="auth-lien" onClick={retourConnexion}>
                  ← Retour à la connexion
                </button>
              )}
            </p>

            {mode === "login" && (
              <p className="auth-note">
                <Icon name="shield" width="16" height="16" />
                <span>
                  Connexion sécurisée par jeton JWT. Votre mot de passe est vérifié chiffré côté serveur et n’est jamais
                  stocké en clair.
                </span>
              </p>
            )}
          </form>
        </>
      )}
    </AuthLayout>
  );
}
