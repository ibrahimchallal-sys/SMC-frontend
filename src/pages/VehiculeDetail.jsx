import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import CarImage from "../components/CarImage.jsx";
import CarCard from "../components/CarCard.jsx";
import Reveal from "../components/Reveal.jsx";
import { Icon } from "../components/Icon.jsx";
import { fetchVehicule, fetchVehicules, messageErreurApi } from "../api/vehicules.js";
import {
  boiteLabel,
  carburantLabel,
  estDisponible,
  etatLabel,
  etatSlug,
  formatDate,
  formatKm,
  formatPrix,
  typeVoitureLabel,
} from "../data/vehicules.js";

const SPECS = [
  { cle: "kilometrage", label: "Kilométrage", icone: "gauge", valeur: (v) => formatKm(v.kilometrage) },
  { cle: "carburant", label: "Carburant", icone: "fuel", valeur: (v) => carburantLabel(v) },
  { cle: "boite", label: "Boîte de vitesses", icone: "gear", valeur: (v) => boiteLabel(v) },
  { cle: "type_voiture", label: "Type de voiture", icone: "car", valeur: (v) => typeVoitureLabel(v) },
  { cle: "categorie", label: "Catégorie", icone: "layers", valeur: (v) => v.categorie || "—" },
  { cle: "marque", label: "Marque", icone: "tag", valeur: (v) => v.marque || "—" },
  { cle: "created_at", label: "Ajouté le", icone: "calendar", valeur: (v) => formatDate(v.created_at) },
];

function vehiculesSimilaires(tous, v) {
  const autres = tous.filter((x) => x.id !== v.id);
  const memeCategorie = autres.filter((x) => x.categorie_id && x.categorie_id === v.categorie_id);
  const reste = autres.filter((x) => !(x.categorie_id && x.categorie_id === v.categorie_id));
  return [...memeCategorie, ...reste].slice(0, 3);
}

