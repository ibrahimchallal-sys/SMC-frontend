import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import CarImage from "../components/CarImage.jsx";
import CarCard from "../components/CarCard.jsx";
import Reveal from "../components/Reveal.jsx";
import { Icon } from "../components/Icon.jsx";
import { VEHICULES, etatSlug, formatDate, formatKm, formatPrix, trouverVehicule } from "../data/vehicules.js";

const SPECS = [
  { cle: "kilometrage", label: "Kilométrage", icone: "gauge", valeur: (v) => formatKm(v.kilometrage) },
  { cle: "type_carburant", label: "Carburant", icone: "fuel", valeur: (v) => v.type_carburant },
  { cle: "boite_vitesse", label: "Boîte de vitesses", icone: "gear", valeur: (v) => v.boite_vitesse },
  { cle: "type_voiture", label: "Type de voiture", icone: "car", valeur: (v) => v.type_voiture },
  { cle: "categorie", label: "Catégorie", icone: "layers", valeur: (v) => v.categorie },
  { cle: "marque", label: "Marque", icone: "tag", valeur: (v) => v.marque },
  { cle: "matricule", label: "Matricule", icone: "hash", valeur: (v) => v.matricule },
  { cle: "created_at", label: "Ajouté le", icone: "calendar", valeur: (v) => formatDate(v.created_at) },
];

const CHAMPS_TECHNIQUES = [
  ["id", "UUID"],
  ["matricule", "varchar"],
  ["modele", "varchar"],
  ["prix_jour", "numeric"],
  ["etat", "varchar"],
  ["marque", "varchar (marque_id)"],
  ["categorie", "varchar (categorie_id)"],
  ["created_at", "timestamptz"],
  ["kilometrage", "int4"],
  ["type_carburant", "varchar (type_carburant_id)"],
  ["boite_vitesse", "varchar (boite_vitesse_id)"],
  ["type_voiture", "text"],
];

function vehiculesSimilaires(v) {
  const memeCategorie = VEHICULES.filter((x) => x.id !== v.id && x.categorie === v.categorie);
  const autres = VEHICULES.filter((x) => x.id !== v.id && x.categorie !== v.categorie);
  return [...memeCategorie, ...autres].slice(0, 3);
}

export default function VehiculeDetail() {
  const { id } = useParams();
  const [demande, setDemande] = useState(false);
  const vehicule = trouverVehicule(id);

  useEffect(() => {
    document.title = vehicule ? `${vehicule.modele} — SMC CAR` : "Véhicule introuvable — SMC CAR";
  }, [vehicule]);

  if (!vehicule) {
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
  const similaires = vehiculesSimilaires(v);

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
            <span className={`etat etat-${etatSlug(v.etat)}`}>{v.etat}</span>
            <span className="car-plate">{v.matricule}</span>
          </Reveal>

          <Reveal className="vd-infos" delay={120}>
            <p className="fl-eyebrow">
              {v.marque} · {v.categorie}
            </p>
            <h1>{v.modele}</h1>
            <p className="vd-type">{v.type_voiture}</p>
            <p className="vd-description">{v.description}</p>

            <div className="vd-prix">
              <div>
                <strong>{formatPrix(v.prix_jour)}</strong>
                <span>/ jour</span>
              </div>
              <p>Assurance et entretien inclus · Kilométrage {formatKm(v.kilometrage)}</p>
            </div>

            <div className="vd-actions">
              <button type="button" className="btn" onClick={() => setDemande(true)} disabled={v.etat !== "Disponible"}>
                {v.etat === "Disponible" ? (
                  <>
                    Réserver ce véhicule <Icon name="arrow" width="18" height="18" />
                  </>
                ) : (
                  `Indisponible (${v.etat})`
                )}
              </button>
              <Link to="/voitures" className="btn ghost">
                <Icon name="back" width="18" height="18" /> Toute la flotte
              </Link>
            </div>

            {demande && (
              <p className="vd-confirmation" role="status">
                <Icon name="check" width="18" height="18" /> Votre demande pour la <strong>{v.modele}</strong> (
                {v.matricule}) a bien été enregistrée. Notre équipe vous contactera pour confirmer les dates.
              </p>
            )}

            <dl className="vd-mini">
              <div>
                <dt>Matricule</dt>
                <dd>{v.matricule}</dd>
              </div>
              <div>
                <dt>État</dt>
                <dd>{v.etat}</dd>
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
            <p className="vd-texte">{v.description}</p>
          </Reveal>

          <Reveal className="vd-technique" delay={100}>
            <h3>Informations techniques</h3>
            <div className="vd-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Champ</th>
                    <th scope="col">Valeur</th>
                    <th scope="col">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {CHAMPS_TECHNIQUES.map(([champ, type]) => (
                    <tr key={champ}>
                      <th scope="row">{champ}</th>
                      <td>
                        {champ === "created_at"
                          ? new Date(v.created_at).toISOString()
                          : champ === "prix_jour"
                            ? `${v.prix_jour}`
                            : String(v[champ])}
                      </td>
                      <td>{type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
