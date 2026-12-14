import { useEffect, useState } from "react";
import "./Home.css";

// Taux indicatifs (1 unité = x MAD). À remplacer par une API si besoin.
const DEVISES = {
  MAD: { taux: 1, nom: "Dirham" },
  EUR: { taux: 10.8, nom: "Euro" },
  USD: { taux: 9.2, nom: "Dollar" },
};

// Placez vos photos (PNG détouré de préférence) dans public/cars/
const VOITURES = [
  { nom: "Renault Clio 5", type: "Citadine", prix: 300, img: "clio5" },
  { nom: "Renault Clio 6", type: "Citadine", prix: 400, img: "clio6" },
  { nom: "Volkswagen Golf 8", type: "Compacte", prix: 600, img: "golf8" },
  { nom: "Hyundai i30", type: "Compacte", prix: 450, img: "i30" },
  { nom: "Dacia Logan", type: "Berline", prix: 250, img: "logan" },
  { nom: "Dacia Sandero", type: "Citadine", prix: 270, img: "sandero" },
  { nom: "Hyundai Accent", type: "Berline", prix: 320, img: "accent" },
];

const PALIERS = [
  { nom: "Silver", min: 0, couleur: "#c9ced6", avantages: ["Jusqu’à 8 % de remise", "Points de location", "Offres membres"] },
  { nom: "Gold", min: 2000, couleur: "#e0a526", avantages: ["Jusqu’à 10 % de remise", "10 % de points en plus", "Choix entre 3 voitures"] },
  { nom: "Platinum", min: 4000, couleur: "#a593e0", avantages: ["Jusqu’à 15 % de remise", "20 % de points en plus", "Éligible au surclassement"] },
  { nom: "Diamond", min: 6000, couleur: "#5ab4e6", avantages: ["Jusqu’à 20 % de remise", "30 % de points en plus", "Surclassement gratuit", "Accueil prioritaire"] },
];

const RAISONS = [
  ["Prix clairs", "Le tarif affiché par jour est annoncé sans frais cachés."],
  ["Voitures adaptées au Maroc", "Des modèles sobres et fiables, pour la ville comme pour la route."],
  ["Fidélité récompensée", "Chaque location rapporte des points et vous fait monter de palier."],
  ["Réservation rapide", "Choisissez vos dates, votre ville et votre voiture en quelques clics."],
];

const Drapeau = ({ code }) => (
  <svg className="drapeau" viewBox="0 0 30 20" aria-hidden="true">
    {code === "MAD" && (<>
      <rect width="30" height="20" fill="#c1272d" />
      <path d="M15 5L17.9 14 10.2 8.5H19.8L12.1 14Z" fill="none" stroke="#006233" strokeWidth="1.1" />
    </>)}
    {code === "EUR" && (<>
      <rect width="30" height="20" fill="#039" />
      {[...Array(12)].map((_, i) => (
        <circle key={i} r="1" fill="#fc0" cx={15 + 6 * Math.sin((i * Math.PI) / 6)} cy={10 - 6 * Math.cos((i * Math.PI) / 6)} />
      ))}
    </>)}
    {code === "USD" && (<>
      <rect width="30" height="20" fill="#fff" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} y={i * 3.08} width="30" height="1.54" fill="#b22234" />)}
      <rect width="14" height="10.8" fill="#3c3b6e" />
    </>)}
  </svg>
);

const Logo = () => (
  <a href="/" className="logo" aria-label="SMC CAR, accueil">
    <svg viewBox="0 0 46 34" aria-hidden="true">
      <path d="M2 24C8 8 18 3 30 3h14l-6 7h-9c-8 0-13 4-16 14z" fill="#e1ad01" />
      <path d="M12 31c3-9 8-13 16-13h12l-6 7h-7c-3 0-5 2-7 6z" fill="#fff" />
    </svg>
    <span>SMC <b>CAR</b></span>
  </a>
);

function PhotoVoiture({ v }) {
  const [erreur, setErreur] = useState(false);
  return erreur ? (
    <div className="photo-vide">Ajoutez public/cars/{v.img}.png</div>
  ) : (
    <img src={`/cars/${v.img}.png`} alt={v.nom} loading="lazy" onError={() => setErreur(true)} />
  );
}

