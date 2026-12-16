import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";

const ANNEE = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Logo compact />
          <p>Location de voitures au Maroc : des tarifs clairs, une flotte fiable et un programme de fidélité.</p>
        </div>
        <nav className="footer-liens" aria-label="Liens de pied de page">
          <Link to="/">Accueil</Link>
          <Link to="/voitures">Nos voitures</Link>
          <Link to="/a-propos">À propos</Link>
          <Link to="/connexion">Connexion</Link>
          <Link to="/inscription">Inscription</Link>
        </nav>
      </div>
      <div className="footer-bas">© {ANNEE} SMC CAR — Tous droits réservés.</div>
    </footer>
  );
}
