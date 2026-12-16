import { useEffect } from "react";
import { Link } from "react-router-dom";
import Header from "../components/Header.jsx";
import Footer from "../components/Footer.jsx";
import { Icon } from "../components/Icon.jsx";

export default function NotFound() {
  useEffect(() => {
    document.title = "Page introuvable — SMC CAR";
  }, []);

  return (
    <div className="page page-voitures">
      <Header />
      <section className="vd-absent">
        <p className="fl-eyebrow">
          <Icon name="car" width="16" height="16" /> Erreur 404
        </p>
        <h1>Page introuvable</h1>
        <p>La page que vous cherchez n’existe pas ou a été déplacée.</p>
        <Link to="/" className="btn">
          <Icon name="back" width="18" height="18" /> Retour à l’accueil
        </Link>
      </section>
      <Footer />
    </div>
  );
}
