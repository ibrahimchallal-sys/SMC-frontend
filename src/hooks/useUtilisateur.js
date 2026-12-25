import { useEffect, useState } from "react";
import { getUtilisateur } from "../api/auth.js";

// Utilisateur connecté (localStorage), mis à jour quand la session change (login/logout/401).
export default function useUtilisateur() {
  const [utilisateur, setUtilisateur] = useState(getUtilisateur);

  useEffect(() => {
    const maj = () => setUtilisateur(getUtilisateur());
    window.addEventListener("smc-auth", maj);
    window.addEventListener("storage", maj);
    return () => {
      window.removeEventListener("smc-auth", maj);
      window.removeEventListener("storage", maj);
    };
  }, []);

  return utilisateur;
}
