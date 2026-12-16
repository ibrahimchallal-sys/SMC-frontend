import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import LottieCar from "./LottieCar.jsx";
import { Icon } from "./Icon.jsx";

// Mise en page commune aux pages /connexion et /inscription :
// un panneau visuel avec l'animation Lottie de la voiture + la carte du formulaire.
export default function AuthLayout({ variante, eyebrow, titre, points, cote, children }) {
  return (
    <div className={`auth-page auth-page--${variante}`}>
      <Header />

      <main className="auth-main">
        <div className="auth-grid">
          <aside className="auth-visual" aria-label="Présentation SMC CAR">
            <div className="auth-visual-glow" aria-hidden="true" />
            <div className="auth-visual-tete">
              <p className="auth-eyebrow">
                <Icon name="car" width="16" height="16" /> {eyebrow}
              </p>
              <h2>{titre}</h2>
            </div>

            <div className="auth-lottie-cadre">
              <LottieCar />
            </div>

            <ul className="auth-points">
              {points.map((point, i) => (
                <li key={point} style={{ "--i": i }}>
                  <Icon name="check" width="16" height="16" /> {point}
                </li>
              ))}
            </ul>

            <p className="auth-visual-note">
              <Icon name="shield" width="16" height="16" /> {cote}
            </p>
          </aside>

          <section className="auth-panel">{children}</section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