export default function VehiculeDetail() {
  const { id } = useParams();
  const [vehicule, setVehicule] = useState(null);
  const [tous, setTous] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [introuvable, setIntrouvable] = useState(false);
  const [erreur, setErreur] = useState("");
  const [recharger, setRecharger] = useState(0);

  useEffect(() => {
    let actif = true;
    setChargement(true);
    setIntrouvable(false);
    setErreur("");
    setVehicule(null);

    fetchVehicule(id)
      .then((v) => {
        if (actif) setVehicule(v);
      })
      .catch((e) => {
        if (!actif) return;
        if (e?.response?.status === 404) setIntrouvable(true);
        else setErreur(messageErreurApi(e, "Impossible de charger ce véhicule depuis le serveur."));
      })
      .finally(() => {
        if (actif) setChargement(false);
      });

    fetchVehicules()
      .then((liste) => {
        if (actif) setTous(liste);
      })
      .catch(() => {
        /* les suggestions sont optionnelles */
      });

    return () => {
      actif = false;
    };
  }, [id, recharger]);

  useEffect(() => {
    document.title = vehicule ? `${vehicule.modele} — SMC CAR` : "Véhicule — SMC CAR";
  }, [vehicule]);

  if (chargement) {
    return (
      <div className="page page-voitures">
        <Header />
        <section className="vd-absent" role="status" aria-live="polite">
          <p className="fl-eyebrow">
            <Icon name="car" width="16" height="16" /> Fiche véhicule
          </p>
          <h1>Chargement du véhicule…</h1>
          <p>Récupération des informations depuis la base de données.</p>
        </section>
        <Footer />
      </div>
    );
  }

  if (erreur) {
    return (
      <div className="page page-voitures">
        <Header />
        <section className="vd-absent" role="alert">
          <p className="fl-eyebrow">
            <Icon name="car" width="16" height="16" /> Erreur de chargement
          </p>
          <h1>Impossible de charger le véhicule</h1>
          <p>{erreur}</p>
          <div className="vd-actions">
            <button type="button" className="btn" onClick={() => setRecharger((n) => n + 1)}>
              Réessayer
            </button>
            <Link to="/voitures" className="btn ghost">
              <Icon name="back" width="18" height="18" /> Retour à la flotte
            </Link>
          </div>
        </section>
        <Footer />
      </div>
    );
  }

  if (introuvable || !vehicule) {
    return (
      <div className="page page-voitures">
        <Header />
        <section className="vd-absent">
          <p className="fl-eyebrow">
            <Icon name="car" width="16" height="16" /> Erreur 404
          </p>
          <h1>Véhicule introuvable</h1>
          <p>Ce véhicule n’existe pas ou n’est plus disponible dans notre flotte.</p>
          <Link to="/voitures" className="btn">
            <Icon name="back" width="18" height="18" /> Retour à la flotte
          </Link>
        </section>
        <Footer />
      </div>
    );
  }

  const v = vehicule;
  const disponible = estDisponible(v);
  const similaires = vehiculesSimilaires(tous, v);

  return (
    <div className="page page-voitures">
      <Header />

      <div className="vd-conteneur">
        <nav className="vd-fil" aria-label="Fil d’Ariane">
          <Link to="/">Accueil</Link>
          <span aria-hidden="true">/</span>
          <Link to="/voitures">Nos voitures</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{v.modele}</span>
        </nav>

        <section className="vd-top">
          <Reveal className="vd-media">
            <CarImage src={v.image_url} alt={v.modele} />
            <span className={`etat etat-${etatSlug(v.etat)}`}>{etatLabel(v.etat)}</span>
          </Reveal>

          <Reveal className="vd-infos" delay={120}>
            <p className="fl-eyebrow">{[v.marque, v.categorie].filter(Boolean).join(" · ") || "Notre flotte"}</p>
            <h1>{v.modele}</h1>
            <p className="vd-type">{typeVoitureLabel(v)}</p>
            <p className="vd-description">{v.description || "Aucune description disponible pour ce véhicule."}</p>

            <div className="vd-prix">
              <div>
                <strong>{formatPrix(v.prix_jour)}</strong>
                <span>/ jour</span>
              </div>
              <p>Assurance et entretien inclus · Kilométrage {formatKm(v.kilometrage)}</p>
            </div>

            <div className="vd-actions">
              {disponible ? (
                <Link to={`/reserver/${v.id}`} className="btn">
                  Réserver ce véhicule <Icon name="arrow" width="18" height="18" />
                </Link>
              ) : (
                <button type="button" className="btn" disabled>
                  Indisponible ({etatLabel(v.etat)})
                </button>
              )}
              <Link to="/voitures" className="btn ghost">
                <Icon name="back" width="18" height="18" /> Toute la flotte
              </Link>
            </div>

            <dl className="vd-mini">
              <div>
                <dt>État</dt>
                <dd>{etatLabel(v.etat)}</dd>
              </div>
              <div>
                <dt>Prix / jour</dt>
                <dd>{formatPrix(v.prix_jour)}</dd>
              </div>
            </dl>
          </Reveal>
        </section>

        <section className="vd-bloc">
          <Reveal>
            <p className="vd-surtitre">Fiche technique</p>
            <h2>Caractéristiques</h2>
          </Reveal>
          <dl className="vd-specs">
            {SPECS.map((spec, i) => (
              <Reveal key={spec.cle} className="vd-spec" delay={Math.min(i, 7) * 60}>
                <span className="vd-spec-icone">
                  <Icon name={spec.icone} />
                </span>
                <div>
                  <dt>{spec.label}</dt>
                  <dd>{spec.valeur(v)}</dd>
                </div>
              </Reveal>
            ))}
          </dl>
        </section>

        <section className="vd-bloc">
          <Reveal>
            <p className="vd-surtitre">Description</p>
            <h2>À propos de la {v.modele}</h2>
            <p className="vd-texte">{v.description || "Aucune description disponible pour ce véhicule."}</p>
          </Reveal>

          
        </section>

        {similaires.length > 0 && (
          <section className="vd-bloc">
            <Reveal>
              <p className="vd-surtitre">À découvrir aussi</p>
              <h2>Autres voitures</h2>
            </Reveal>
            <div className="fl-grille">
              {similaires.map((autre, i) => (
                <CarCard key={autre.id} vehicule={autre} index={i} />
              ))}
            </div>
          </section>
        )}
      </div>

      <Footer />
    </div>
  );
}
