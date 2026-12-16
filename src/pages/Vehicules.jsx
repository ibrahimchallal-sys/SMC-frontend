import { useEffect, useMemo, useState } from "react";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import CarCard from "../components/CarCard.jsx";
import Reveal from "../components/Reveal.jsx";
import { Icon } from "../components/Icon.jsx";
import { VEHICULES, formatPrix } from "../data/vehicules.js";

const FILTRES_VIDES = { q: "", marque: "", categorie: "", carburant: "", boite: "", etat: "", tri: "defaut" };

const uniques = (cle) => [...new Set(VEHICULES.map((v) => v[cle]))].sort((a, b) => a.localeCompare(b, "fr"));

const MARQUES = uniques("marque");
const CATEGORIES = uniques("categorie");
const CARBURANTS = uniques("type_carburant");
const BOITES = uniques("boite_vitesse");
const ETATS = uniques("etat");

const normaliser = (texte) =>
  texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export default function Vehicules() {
  const [filtres, setFiltres] = useState(FILTRES_VIDES);

  useEffect(() => {
    document.title = "Nos voitures — SMC CAR";
  }, []);

  const maj = (e) => setFiltres((f) => ({ ...f, [e.target.name]: e.target.value }));
  const reinitialiser = () => setFiltres(FILTRES_VIDES);

  const filtresActifs = Object.entries(filtres).some(([cle, valeur]) => cle !== "tri" && valeur !== "");

  const resultats = useMemo(() => {
    const requete = normaliser(filtres.q.trim());
    const liste = VEHICULES.filter((v) => {
      const correspondTexte =
        !requete ||
        normaliser(`${v.modele} ${v.marque} ${v.matricule} ${v.categorie} ${v.type_voiture}`).includes(requete);
      return (
        correspondTexte &&
        (!filtres.marque || v.marque === filtres.marque) &&
        (!filtres.categorie || v.categorie === filtres.categorie) &&
        (!filtres.carburant || v.type_carburant === filtres.carburant) &&
        (!filtres.boite || v.boite_vitesse === filtres.boite) &&
        (!filtres.etat || v.etat === filtres.etat)
      );
    });

    switch (filtres.tri) {
      case "prix-asc":
        return [...liste].sort((a, b) => a.prix_jour - b.prix_jour);
      case "prix-desc":
        return [...liste].sort((a, b) => b.prix_jour - a.prix_jour);
      case "km":
        return [...liste].sort((a, b) => a.kilometrage - b.kilometrage);
      default:
        return liste;
    }
  }, [filtres]);

  const disponibles = VEHICULES.filter((v) => v.etat === "Disponible").length;
  const prixMini = Math.min(...VEHICULES.map((v) => v.prix_jour));

  return (
    <div className="page page-voitures">
      <Header />

      <section className="fl-hero">
        <div className="fl-hero-glow" aria-hidden="true" />
        <div className="fl-hero-inner">
          <p className="fl-eyebrow" style={{ "--i": 0 }}>
            <Icon name="car" width="16" height="16" /> Notre flotte
          </p>
          <h1>
            <span style={{ "--i": 1 }}>Choisissez votre voiture,</span>{" "}
            <span style={{ "--i": 2 }}>
              prenez <em>la route.</em>
            </span>
          </h1>
          <p className="fl-hero-texte" style={{ "--i": 3 }}>
            Des citadines économiques aux SUV robustes : chaque véhicule est entretenu, assuré et prêt à partir.
            Comparez, filtrez et découvrez la fiche complète de chaque voiture.
          </p>
          <div className="fl-stats" style={{ "--i": 4 }}>
            <div>
              <strong>{VEHICULES.length}</strong>
              <span>véhicules</span>
            </div>
            <div>
              <strong>{disponibles}</strong>
              <span>disponibles</span>
            </div>
            <div>
              <strong>{formatPrix(prixMini)}</strong>
              <span>à partir de / jour</span>
            </div>
          </div>
        </div>
      </section>

      <section className="fl-section" id="liste">
        <Reveal className="fl-toolbar">
          <div className="fl-search">
            <Icon name="search" width="18" height="18" />
            <input
              type="search"
              name="q"
              value={filtres.q}
              onChange={maj}
              placeholder="Rechercher un modèle, une marque, une matricule…"
              aria-label="Rechercher un véhicule"
            />
          </div>

          <div className="fl-selects">
            <label>
              <span>Marque</span>
              <select name="marque" value={filtres.marque} onChange={maj}>
                <option value="">Toutes</option>
                {MARQUES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Catégorie</span>
              <select name="categorie" value={filtres.categorie} onChange={maj}>
                <option value="">Toutes</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Carburant</span>
              <select name="carburant" value={filtres.carburant} onChange={maj}>
                <option value="">Tous</option>
                {CARBURANTS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Boîte</span>
              <select name="boite" value={filtres.boite} onChange={maj}>
                <option value="">Toutes</option>
                {BOITES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>État</span>
              <select name="etat" value={filtres.etat} onChange={maj}>
                <option value="">Tous</option>
                {ETATS.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Trier par</span>
              <select name="tri" value={filtres.tri} onChange={maj}>
                <option value="defaut">Sélection</option>
                <option value="prix-asc">Prix croissant</option>
                <option value="prix-desc">Prix décroissant</option>
                <option value="km">Kilométrage</option>
              </select>
            </label>
          </div>

          <div className="fl-toolbar-bas">
            <p role="status" aria-live="polite">
              <strong>{resultats.length}</strong> véhicule{resultats.length > 1 ? "s" : ""}
              {filtresActifs ? " correspondant à votre recherche" : " dans la flotte"}
            </p>
            {filtresActifs && (
              <button type="button" className="fl-reset" onClick={reinitialiser}>
                <Icon name="reset" width="16" height="16" /> Réinitialiser les filtres
              </button>
            )}
          </div>
        </Reveal>

        {resultats.length > 0 ? (
          <div className="fl-grille">
            {resultats.map((v, i) => (
              <CarCard key={v.id} vehicule={v} index={i} />
            ))}
          </div>
        ) : (
          <Reveal className="fl-vide">
            <Icon name="search" width="40" height="40" />
            <h2>Aucun véhicule ne correspond</h2>
            <p>Essayez de modifier vos filtres ou réinitialisez la recherche pour revoir toute la flotte.</p>
            <button type="button" className="btn" onClick={reinitialiser}>
              Voir tous les véhicules
            </button>
          </Reveal>
        )}
      </section>

      <Footer />
    </div>
  );
}
