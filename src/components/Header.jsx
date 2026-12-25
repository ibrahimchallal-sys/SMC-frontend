import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import Logo from "./Logo.jsx";
import { Icon } from "./Icon.jsx";
import { espacePourRole, logout } from "../api/auth.js";
import useUtilisateur from "../hooks/useUtilisateur.js";

const LIENS = [
  { to: "/", label: "Accueil", end: true },
  { to: "/voitures", label: "Nos voitures" },
  { to: "/a-propos", label: "À propos" },
];

export default function Header({ children }) {
  const [ouvert, setOuvert] = useState(false);
  const [scrolle, setScrolle] = useState(false);
  const [menuProfil, setMenuProfil] = useState(false);
  const menuRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const utilisateur = useUtilisateur();

  const deconnexion = () => {
    logout();
    setMenuProfil(false);
    setOuvert(false);
    navigate("/");
  };

  useEffect(() => {
    if (!menuProfil) return;
    const onDoc = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuProfil(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenuProfil(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuProfil]);

  // Conserve la destination demandée (checkout) entre connexion et inscription.
  let cibleRetour = null;
  if (location.pathname.startsWith("/reserver/")) {
    cibleRetour = `${location.pathname}${location.search}`;
  } else if (location.pathname === "/connexion" || location.pathname === "/inscription") {
    cibleRetour = new URLSearchParams(location.search).get("redirect");
  }
  const retourReservation = cibleRetour ? `?redirect=${encodeURIComponent(cibleRetour)}` : "";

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
          ) : utilisateur ? (
            <div className="header-actions">
              <div className="profil-dropdown" ref={menuRef}>
                <button
                  type="button"
                  className="profil-toggle"
                  aria-haspopup="menu"
                  aria-expanded={menuProfil}
                  onClick={() => setMenuProfil((v) => !v)}
                >
                  <Icon name="user" width="18" height="18" />
                  <span className="profil-nom">
                    {utilisateur.nom?.trim().split(/\s+/)[0] || "Mon espace"}
                  </span>
                  <span className="profil-chevron" aria-hidden="true">▾</span>
                </button>
                {menuProfil && (
                  <div className="profil-menu" role="menu">
                    <Link
                      to={espacePourRole(utilisateur)}
                      className="profil-item"
                      role="menuitem"
                      onClick={() => {
                        setMenuProfil(false);
                        setOuvert(false);
                      }}
                    >
                      <Icon name="gauge" width="16" height="16" />
                      Mon espace
                    </Link>
                    <button
                      type="button"
                      className="profil-item"
                      role="menuitem"
                      onClick={deconnexion}
                    >
                      <Icon name="logout" width="16" height="16" />
                      Se déconnecter
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="header-actions">
              {location.pathname !== "/connexion" && (
                <Link
                  to={`/connexion${retourReservation}`}
                  className={location.pathname === "/inscription" ? "btn ghost petit" : "header-lien"}
                  onClick={() => setOuvert(false)}
                >
                  Se connecter
                </Link>
              )}
              {location.pathname !== "/inscription" && (
                <Link to={`/inscription${retourReservation}`} className="btn petit" onClick={() => setOuvert(false)}>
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
