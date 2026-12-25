import { useEffect, useMemo, useState } from "react";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import CarCard from "../components/CarCard.jsx";
import Reveal from "../components/Reveal.jsx";
import { Icon } from "../components/Icon.jsx";
import { fetchVehicules, messageErreurApi } from "../api/vehicules.js";
import {
  boiteCodeLabel,
  boiteLabel,
  carburantCodeLabel,
  carburantLabel,
  estDisponible,
  etatLabel,
  etatSlug,
  formatPrix,
  typeVoitureLabel,
} from "../data/vehicules.js";

const FILTRES_VIDES = { q: "", marque: "", categorie: "", carburant: "", boite: "", etat: "", tri: "defaut" };

const normaliser = (texte) =>
  String(texte ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

export default function Vehicules() {
  const [vehicules, setVehicules] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recharger, setRecharger] = useState(0);
  const [filtres, setFiltres] = useState(FILTRES_VIDES);

  useEffect(() => {
    document.title = "Nos voitures — SMC CAR";
  }, []);

  useEffect(() => {
    let actif = true;
    setChargement(true);
    setErreur("");

    fetchVehicules()
      .then((liste) => {
        if (actif) setVehicules(liste);
      })
      .catch((e) => {
        if (actif) {
          setVehicules([]);
          setErreur(messageErreurApi(e));
        }
      })
      .finally(() => {
        if (actif) setChargement(false);
      });

    return () => {
      actif = false;
    };
  }, [recharger]);

  const options = useMemo(() => {
    const marques = [...new Set(vehicules.map((v) => v.marque).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "fr")
    );
    const categories = [...new Set(vehicules.map((v) => v.categorie).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "fr")
    );
    const carburants = [...new Set(vehicules.map((v) => v.type_carburant).filter(Boolean))].sort((a, b) =>
      carburantCodeLabel(a).localeCompare(carburantCodeLabel(b), "fr")
    );
    const boites = [...new Set(vehicules.map((v) => v.boite_vitesse).filter(Boolean))].sort((a, b) =>
      boiteCodeLabel(a).localeCompare(boiteCodeLabel(b), "fr")
    );
    const etats = [...new Set(vehicules.map((v) => etatSlug(v.etat)).filter(Boolean))].sort((a, b) =>
      etatLabel(a).localeCompare(etatLabel(b), "fr")
    );
    return { marques, categories, carburants, boites, etats };
  }, [vehicules]);

  const maj = (e) => setFiltres((f) => ({ ...f, [e.target.name]: e.target.value }));
  const reinitialiser = () => setFiltres(FILTRES_VIDES);

  const filtresActifs = Object.entries(filtres).some(([cle, valeur]) => cle !== "tri" && valeur !== "");

  const resultats = useMemo(() => {
    const requete = normaliser(filtres.q.trim());
    const liste = vehicules.filter((v) => {
      const correspondTexte =
        !requete ||
        normaliser(
          `${v.modele} ${v.marque ?? ""} ${v.matricule} ${v.categorie ?? ""} ${typeVoitureLabel(v)} ${carburantLabel(v)} ${boiteLabel(v)}`
        ).includes(requete);

      return (
        correspondTexte &&
        (!filtres.marque || v.marque === filtres.marque) &&
        (!filtres.categorie || v.categorie === filtres.categorie) &&
        (!filtres.carburant || v.type_carburant === filtres.carburant) &&
        (!filtres.boite || v.boite_vitesse === filtres.boite) &&
        (!filtres.etat || etatSlug(v.etat) === filtres.etat)
      );
    });

    switch (filtres.tri) {
      case "prix-asc":
        return [...liste].sort((a, b) => Number(a.prix_jour) - Number(b.prix_jour));
      case "prix-desc":
        return [...liste].sort((a, b) => Number(b.prix_jour) - Number(a.prix_jour));
      case "km":
        return [...liste].sort((a, b) => Number(a.kilometrage) - Number(b.kilometrage));
      default:
        return liste;
    }
  }, [filtres, vehicules]);

  const disponibles = vehicules.filter(estDisponible).length;
  const prixMini = vehicules.length ? Math.min(...vehicules.map((v) => Number(v.prix_jour))) : null;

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
              <strong>{chargement ? "…" : vehicules.length}</strong>
              <span>véhicules</span>
            </div>
            <div>
              <strong>{chargement ? "…" : disponibles}</strong>
              <span>disponibles</span>
            </div>
            <div>
              <strong>{prixMini !== null ? formatPrix(prixMini) : "—"}</strong>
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
                {options.marques.map((m) => (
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
                {options.categories.map((c) => (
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
                {options.carburants.map((c) => (
                  <option key={c} value={c}>
                    {carburantCodeLabel(c)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Boîte</span>
              <select name="boite" value={filtres.boite} onChange={maj}>
                <option value="">Toutes</option>
                {options.boites.map((b) => (
                  <option key={b} value={b}>
                    {boiteCodeLabel(b)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>État</span>
              <select name="etat" value={filtres.etat} onChange={maj}>
                <option value="">Tous</option>
                {options.etats.map((e) => (
                  <option key={e} value={e}>
                    {etatLabel(e)}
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
              {chargement ? (
                "Chargement de la flotte…"
              ) : erreur && vehicules.length === 0 ? (
                "Flotte indisponible"
              ) : (
                <>
                  <strong>{resultats.length}</strong> véhicule{resultats.length > 1 ? "s" : ""}
                  {filtresActifs ? " correspondant à votre recherche" : " dans la flotte"}
                </>
              )}
            </p>
            {filtresActifs && (
              <button type="button" className="fl-reset" onClick={reinitialiser}>
                <Icon name="reset" width="16" height="16" /> Réinitialiser les filtres
              </button>
            )}
          </div>
        </Reveal>

        {chargement && vehicules.length === 0 ? (
          <Reveal className="fl-vide" role="status" aria-live="polite">
            <Icon name="car" width="40" height="40" />
            <h2>Chargement de la flotte…</h2>
            <p>Les véhicules sont récupérés depuis la base de données.</p>
          </Reveal>
        ) : erreur && vehicules.length === 0 ? (
          <Reveal className="fl-vide" role="alert">
            <Icon name="car" width="40" height="40" />
            <h2>Impossible de charger les véhicules</h2>
            <p>{erreur}</p>
            <button type="button" className="btn" onClick={() => setRecharger((n) => n + 1)}>
              Réessayer
            </button>
          </Reveal>
        ) : resultats.length > 0 ? (
          <div className="fl-grille">
            {resultats.map((v, i) => (
              <CarCard key={v.id} vehicule={v} index={i} />
            ))}
          </div>
        ) : vehicules.length === 0 ? (
          <Reveal className="fl-vide">
            <Icon name="car" width="40" height="40" />
            <h2>Aucun véhicule dans la flotte</h2>
            <p>La base de données ne contient aucun véhicule pour le moment.</p>
          </Reveal>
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
