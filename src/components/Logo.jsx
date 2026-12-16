import { useState } from "react";
import { Link } from "react-router-dom";

export default function Logo({ compact = false, to = "/" }) {
  const [erreur, setErreur] = useState(false);

  return (
    <Link to={to} className={compact ? "logo logo--compact" : "logo"} aria-label="SMC CAR, accueil">
      <span className="logo-chip">
        {erreur ? (
          <span className="logo-repli">
            SMC <b>CAR</b>
          </span>
        ) : (
          <img
            src="/Logo.png"
            alt="SMC CAR"
            width="142"
            height="142"
            onError={() => setErreur(true)}
          />
        )}
      </span>
    </Link>
  );
}
