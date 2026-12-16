import { Link } from "react-router-dom";
import CarImage from "./CarImage.jsx";
import Reveal from "./Reveal.jsx";
import { Icon } from "./Icon.jsx";
import { etatSlug, formatKm, formatPrix } from "../data/vehicules.js";

export default function CarCard({ vehicule, index = 0, prix, extra }) {
  const { id, modele, marque, categorie, etat, matricule, prix_jour, image_url } = vehicule;
  const url = `/voitures/${id}`;

  return (
    <Reveal as="article" className="car-card" delay={Math.min(index, 8) * 70}>
      <Link to={url} className="car-media" aria-label={`Voir les détails de ${modele}`} tabIndex={-1}>
        <CarImage src={image_url} alt={modele} />
        <span className={`etat etat-${etatSlug(etat)}`}>{etat}</span>
        <span className="car-plate">{matricule}</span>
      </Link>

      <div className="car-body">
        <p className="car-cat">
          {marque} · {categorie}
        </p>
        <h3>{modele}</h3>

        <ul className="car-specs" aria-label="Caractéristiques principales">
          <li>
            <Icon name="fuel" /> {vehicule.type_carburant}
          </li>
          <li>
            <Icon name="gear" /> {vehicule.boite_vitesse}
          </li>
          <li>
            <Icon name="gauge" /> {formatKm(vehicule.kilometrage)}
          </li>
          <li>
            <Icon name="car" /> {vehicule.type_voiture}
          </li>
        </ul>

        <div className="car-foot">
          <p className="car-price">
            <strong>{prix ?? formatPrix(prix_jour)}</strong>
            <span>/ jour</span>
            {extra && <span className="car-extra">{extra}</span>}
          </p>
          <Link to={url} className="btn petit">
            Détails <Icon name="arrow" width="16" height="16" />
          </Link>
        </div>
      </div>
    </Reveal>
  );
}
