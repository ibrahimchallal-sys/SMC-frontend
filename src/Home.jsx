import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import CarCard from "./components/CarCard.jsx";
import Reveal from "./components/Reveal.jsx";
import { Icon } from "./components/Icon.jsx";
import { fetchVehicules, messageErreurApi } from "./api/vehicules.js";
import { espacePourRole, logout } from "./api/auth.js";
import useUtilisateur from "./hooks/useUtilisateur.js";
import "./Home.css";

// Taux indicatifs (1 unité = x MAD). À remplacer par une API si besoin.
const DEVISES = {
  MAD: { taux: 1, nom: "Dirham" },
  EUR: { taux: 10.8, nom: "Euro" },
  USD: { taux: 9.2, nom: "Dollar" },
};

const PALIERS = [
  { nom: "Silver", min: 0, couleur: "#f5eded", avantages: ["Jusqu’à 8 % de remise", "Points de location", "Offres membres"] },
  { nom: "Gold", min: 2000, couleur: "#d72323", avantages: ["Jusqu’à 10 % de remise", "10 % de points en plus", "Choix entre 3 voitures"] },
  { nom: "Platinum", min: 4000, couleur: "#f5eded", avantages: ["Jusqu’à 15 % de remise", "20 % de points en plus", "Éligible au surclassement"] },
  { nom: "Diamond", min: 6000, couleur: "#d72323", avantages: ["Jusqu’à 20 % de remise", "30 % de points en plus", "Surclassement gratuit", "Accueil prioritaire"] },
];

const RAISONS = [
  ["Prix clairs", "Le tarif affiché par jour est annoncé sans frais cachés."],
  ["Voitures adaptées au Maroc", "Des modèles sobres et fiables, pour la ville comme pour la route."],
  ["Fidélité récompensée", "Chaque location rapporte des points et vous fait monter de palier."],
  ["Réservation rapide", "Choisissez vos dates, votre ville et votre voiture en quelques clics."],
];

const Drapeau = ({ code }) => (
  <svg className="drapeau" viewBox="0 0 30 20" aria-hidden="true">
    {code === "MAD" && (
      <>
        <rect width="30" height="20" fill="#c1272d" />
        <path d="M15 5L17.9 14 10.2 8.5H19.8L12.1 14Z" fill="none" stroke="#006233" strokeWidth="1.1" />
      </>
    )}
    {code === "EUR" && (
      <>
        <rect width="30" height="20" fill="#039" />
        {[...Array(12)].map((_, i) => (
          <circle key={i} r="1" fill="#fc0" cx={15 + 6 * Math.sin((i * Math.PI) / 6)} cy={10 - 6 * Math.cos((i * Math.PI) / 6)} />
        ))}
      </>
    )}
    {code === "USD" && (
      <>
        <rect width="30" height="20" fill="#fff" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <rect key={i} y={i * 3.08} width="30" height="1.54" fill="#b22234" />
        ))}
        <rect width="14" height="10.8" fill="#3c3b6e" />
      </>
    )}
  </svg>
);

const dansNJours = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

// Offre affichée uniquement à la première visite
const premiereVisite = () => {
  try {
    if (!localStorage.getItem("smc_visite")) {
      localStorage.setItem("smc_visite", "1");
      return true;
    }
  } catch {
    /* stockage indisponible */
  }
  return false;
};

