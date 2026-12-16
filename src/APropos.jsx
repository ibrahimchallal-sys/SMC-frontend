import { useEffect, useState } from "react";
import Header from "./components/Header.jsx";
import Footer from "./components/Footer.jsx";
import Reveal from "./components/Reveal.jsx";
import { Icon } from "./components/Icon.jsx";
import "./apropos.css";

const OBJECTIFS = [
  ["Réserver en ligne", "Le client cherche un véhicule et le réserve lui-même."],
  ["Zéro double réservation", "Une voiture ne peut pas être louée deux fois sur la même période."],
  ["Retards suivis", "Les retours en retard sont détectés et les pénalités calculées automatiquement."],
  ["Planning clair", "L’agence voit toutes ses réservations dans un calendrier."],
];

const ETAPES = [
  ["Inscrivez-vous", "Créez votre compte client en quelques instants."],
  ["Choisissez", "Filtrez par prix, marque, catégorie et disponibilité."],
  ["Réservez", "Indiquez vos dates : l’agence confirme votre demande."],
  ["Roulez", "Suivez votre réservation et recevez un rappel avant le retour."],
];

const ROLES = [
  ["Client", "S’inscrit, réserve, annule et consulte son historique."],
  ["Employé", "Confirme les réservations, enregistre les départs et les retours."],
  ["Administrateur", "Gère les véhicules, les catégories, les cautions, les utilisateurs et le taux de pénalité."],
];

const EQUIPE = ["Ibrahim CHALLAL", "Imrane SAADANE", "Seif-eddine MOUSSAID"];
const TAUX = 1.5; // taux par défaut, à charger depuis l'API

const initiales = (nom) =>
  nom
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((m) => m[0])
    .join("")
    .toUpperCase();

export default function APropos() {
  const [jours, setJours] = useState(2);
  const [prix, setPrix] = useState(300);

  useEffect(() => {
    document.title = "À propos — SMC CAR";
  }, []);
  const penalite = Math.ceil(jours) * prix * TAUX;

  return (
    <div className="apropos">
      <Header />

      <section className="ap-hero">
        <div className="ap-hero-glow" aria-hidden="true" />
        <div className="ap-hero-inner">
          <p className="ap-eyebrow">
            <Icon name="car" width="16" height="16" /> À propos de SMC CAR
          </p>
          <h1>
            La location de voitures, <em>sans papier</em> ni double réservation
          </h1>
          <p className="ap-hero-texte">
            Dans beaucoup d’agences, les réservations passent encore par le téléphone, le papier ou Excel. SMC CAR réunit
            les véhicules, les réservations et les retours dans une seule application web.
          </p>
        </div>
      </section>

      <section className="ap-section">
        <Reveal>
          <p className="ap-surtitre">Ce que nous visons</p>
          <h2>Nos objectifs</h2>
        </Reveal>
        <div className="ap-grille">
          {OBJECTIFS.map(([t, d], i) => (
            <Reveal key={t} as="article" className="ap-trait" delay={i * 80}>
              <span className="ap-num">0{i + 1}</span>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="ap-section ap-gris">
        <Reveal>
          <p className="ap-surtitre">En 4 étapes</p>
          <h2>Comment ça marche</h2>
        </Reveal>
        <ol className="ap-grille ap-etapes">
          {ETAPES.map(([t, d], i) => (
            <Reveal key={t} as="li" delay={i * 90}>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="ap-section ap-regles">
        <Reveal>
          <p className="ap-surtitre">Location & retard</p>
          <h2>Des règles claires</h2>
          <ul className="ap-liste">
            <li>Montant = nombre de jours × prix journalier.</li>
            <li>La date de fin doit être postérieure à la date de début.</li>
            <li>Annulation possible tant que la location n’a pas commencé.</li>
            <li>
              Pénalité = jours de retard × prix journalier × {TAUX.toLocaleString("fr-FR")}. Tout jour entamé est compté.
            </li>
          </ul>
        </Reveal>
        <Reveal className="ap-calcul" delay={120}>
          <h3>Simuler une pénalité de retard</h3>
          <label>
            Jours de retard
            <input type="number" min="0" value={jours} onChange={(e) => setJours(Math.max(0, +e.target.value))} />
          </label>
          <label>
            Prix journalier (DH)
            <input type="number" min="0" value={prix} onChange={(e) => setPrix(Math.max(0, +e.target.value))} />
          </label>
          <output>{penalite.toLocaleString("fr-FR")} DH</output>
        </Reveal>
      </section>

      <section className="ap-section ap-sombre">
        <div className="ap-sombre-glow" aria-hidden="true" />
        <Reveal>
          <p className="ap-surtitre">Une seule plateforme</p>
          <h2>Une application pour toute l’agence</h2>
        </Reveal>
        <div className="ap-grille">
          {ROLES.map(([t, d], i) => (
            <Reveal key={t} as="article" className="ap-trait" delay={i * 80}>
              <h3>{t}</h3>
              <p>{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="ap-section">
        <Reveal>
          <p className="ap-surtitre">L’équipe</p>
          <h2>Notre équipe</h2>
          <p className="ap-intro">Étudiants en Ingénierie Informatique et Réseaux (3IIR, groupe G8) à l’EMSI, année 2026–2027.</p>
        </Reveal>
        <div className="ap-grille">
          {EQUIPE.map((nom, i) => (
            <Reveal key={nom} as="article" className="ap-membre" delay={i * 90}>
              <span aria-hidden="true">{initiales(nom)}</span>
              <h3>{nom}</h3>
            </Reveal>
          ))}
        </div>
        <Reveal className="ap-encadrement">
          <p>
            Projet encadré par <strong>M. Youness TACE</strong>.
          </p>
          <p className="ap-tech">Réalisé avec React, Symfony et Supabase.</p>
        </Reveal>
      </section>

      <Footer />
    </div>
  );
}
