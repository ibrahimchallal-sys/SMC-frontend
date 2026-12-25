import { useEffect, useState } from "react";

const MS = 864e5;
const mad = (n) => `${Math.round(n).toLocaleString("fr-FR")} DH`;
const date = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

function Photo({ v }) {
  const [erreur, setErreur] = useState(false);
  const alt = v ? `${v.marque || ""} ${v.modele || ""}`.trim() || "Véhicule" : "Véhicule";
  if (!v?.image_url || erreur) return <div className="d-photo-vide">{alt}</div>;
  return <img src={v.image_url} alt={alt} loading="lazy" onError={() => setErreur(true)} />;
}

export default function CompteRebours({ enCours, vehiculeDe, penalite, tauxPenalite, setModal }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!enCours) return null;
  const diff = new Date(enCours.date_fin_prevue) - now;
  const abs = Math.abs(diff);
  const parts = [
    ["Jours", Math.floor(abs / MS)],
    ["Heures", Math.floor((abs % MS) / 36e5)],
    ["Min", Math.floor((abs % 36e5) / 6e4)],
    ["Sec", Math.floor((abs % 6e4) / 1e3)],
  ];
  const p = penalite(enCours);
  const v = vehiculeDe(enCours);
  const prixJour = Number(enCours.prix_jour ?? v?.prix_jour) || 0;

  return (
    <section className="d-carte d-enCours">
      <div className="d-photo-grande"><Photo v={v} /></div>
      <div>
        <p className="d-surtitre">Location en cours · {enCours.id}</p>
        <h2>{v ? `${v.marque || ""} ${v.modele || ""}`.trim() : "Véhicule"}</h2>
        <p>Du {date(enCours.date_debut)} au {date(enCours.date_fin_prevue)} · {enCours.lieu || ""}</p>
        <p className="d-etiq">{diff >= 0 ? "Retour prévu dans" : "En retard depuis"}</p>
        <div className={diff >= 0 ? "d-compte" : "d-compte retard"} role="timer">
          {parts.map(([l, n]) => <div key={l}><b>{String(n).padStart(2, "0")}</b><span>{l}</span></div>)}
        </div>
        {p.retard > 0 && <p className="d-alerte">Pénalité actuelle : {p.retard} j × {prixJour} DH × {p.taux ?? tauxPenalite} = <strong>{mad(p.montant)}</strong></p>}
        <button className="btn petit fonce" onClick={() => setModal({ t: "facture", r: enCours })}>Voir le récapitulatif</button>
      </div>
    </section>
  );
}