export default function Home() {
  const navigate = useNavigate();
  const utilisateur = useUtilisateur();
  const [devise, setDevise] = useState("MAD");
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState(premiereVisite); // offre de bienvenue à la première visite
  const [autreRetour, setAutreRetour] = useState(false);
  const [points, setPoints] = useState(2500);
  const [message, setMessage] = useState("");
  const [r, setR] = useState({ lieu: "", retour: "", debut: dansNJours(2), hDebut: "10:00", fin: dansNJours(6), hFin: "10:00", age: "30+" });

  // Flotte affichée en vitrine : les 6 premiers véhicules de la base de données.
  const [vehicules, setVehicules] = useState([]);
  const [chargementFlotte, setChargementFlotte] = useState(true);
  const [erreurFlotte, setErreurFlotte] = useState("");

  const chargerFlotte = useCallback(async () => {
    setChargementFlotte(true);
    setErreurFlotte("");
    try {
      const liste = await fetchVehicules({ limit: 6 });
      setVehicules(liste);
    } catch (e) {
      setVehicules([]);
      setErreurFlotte(messageErreurApi(e));
    } finally {
      setChargementFlotte(false);
    }
  }, []);

  useEffect(() => {
    document.title = "SMC CAR — Location de voitures au Maroc";
  }, []);

  useEffect(() => {
    chargerFlotte();
  }, [chargerFlotte]);

  useEffect(() => {
    if (!menu) return undefined;
    const fermer = () => setMenu(false);
    window.addEventListener("click", fermer);
    return () => window.removeEventListener("click", fermer);
  }, [menu]);

  const prix = (mad) =>
    new Intl.NumberFormat("fr-MA", { style: "currency", currency: devise, maximumFractionDigits: 0 }).format(mad / DEVISES[devise].taux);

  const maj = (e) => {
    setR({ ...r, [e.target.name]: e.target.value });
    setMessage("");
  };
  const duree = Math.ceil((new Date(`${r.fin}T${r.hFin}`) - new Date(`${r.debut}T${r.hDebut}`)) / 86400000);
  const palier = [...PALIERS].reverse().find((p) => points >= p.min);
  const suivant = PALIERS.find((p) => p.min > points);

  const rechercher = (e) => {
    e.preventDefault();
    if (!(duree > 0)) return setMessage("La date de retour doit être après la date de départ.");
    setMessage(`${duree} jour${duree > 1 ? "s" : ""} à ${r.lieu}. Choisissez votre voiture ci-dessous.`);
    document.getElementById("flotte")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="home">
      <Header>
        <div className="devise" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="listbox">
            <Drapeau code={devise} /> {devise}
          </button>
          {menu && (
            <ul role="listbox">
              {Object.keys(DEVISES).map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    className={c === devise ? "actif" : ""}
                    onClick={() => {
                      setDevise(c);
                      setMenu(false);
                    }}
                  >
                    <Drapeau code={c} /> {c} <small>{DEVISES[c].nom}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {utilisateur ? (
          <>
            <Link to={espacePourRole(utilisateur)} className="lien demi">
              {utilisateur.nom?.trim().split(/\s+/)[0] || "Mon espace"}
            </Link>
            <button
              type="button"
              className="btn petit"
              onClick={() => {
                logout();
                navigate("/");
              }}
            >
              Se déconnecter
            </button>
          </>
        ) : (
          <>
            <Link to="/connexion" className="lien demi">
              Se connecter
            </Link>
            <Link to="/inscription" className="btn petit">
              S’inscrire
            </Link>
          </>
        )}
      </Header>

      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-inner">
          <p className="hero-eyebrow">
            <Icon name="pin" width="16" height="16" /> Location de voitures · Maroc
          </p>
          <h1>
            Prenez la route <em>au Maroc</em>
          </h1>
          <p className="hero-offre">−20 % sur votre première location en créant votre compte.</p>

          <form className="recherche" onSubmit={rechercher}>
            <label className="large">
              Lieu de prise en charge
              <input name="lieu" value={r.lieu} onChange={maj} placeholder="Aéroport, ville ou adresse" required />
            </label>
            {autreRetour && (
              <label className="large">
                Lieu de retour
                <input name="retour" value={r.retour} onChange={maj} placeholder="Aéroport, ville ou adresse" required />
              </label>
            )}
            <label>
              Départ
              <span className="duo">
                <input type="date" name="debut" min={dansNJours(0)} value={r.debut} onChange={maj} required />
                <input type="time" name="hDebut" value={r.hDebut} onChange={maj} required />
              </span>
            </label>
            <label>
              Retour
              <span className="duo">
                <input type="date" name="fin" min={r.debut} value={r.fin} onChange={maj} required />
                <input type="time" name="hFin" value={r.hFin} onChange={maj} required />
              </span>
            </label>
            <button type="submit" className="btn">
              Voir les voitures <Icon name="arrow" width="18" height="18" />
            </button>
            <div className="options">
              <button type="button" className="lien" onClick={() => setAutreRetour(!autreRetour)}>
                {autreRetour ? "Retour au même endroit" : "+ Autre lieu de retour"}
              </button>
              <label className="age">
                Âge du conducteur
                <select name="age" value={r.age} onChange={maj}>
                  <option>21–24</option>
                  <option>25–29</option>
                  <option>30+</option>
                </select>
              </label>
            </div>
            {message && (
              <p className="message" role="status">
                {message}
              </p>
            )}
          </form>
        </div>
      </section>

      <section id="flotte" className="section">
        <Reveal className="section-tete">
          <div>
            <p className="surtitre">Notre flotte</p>
            <h2>Nos voitures</h2>
          </div>
          <Link to="/voitures" className="btn fonce petit">
            Voir toute la flotte <Icon name="arrow" width="16" height="16" />
          </Link>
        </Reveal>
        {chargementFlotte ? (
          <div className="fl-vide" role="status" aria-live="polite">
            <Icon name="car" width="40" height="40" />
            <h2>Chargement de la flotte…</h2>
            <p>Les voitures sont récupérées depuis la base de données.</p>
          </div>
        ) : erreurFlotte ? (
          <div className="fl-vide" role="alert">
            <Icon name="car" width="40" height="40" />
            <h2>Impossible de charger les voitures</h2>
            <p>{erreurFlotte}</p>
            <button type="button" className="btn" onClick={chargerFlotte}>
              Réessayer
            </button>
          </div>
        ) : vehicules.length === 0 ? (
          <div className="fl-vide">
            <Icon name="car" width="40" height="40" />
            <h2>Aucune voiture pour le moment</h2>
            <p>La flotte sera bientôt disponible. Revenez un peu plus tard.</p>
          </div>
        ) : (
          <div className="flotte">
            {vehicules.map((v, i) => (
              <CarCard
                key={v.id}
                vehicule={v}
                index={i}
                prix={prix(v.prix_jour)}
                extra={duree > 0 ? `${prix(v.prix_jour * duree)} pour ${duree} j` : undefined}
              />
            ))}
          </div>
        )}
      </section>

      <section id="fidelite" className="section sombre">
        <div className="sombre-glow" aria-hidden="true" />
        <Reveal>
          <p className="surtitre">Programme de fidélité</p>
          <h2>Vos points SMC</h2>
          <p className="intro">
            Location de moins de 28 jours : 1 point pour 10 MAD dépensés. À partir de 28 jours : 1 point pour 40 MAD. Les
            points de statut déterminent votre palier, les points de location se convertissent en remises.
          </p>
          <label className="simulateur">
            Avec <strong>{points} points de statut</strong>, vous êtes {palier.nom}.
            {suivant ? ` Encore ${suivant.min - points} points pour ${suivant.nom}.` : " C’est le palier le plus élevé."}
            <input type="range" min="0" max="7000" step="100" value={points} onChange={(e) => setPoints(+e.target.value)} />
          </label>
        </Reveal>
        <div className="paliers">
          {PALIERS.map((p, i) => (
            <Reveal key={p.nom} as="article" delay={i * 80} className={p === palier ? "palier actif" : "palier"} style={{ "--c": p.couleur }}>
              <h3>{p.nom}</h3>
              <p>{p.min ? `Dès ${p.min} points` : "Dès l’inscription"}</p>
              <ul>
                {p.avantages.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section">
        <Reveal>
          <p className="surtitre">Nos engagements</p>
          <h2>Pourquoi réserver avec nous ?</h2>
        </Reveal>
        <div className="raisons">
          {RAISONS.map(([t, d], i) => (
            <Reveal key={t} delay={i * 80}>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <Footer />

      {modal && (
        <div className="voile" onClick={() => setModal(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-offre-titre"
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="fermer" onClick={() => setModal(false)} aria-label="Fermer">
              ×
            </button>
            <p className="modal-surtitre">Offre de bienvenue</p>
            <h2 id="modal-offre-titre">−20 % sur votre première location</h2>
            <p>Créez votre compte gratuit pour profiter de l’offre de bienvenue.</p>
            <div className="modal-actions">
              <Link to="/inscription" className="btn">
                Créer mon compte <Icon name="arrow" width="18" height="18" />
              </Link>
              <Link to="/connexion" className="lien">
                Déjà inscrit ? Se connecter
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
