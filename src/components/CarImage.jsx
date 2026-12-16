import { useState } from "react";
import { Icon } from "./Icon.jsx";

// Affiche la photo d'un véhicule ; si elle ne charge pas, montre un visuel de repli.
export default function CarImage({ src, alt }) {
  const [erreur, setErreur] = useState(false);

  if (!src || erreur) {
    return (
      <div className="car-fallback" role="img" aria-label={alt}>
        <Icon name="car" width="52" height="52" />
        <span>{alt}</span>
      </div>
    );
  }

  return <img src={src} alt={alt} loading="lazy" onError={() => setErreur(true)} />;
}
