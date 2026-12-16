import { useEffect, useRef } from "react";
import lottie from "lottie-web/build/player/lottie_light.js";
import animationVoiture from "../assets/lotties/car-green.json";

// Animation Lottie « voiture » affichée à côté des formulaires de connexion / inscription.
// On utilise le build « light » de lottie-web (SVG seul, sans expressions ni eval).
export default function LottieCar({ className = "" }) {
  const conteneur = useRef(null);

  useEffect(() => {
    const noeud = conteneur.current;
    if (!noeud) return undefined;

    const mouvementReduit =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animation;
    try {
      animation = lottie.loadAnimation({
        container: noeud,
        renderer: "svg",
        loop: true,
        autoplay: !mouvementReduit,
        animationData: animationVoiture,
        rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
      });
    } catch {
      return undefined;
    }

    if (mouvementReduit) {
      animation.addEventListener("DOMLoaded", () => animation.goToAndStop(90, true));
    }

    return () => animation.destroy();
  }, []);

  return (
    <div
      ref={conteneur}
      className={`lottie-voiture ${className}`.trim()}
      role="img"
      aria-label="Voiture illustrée animée"
    />
  );
}
