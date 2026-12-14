import { useState } from "react";
import { Link } from "react-router-dom";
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

export default function APropos() {
  const [jours, setJours] = useState(2);
  const [prix, setPrix] = useState(300);
  const penalite = Math.ceil(jours) * prix * TAUX;

  return (
    <div className="apropos">
      <header className="ap-barre">
        <Link to="/" className="ap-logo">SMC <b>CAR</b></Link>
        <Link to="/">Retour à l’accueil</Link>
      </header>

      <section className="ap-hero">
        <h1>La location de voitures, sans papier ni double réservation</h1>
        <p>
          Dans beaucoup d’agences, les réservations passent encore par le téléphone, le papier ou Excel.
          SMC CAR réunit les véhicules, les réservations et les retours dans une seule application web.
        </p>
      </section>

      <section className="ap-section">
        <h2>Nos objectifs</h2>
        <div className="ap-grille">
          {OBJECTIFS.map(([t, d]) => <article key={t} className="ap-trait"><h3>{t}</h3><p>{d}</p></article>)}
        </div>
      </section>

      <section className="ap-section ap-gris">
        <h2>Comment ça marche</h2>
        <ol className="ap-grille">
          {ETAPES.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}
        </ol>
      </section>

      <section className="ap-section ap-regles">
        <div>
          <h2>Des règles claires</h2>
          <ul>
            <li>Montant = nombre de jours × prix journalier.</li>
            <li>La date de fin doit être postérieure à la date de début.</li>
            <li>Annulation possible tant que la location n’a pas commencé.</li>
            <li>Pénalité = jours de retard × prix journalier × {TAUX.toLocaleString("fr-FR")}. Tout jour entamé est compté.</li>
          </ul>
        </div>
        <div className="ap-calcul">
          <h3>Simuler une pénalité de retard</h3>
          <label>Jours de retard
            <input type="number" min="0" value={jours} onChange={(e) => setJours(Math.max(0, +e.target.value))} />
          </label>
          <label>Prix journalier (DH)
            <input type="number" min="0" value={prix} onChange={(e) => setPrix(Math.max(0, +e.target.value))} />
          </label>
          <output>{penalite.toLocaleString("fr-FR")} DH</output>
        </div>
      </section>

      <section className="ap-section ap-sombre">
        <h2>Une application pour toute l’agence</h2>
        <div className="ap-grille">
          {ROLES.map(([t, d]) => <article key={t} className="ap-trait"><h3>{t}</h3><p>{d}</p></article>)}
        </div>
      </section>

      <section className="ap-section">
        <h2>Notre équipe</h2>
        <p>Étudiants en Ingénierie Informatique et Réseaux (3IIR, groupe G8) à l’EMSI, année 2026–2027.</p>
        <div className="ap-grille">
          {EQUIPE.map((nom) => (
            <article key={nom} className="ap-membre">
              <span aria-hidden="true">{nom.split(" ").map((m) => m[0]).join("")}</span>
              <h3>{nom}</h3>
            </article>
          ))}
        </div>
        <p>Projet encadré par <strong>M. Youness TACE</strong>.</p>
        <p className="ap-tech">Réalisé avec React, Symfony et Supabase.</p>
      </section>

      <footer className="ap-pied">© {new Date().getFullYear()} SMC CAR</footer>
    </div>
  );
}
