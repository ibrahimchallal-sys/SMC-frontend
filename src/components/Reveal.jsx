import { useEffect, useRef, useState } from "react";

// Ajoute la classe `is-visible` quand l'élément entre dans l'écran.
export default function Reveal({ as: Balise = "div", delay = 0, className = "", style, children, ...reste }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const noeud = ref.current;
    if (!noeud || typeof IntersectionObserver === "undefined") return undefined;

    const observateur = new IntersectionObserver(
      (entrees) => {
        entrees.forEach((entree) => {
          if (entree.isIntersecting) {
            setVisible(true);
            observateur.unobserve(entree.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    observateur.observe(noeud);
    return () => observateur.disconnect();
  }, []);

  return (
    <Balise
      ref={ref}
      className={`reveal ${visible ? "is-visible" : ""} ${className}`.trim()}
      {...reste}
      style={{ "--d": `${delay}ms`, ...style }}
    >
      {children}
    </Balise>
  );
}
