import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../components/AuthLayout.jsx";
import Champ from "../components/Champ.jsx";
import { Icon } from "../components/Icon.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const POINTS = [
  "Réservations et points fidélité au même endroit",
  "Prix transparents, sans frais cachés",
  "Annulation gratuite avant le départ",
];

export default function Connexion() {
  const [mode, setMode] = useState("login"); // "login" | "forgot"
  const [form, setForm] = useState({ email: "", password: "" });
  const [erreurs, setErreurs] = useState({});
  const [voirMdp, setVoirMdp] = useState(false);
  const [souvenir, setSouvenir] = useState(true);
  const [connecte, setConnecte] = useState(false);
  const [lienEnvoye, setLienEnvoye] = useState(false);

  useEffect(() => {
    document.title = "Connexion — SMC CAR";
  }, []);

  const maj = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (erreurs[name]) setErreurs((er) => ({ ...er, [name]: undefined }));
  };

  const emailValide = EMAIL_RE.test(form.email.trim());
  const mdpValide = form.password.length >= 8;
  const pretADemarrer = emailValide && mdpValide;

  const soumettre = (e) => {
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
    if (Object.keys(err).length === 0) setConnecte(true);
  };

  const passerEnOubli = () => {
    setMode("forgot");
    setErreurs({});
    setLienEnvoye(false);
    setVoirMdp(false);
  };

  const retourConnexion = () => {
    setMode("login");
    setErreurs({});
    setLienEnvoye(false);
    setConnecte(false);
    setForm({ email: "", password: "" });
    setVoirMdp(false);
  };

  const brut = form.email.split("@")[0].replace(/[._-]+/g, " ").trim().split(" ")[0] || "";
  const prenom = brut ? brut.charAt(0).toUpperCase() + brut.slice(1) : "";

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
      {connecte ? (
        <div className="auth-succes" role="status">
          <span className="auth-succes-cercle">
            <Icon name="check" width="36" height="36" />
          </span>
          <p className="auth-eyebrow">Contact établi</p>
          <h2>
            Bon retour{prenom ? `, ${prenom}` : ""} <em>!</em>
          </h2>
          <p>
            Vous êtes connecté à votre espace SMC CAR (démonstration). Choisissez votre voiture et prenez la route.
          </p>
          <div className="auth-succes-actions">
            <Link to="/voitures" className="btn">
              Voir les voitures <Icon name="arrow" width="18" height="18" />
            </Link>
            <button type="button" className="btn ligne" onClick={retourConnexion}>
              Se déconnecter
            </button>
          </div>
        </div>
      ) : mode === "forgot" && lienEnvoye ? (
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

                <button type="submit" className="btn auth-submit">
                  <Icon name="key" width="18" height="18" /> Démarrer <Icon name="arrow" width="18" height="18" />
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
                  Pas encore de compte ? <Link to="/inscription">Créer un compte</Link>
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
                  Démonstration : n’importe quel e-mail valide et un mot de passe de 8 caractères minimum fonctionnent.
                </span>
              </p>
            )}
          </form>
        </>
      )}
    </AuthLayout>
  );
}