const dansNJours = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export default function Home() {
  const [devise, setDevise] = useState("MAD");
  const [menu, setMenu] = useState(false);
  const [modal, setModal] = useState(null); // "offre" | "login" | "register"
  const [autreRetour, setAutreRetour] = useState(false);
  const [points, setPoints] = useState(2500);
  const [message, setMessage] = useState("");
  const [r, setR] = useState({ lieu: "", retour: "", debut: dansNJours(2), hDebut: "10:00", fin: dansNJours(6), hFin: "10:00", age: "30+" });

  // Offre affichée uniquement à la première visite
  useEffect(() => {
    try {
      if (!localStorage.getItem("smc_visite")) {
        setModal("offre");
        localStorage.setItem("smc_visite", "1");
      }
    } catch { /* stockage indisponible */ }
  }, []);

  const prix = (mad) =>
    new Intl.NumberFormat("fr-MA", { style: "currency", currency: devise, maximumFractionDigits: 0 }).format(mad / DEVISES[devise].taux);

  const maj = (e) => { setR({ ...r, [e.target.name]: e.target.value }); setMessage(""); };
  const duree = Math.ceil((new Date(`${r.fin}T${r.hFin}`) - new Date(`${r.debut}T${r.hDebut}`)) / 86400000);
  const palier = [...PALIERS].reverse().find((p) => points >= p.min);
  const suivant = PALIERS.find((p) => p.min > points);

  const rechercher = (e) => {
    e.preventDefault();
    if (!(duree > 0)) return setMessage("La date de retour doit être après la date de départ.");
    setMessage(`${duree} jour${duree > 1 ? "s" : ""} à ${r.lieu}. Choisissez votre voiture ci-dessous.`);
    document.getElementById("flotte").scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="home">
      <header className="barre">
        <Logo />
        <nav>
          <a href="#flotte">Nos voitures</a>
          <a href="#fidelite">Fidélité</a>
          <a href="/a-propos">À propos</a>
        </nav>
        <div className="actions">
          <div className="devise">
            <button onClick={() => setMenu(!menu)} aria-expanded={menu}>
              <Drapeau code={devise} /> {devise}
            </button>
            {menu && (
              <ul>
                {Object.keys(DEVISES).map((c) => (
                  <li key={c}>
                    <button onClick={() => { setDevise(c); setMenu(false); }}>
                      <Drapeau code={c} /> {c} <small>{DEVISES[c].nom}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button className="lien" onClick={() => setModal("login")}>Se connecter</button>
          <button className="btn petit" onClick={() => setModal("register")}>S’inscrire</button>
        </div>
      </header>

      <section className="hero">
        <h1>Prenez la route au Maroc</h1>
        <p>−20 % sur votre première location en créant votre compte.</p>
        <form className="recherche" onSubmit={rechercher}>
          <label className="large">Lieu de prise en charge
            <input name="lieu" value={r.lieu} onChange={maj} placeholder="Aéroport, ville ou adresse" required />
          </label>
          {autreRetour && (
            <label className="large">Lieu de retour
              <input name="retour" value={r.retour} onChange={maj} placeholder="Aéroport, ville ou adresse" required />
            </label>
          )}
          <label>Départ
            <span className="duo">
              <input type="date" name="debut" min={dansNJours(0)} value={r.debut} onChange={maj} required />
              <input type="time" name="hDebut" value={r.hDebut} onChange={maj} required />
            </span>
          </label>
          <label>Retour
            <span className="duo">
              <input type="date" name="fin" min={r.debut} value={r.fin} onChange={maj} required />
              <input type="time" name="hFin" value={r.hFin} onChange={maj} required />
            </span>
          </label>
          <button className="btn">Voir les voitures</button>
          <div className="options">
            <button type="button" className="lien" onClick={() => setAutreRetour(!autreRetour)}>
              {autreRetour ? "Retour au même endroit" : "+ Autre lieu de retour"}
            </button>
            <label className="age">Âge du conducteur
              <select name="age" value={r.age} onChange={maj}>
                <option>21–24</option><option>25–29</option><option>30+</option>
              </select>
            </label>
          </div>
          {message && <p className="message" role="status">{message}</p>}
        </form>
      </section>

      <section id="flotte" className="section">
        <h2>Nos voitures</h2>
        <div className="flotte">
          {VOITURES.map((v) => (
            <article key={v.img} className="voiture">
              <div className="scene"><PhotoVoiture v={v} /></div>
              <h3>{v.nom}</h3>
              <p>{v.type}</p>
              <p className="tarif"><strong>{prix(v.prix)}</strong> / jour</p>
              {duree > 0 && <p>{prix(v.prix * duree)} pour {duree} j</p>}
            </article>
          ))}
        </div>
      </section>

      <section id="fidelite" className="section sombre">
        <h2>Vos points SMC</h2>
        <p className="intro">
          Location de moins de 28 jours : 1 point pour 10 MAD dépensés. À partir de 28 jours : 1 point pour 40 MAD.
          Les points de statut déterminent votre palier, les points de location se convertissent en remises.
        </p>
        <label className="simulateur">
          Avec <strong>{points} points de statut</strong>, vous êtes {palier.nom}.
          {suivant ? ` Encore ${suivant.min - points} points pour ${suivant.nom}.` : " C’est le palier le plus élevé."}
          <input type="range" min="0" max="7000" step="100" value={points} onChange={(e) => setPoints(+e.target.value)} />
        </label>
        <div className="paliers">
          {PALIERS.map((p) => (
            <article key={p.nom} className={p === palier ? "palier actif" : "palier"} style={{ "--c": p.couleur }}>
              <h3>{p.nom}</h3>
              <p>{p.min ? `Dès ${p.min} points` : "Dès l’inscription"}</p>
              <ul>{p.avantages.map((a) => <li key={a}>{a}</li>)}</ul>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Pourquoi réserver avec nous ?</h2>
        <div className="raisons">
          {RAISONS.map(([t, d]) => <div key={t}><h3>{t}</h3><p>{d}</p></div>)}
        </div>
      </section>

      <footer>© {new Date().getFullYear()} SMC CAR</footer>

      {modal && (
        <div className="voile" onClick={() => setModal(null)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button className="fermer" onClick={() => setModal(null)} aria-label="Fermer">×</button>
            {modal === "offre" ? (<>
              <h2>−20 % sur votre première location</h2>
              <p>Créez votre compte gratuit pour profiter de l’offre de bienvenue.</p>
              <button className="btn" onClick={() => setModal("register")}>Créer mon compte</button>
            </>) : (
              // À relier à votre API d'authentification
              <form key={modal} onSubmit={(e) => { e.preventDefault(); setModal(null); }}>
                <h2>{modal === "login" ? "Se connecter" : "Créer un compte"}</h2>
                {modal === "register" && <input placeholder="Nom complet" required />}
                <input type="email" placeholder="E-mail" required />
                <input type="password" placeholder="Mot de passe (8 caractères min.)" minLength="8" required />
                <button className="btn">{modal === "login" ? "Se connecter" : "S’inscrire"}</button>
                <button type="button" className="lien" onClick={() => setModal(modal === "login" ? "register" : "login")}>
                  {modal === "login" ? "Pas de compte ? S’inscrire" : "Déjà inscrit ? Se connecter"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
