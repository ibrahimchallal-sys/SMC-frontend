import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import Logo from "./Logo.jsx";
import { Icon } from "./Icon.jsx";

const LIENS = [
  { to: "/", label: "Accueil", end: true },
  { to: "/voitures", label: "Nos voitures" },
  { to: "/a-propos", label: "À propos" },
];

export default function Header({ children }) {
  const [ouvert, setOuvert] = useState(false);
  const [scrolle, setScrolle] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const maj = () => setScrolle(window.scrollY > 12);
    maj();
    window.addEventListener("scroll", maj, { passive: true });
    return () => window.removeEventListener("scroll", maj);
  }, []);

  const classes = ["site-header", scrolle ? "scrolled" : "", ouvert ? "open" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <header className={classes}>
      <div className="header-inner">
        <Logo />
        <div className={ouvert ? "header-collapse open" : "header-collapse"}>
          <nav className="site-nav" id="navigation-principale" aria-label="Navigation principale">
            {LIENS.map((lien) => (
              <NavLink key={lien.to} to={lien.to} end={lien.end} onClick={() => setOuvert(false)}>
                {lien.label}
              </NavLink>
            ))}
          </nav>

          {children ? (
            <div className="header-actions">{children}</div>
          ) : (
            <div className="header-actions">
              {location.pathname !== "/connexion" && (
                <Link
                  to="/connexion"
                  className={location.pathname === "/inscription" ? "btn ghost petit" : "header-lien"}
                  onClick={() => setOuvert(false)}
                >
                  Se connecter
                </Link>
              )}
              {location.pathname !== "/inscription" && (
                <Link to="/inscription" className="btn petit" onClick={() => setOuvert(false)}>
                  S’inscrire <Icon name="arrow" width="16" height="16" />
                </Link>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={ouvert}
          aria-controls="navigation-principale"
          aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setOuvert((v) => !v)}
        >
          <span />
        </button>
      </div>
    </header>
  );
}
