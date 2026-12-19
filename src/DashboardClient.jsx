import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./dashboard.css";

/* ---------- Données de démonstration (à remplacer par l'API Symfony) ---------- */
const TAUX = 1.5; // taux de pénalité par défaut (modifiable par l'administrateur)
const VEHICULES = [
  { id: 1, nom: "Renault Clio 5", marque: "Renault", categorie: "Citadine", prix: 300, img: "clio5" },
  { id: 2, nom: "Renault Clio 6", marque: "Renault", categorie: "Citadine", prix: 400, img: "clio6" },
  { id: 3, nom: "Volkswagen Golf 8", marque: "Volkswagen", categorie: "Compacte", prix: 600, img: "golf8" },
  { id: 4, nom: "Hyundai i30", marque: "Hyundai", categorie: "Compacte", prix: 450, img: "i30" },
  { id: 5, nom: "Dacia Logan", marque: "Dacia", categorie: "Berline", prix: 250, img: "logan" },
  { id: 6, nom: "Dacia Sandero", marque: "Dacia", categorie: "Citadine", prix: 270, img: "sandero" },
  { id: 7, nom: "Hyundai Accent", marque: "Hyundai", categorie: "Berline", prix: 320, img: "accent" },
];
const veh = (id) => VEHICULES.find((v) => v.id === id);

const MS = 864e5;
const plus = (j, h = 10) => {
  const d = new Date(Date.now() + j * MS);
  d.setHours(h, 0, 0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const jours = (d, f) => Math.ceil((new Date(f) - new Date(d)) / MS);
const mad = (n) => `${Math.round(n).toLocaleString("fr-FR")} DH`;
const date = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

const RESERVATIONS_INIT = [
  { id: "R-1042", v: 3, debut: plus(-2), fin: plus(1, 18), statut: "En cours", lieu: "Casablanca Mohammed V" },
  { id: "R-1045", v: 2, debut: plus(6), fin: plus(9), statut: "Confirmée", lieu: "Casablanca Centre" },
  { id: "R-1046", v: 6, debut: plus(20), fin: plus(23), statut: "En attente", lieu: "Rabat Agdal" },
  { id: "R-1031", v: 5, debut: plus(-40), fin: plus(-36), retour: plus(-36), statut: "Terminée", lieu: "Casablanca Centre", note: 4 },
  { id: "R-1024", v: 4, debut: plus(-75), fin: plus(-72), retour: plus(-70), statut: "Terminée", lieu: "Marrakech Ménara", note: 0 },
  { id: "R-1010", v: 7, debut: plus(-10), fin: plus(-8), statut: "Annulée", lieu: "Casablanca Centre" },
];
// Réservations d'autres clients : servent à tester la disponibilité (vérifiée aussi côté serveur)
const AUTRES = [{ v: 1, debut: plus(1), fin: plus(5) }, { v: 4, debut: plus(3), fin: plus(8) }];
const ACTIFS = ["En attente", "Confirmée", "En cours"];

const montant = (r) => jours(r.debut, r.fin) * veh(r.v).prix;
const penalite = (r, now) => {
  const ref = r.retour ? new Date(r.retour) : r.statut === "En cours" ? now : null;
  const retard = ref ? Math.ceil((ref - new Date(r.fin)) / MS) : 0;
  return retard > 0 ? { retard, montant: retard * veh(r.v).prix * TAUX } : { retard: 0, montant: 0 };
};

const ONGLETS = [
  ["apercu", "Vue d’ensemble"],
  ["reservations", "Mes réservations"],
  ["recherche", "Rechercher un véhicule"],
  ["historique", "Historique"],
];

function Photo({ v }) {
  const [erreur, setErreur] = useState(false);
  return erreur ? (
    <div className="d-photo-vide">{v.img}.png</div>
  ) : (
    <img src={`/cars/${v.img}.png`} alt={v.nom} loading="lazy" onError={() => setErreur(true)} />
  );
}

const Badge = ({ s }) => <span className={`d-badge s-${s.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}`}>{s}</span>;

export default function Dashboard() {
  const navigate = useNavigate();
  const [onglet, setOnglet] = useState("apercu");
  const [menu, setMenu] = useState(false);
  const [resas, setResas] = useState(RESERVATIONS_INIT);
  const [notifs, setNotifs] = useState([
    { id: 1, msg: "Rappel : retour de la Golf 8 demain à 18:00.", lue: false },
    { id: 2, msg: "Réservation R-1045 confirmée par l’agence.", lue: false },
  ]);
  const [cloche, setCloche] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  const [filtre, setFiltre] = useState("Toutes");
  const [hq, setHq] = useState("");
  const [f, setF] = useState({ cat: "Toutes", marque: "Toutes", max: 700, debut: plus(2).slice(0, 10), fin: plus(5).slice(0, 10) });

  useEffect(() => {
    document.title = "Mon espace — SMC CAR";
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const info = (msg) => {
    setToast(msg);
    setNotifs((n) => [{ id: Date.now(), msg, lue: false }, ...n]);
    setTimeout(() => setToast(""), 3500);
  };

  const libre = (id, d, fin, ignore) =>
    ![...resas.filter((r) => ACTIFS.includes(r.statut) && r.id !== ignore), ...AUTRES].some(
      (r) => r.v === id && new Date(d) < new Date(r.fin) && new Date(fin) > new Date(r.debut)
    );

  const verifier = (id, d, fin, ignore) => {
    if (!(new Date(fin) > new Date(d))) return "La date de fin doit être postérieure à la date de début.";
    if (new Date(d) < new Date(Date.now() - MS)) return "La date de début ne peut pas être dans le passé.";
    if (!libre(id, d, fin, ignore)) return "Ce véhicule est déjà réservé sur cette période.";
    return "";
  };

  const enCours = resas.find((r) => r.statut === "En cours");
  const avenir = resas.filter((r) => ["Confirmée", "En attente"].includes(r.statut)).sort((a, b) => a.debut.localeCompare(b.debut));
  const terminees = resas.filter((r) => r.statut === "Terminée");
  const total = terminees.reduce((s, r) => s + montant(r) + penalite(r, now).montant, 0) + (enCours ? montant(enCours) : 0);
  const peutModifier = (r) => ["En attente", "Confirmée"].includes(r.statut) && new Date(r.debut) > now;

  const reserver = (v, debut, fin, lieu) => {
    const id = `R-${1050 + resas.length}`;
    setResas([{ id, v: v.id, debut, fin, lieu, statut: "En attente" }, ...resas]);
    setModal(null);
    setOnglet("reservations");
    info(`Réservation ${id} créée : ${v.nom}. En attente de confirmation.`);
  };
  const modifier = (r, debut, fin) => {
    setResas(resas.map((x) => (x.id === r.id ? { ...x, debut, fin } : x)));
    setModal(null);
    info(`Réservation ${r.id} modifiée.`);
  };
  const annuler = (r) => {
    setResas(resas.map((x) => (x.id === r.id ? { ...x, statut: "Annulée" } : x)));
    setModal(null);
    info(`Réservation ${r.id} annulée.`);
  };

  /* ---------- Vues ---------- */
  const ligne = (r) => {
    const v = veh(r.v);
    return (
      <article key={r.id} className="d-resa">
        <div className="d-mini"><Photo v={v} /></div>
        <div className="d-resa-info">
          <h3>{v.nom}</h3>
          <p>{r.id} · {date(r.debut)} → {date(r.fin)} · {r.lieu}</p>
        </div>
        <div className="d-resa-fin">
          <strong>{mad(montant(r))}</strong>
          <Badge s={r.statut} />
        </div>
        {peutModifier(r) && (
          <div className="d-actions">
            <button className="btn petit fonce" onClick={() => setModal({ t: "modifier", r })}>Modifier</button>
            <button className="btn petit" onClick={() => setModal({ t: "annuler", r })}>Annuler</button>
          </div>
        )}
      </article>
    );
  };

  const compte = () => {
    if (!enCours) return null;
    const diff = new Date(enCours.fin) - now;
    const abs = Math.abs(diff);
    const parts = [["Jours", Math.floor(abs / MS)], ["Heures", Math.floor((abs % MS) / 36e5)], ["Min", Math.floor((abs % 36e5) / 6e4)], ["Sec", Math.floor((abs % 6e4) / 1e3)]];
    const p = penalite(enCours, now);
    const v = veh(enCours.v);
    return (
      <section className="d-carte d-enCours">
        <div className="d-photo-grande"><Photo v={v} /></div>
        <div>
          <p className="d-surtitre">Location en cours · {enCours.id}</p>
          <h2>{v.nom}</h2>
          <p>Du {date(enCours.debut)} au {date(enCours.fin)} · {enCours.lieu}</p>
          <p className="d-etiq">{diff >= 0 ? "Retour prévu dans" : "En retard depuis"}</p>
          <div className={diff >= 0 ? "d-compte" : "d-compte retard"} role="timer">
            {parts.map(([l, n]) => <div key={l}><b>{String(n).padStart(2, "0")}</b><span>{l}</span></div>)}
          </div>
          {p.retard > 0 && <p className="d-alerte">Pénalité actuelle : {p.retard} j × {v.prix} DH × {TAUX} = <strong>{mad(p.montant)}</strong></p>}
          <button className="btn petit fonce" onClick={() => setModal({ t: "facture", r: enCours })}>Voir le récapitulatif</button>
        </div>
      </section>
    );
  };

  const Apercu = () => (
    <>
      <div className="d-kpis">
        {[["Location en cours", enCours ? 1 : 0], ["Réservations à venir", avenir.length], ["Total dépensé", mad(total)], ["Points de fidélité", Math.floor(total / 10)]].map(([l, n]) => (
          <div key={l} className="d-carte d-kpi"><span>{l}</span><strong>{n}</strong></div>
        ))}
      </div>
      {compte()}
      <section className="d-carte d-rapide">
        <h3>Recherche rapide</h3>
        <form onSubmit={(e) => { e.preventDefault(); setOnglet("recherche"); }}>
          <label>Départ<input type="date" value={f.debut} min={plus(0).slice(0, 10)} onChange={(e) => setF({ ...f, debut: e.target.value })} /></label>
          <label>Retour<input type="date" value={f.fin} min={f.debut} onChange={(e) => setF({ ...f, fin: e.target.value })} /></label>
          <button className="btn">Rechercher</button>
        </form>
      </section>
      <h3 className="d-titre-liste">Prochaines réservations</h3>
      <div className="d-liste">
        {avenir.slice(0, 2).map(ligne)}
        {!avenir.length && <p className="d-vide">Aucune réservation à venir.</p>}
      </div>
    </>
  );

  const Reservations = () => {
    const liste = resas.filter((r) => filtre === "Toutes" || r.statut === filtre).filter((r) => r.statut !== "Terminée");
    return (
      <>
        <div className="d-filtres">
          {["Toutes", "En attente", "Confirmée", "En cours", "Annulée"].map((s) => (
            <button key={s} className={s === filtre ? "actif" : ""} onClick={() => setFiltre(s)}>{s}</button>
          ))}
        </div>
        <div className="d-liste">
          {liste.map(ligne)}
          {!liste.length && <p className="d-vide">Aucune réservation dans cette catégorie.</p>}
        </div>
      </>
    );
  };

  const Recherche = () => {
    const ok = f.debut && f.fin && new Date(f.fin) > new Date(f.debut);
    const liste = VEHICULES.filter((v) => (f.cat === "Toutes" || v.categorie === f.cat) && (f.marque === "Toutes" || v.marque === f.marque) && v.prix <= f.max && v.nom.toLowerCase().includes(hq.toLowerCase()));
    return (
      <>
        <form className="d-carte d-filtres-form" onSubmit={(e) => e.preventDefault()}>
          <label>Départ<input type="date" min={plus(0).slice(0, 10)} value={f.debut} onChange={(e) => setF({ ...f, debut: e.target.value })} /></label>
          <label>Retour<input type="date" min={f.debut} value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} /></label>
          <label>Catégorie<select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>{["Toutes", "Citadine", "Compacte", "Berline"].map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Marque<select value={f.marque} onChange={(e) => setF({ ...f, marque: e.target.value })}>{["Toutes", "Renault", "Dacia", "Hyundai", "Volkswagen"].map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="d-range">Prix max : {f.max} DH / jour<input type="range" min="200" max="700" step="10" value={f.max} onChange={(e) => setF({ ...f, max: +e.target.value })} /></label>
        </form>
        {!ok && <p className="d-alerte">La date de retour doit être après la date de départ.</p>}
        <div className="d-grille">
          {liste.map((v) => {
            const dispo = ok && libre(v.id, `${f.debut}T10:00`, `${f.fin}T10:00`);
            return (
              <article key={v.id} className="d-carte d-voiture">
                <div className="d-photo-grande"><Photo v={v} /></div>
                <h3>{v.nom}</h3>
                <p>{v.categorie} · {v.marque}</p>
                <span className={dispo ? "d-dispo" : "d-dispo non"}>{dispo ? "Disponible sur la période" : "Indisponible"}</span>
                <p className="d-prix"><strong>{mad(v.prix)}</strong> / jour</p>
                <button className="btn petit" disabled={!dispo} onClick={() => setModal({ t: "reserver", v })}>Réserver</button>
              </article>
            );
          })}
        </div>
        {!liste.length && <p className="d-vide">Aucun véhicule ne correspond à ces filtres.</p>}
      </>
    );
  };

  const Historique = () => {
    const q = hq.toLowerCase();
    const liste = terminees.filter((r) => veh(r.v).nom.toLowerCase().includes(q) || r.id.toLowerCase().includes(q));
    return (
      <div className="d-liste">
        {liste.map((r) => {
          const v = veh(r.v);
          const p = penalite(r, now);
          return (
            <article key={r.id} className="d-resa">
              <div className="d-mini"><Photo v={v} /></div>
              <div className="d-resa-info">
                <h3>{v.nom}</h3>
                <p>{r.id} · {date(r.debut)} → {date(r.fin)}</p>
                {p.retard > 0 && <p className="d-alerte">Retard de {p.retard} j : pénalité {mad(p.montant)}</p>}
                <div className="d-etoiles" aria-label="Note">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} aria-label={`${n} étoile${n > 1 ? "s" : ""}`} className={n <= (r.note || 0) ? "on" : ""}
                      onClick={() => setResas(resas.map((x) => (x.id === r.id ? { ...x, note: n } : x)))}>★</button>
                  ))}
                </div>
              </div>
              <div className="d-resa-fin"><strong>{mad(montant(r) + p.montant)}</strong></div>
              <div className="d-actions"><button className="btn petit fonce" onClick={() => setModal({ t: "facture", r })}>Voir la facture</button></div>
            </article>
          );
        })}
        {!liste.length && <p className="d-vide">Aucune location terminée trouvée.</p>}
      </div>
    );
  };

  const vues = { apercu: Apercu, reservations: Reservations, recherche: Recherche, historique: Historique };
    const nonLues = notifs.filter((n) => !n.lue).length;

  return (
    <div className="dash">
      <aside className={menu ? "d-side ouvert" : "d-side"}>
        <Link to="/" className="d-logo">SMC <b>CAR</b></Link>
        <nav>
          {ONGLETS.map(([k, l]) => (
            <button key={k} className={k === onglet ? "actif" : ""} onClick={() => { setOnglet(k); setMenu(false); }}>{l}</button>
          ))}
        </nav>
        <div className="d-bas">
          <div className="d-profil">
            <span aria-hidden="true">YA</span>
            <div><strong>Yassine A.</strong><small>Client · Silver</small></div>
          </div>
          <button
            type="button"
            className="d-deconnexion"
            onClick={() => { setMenu(false); navigate("/connexion"); }}
          >
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M15 8l4 4-4 4M19 12H9" /></svg>
            Se déconnecter
          </button>
        </div>
      </aside>

      <div className="d-main">
        <header className="d-haut">
          <button className="d-burger" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button>
          <h1>{ONGLETS.find(([k]) => k === onglet)[1]}</h1>
          <input type="search" placeholder="Rechercher un modèle ou un contrat" value={hq}
            onChange={(e) => { setHq(e.target.value); if (onglet !== "historique") setOnglet("recherche"); }} />
          <div className="d-cloche">
            <button onClick={() => setCloche(!cloche)} aria-label="Notifications" aria-expanded={cloche}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4" /></svg>{nonLues > 0 && <i>{nonLues}</i>}
            </button>
            {cloche && (
              <ul>
                {notifs.slice(0, 6).map((n) => <li key={n.id} className={n.lue ? "" : "nl"}>{n.msg}</li>)}
                <li><button className="lien-n" onClick={() => setNotifs(notifs.map((n) => ({ ...n, lue: true })))}>Tout marquer comme lu</button></li>
              </ul>
            )}
          </div>
        </header>
        <main className="d-contenu" key={onglet}>{vues[onglet]()}</main>
      </div>

      {modal && <Modale modal={modal} fermer={() => setModal(null)} now={now} verifier={verifier} reserver={reserver} modifier={modifier} annuler={annuler} f={f} />}
      {toast && <div className="d-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Fenêtres modales ---------- */
function Modale({ modal, fermer, now, verifier, reserver, modifier, annuler, f }) {
  const { t, r, v: vReserve } = modal;
  const v = vReserve || veh(r.v);
  const [debut, setDebut] = useState(r ? r.debut.slice(0, 10) : f.debut);
  const [fin, setFin] = useState(r ? r.fin.slice(0, 10) : f.fin);
  const [lieu, setLieu] = useState(r?.lieu || "Casablanca Centre");
  const [err, setErr] = useState("");
  const d = `${debut}T10:00`;
  const e = `${fin}T10:00`;
  const nb = Math.max(0, jours(d, e));

  const valider = (ev) => {
    ev.preventDefault();
    const m = verifier(v.id, d, e, r?.id);
    if (m) return setErr(m);
    t === "reserver" ? reserver(v, d, e, lieu) : modifier(r, d, e);
  };

  return (
    <div className="d-voile" onClick={fermer}>
      <div className={t === "facture" ? "d-modal facture" : "d-modal"} role="dialog" aria-modal="true" onClick={(x) => x.stopPropagation()}>
        <button className="d-fermer" onClick={fermer} aria-label="Fermer">×</button>
        {t === "annuler" && (
          <>
            <h2>Annuler la réservation ?</h2>
            <p>{r.id} · {v.nom}, du {date(r.debut)} au {date(r.fin)}.</p>
            <div className="d-modal-actions">
              <button className="btn fonce" onClick={fermer}>Garder</button>
              <button className="btn" onClick={() => annuler(r)}>Confirmer l’annulation</button>
            </div>
          </>
        )}
        {(t === "reserver" || t === "modifier") && (
          <form onSubmit={valider}>
            <h2>{t === "reserver" ? "Réserver" : "Modifier"} · {v.nom}</h2>
            <label>Lieu de prise en charge<input value={lieu} onChange={(x) => setLieu(x.target.value)} required /></label>
            <label>Début<input type="date" value={debut} onChange={(x) => { setDebut(x.target.value); setErr(""); }} required /></label>
            <label>Fin<input type="date" value={fin} min={debut} onChange={(x) => { setFin(x.target.value); setErr(""); }} required /></label>
            <p className="d-recap">{nb} jour{nb > 1 ? "s" : ""} × {mad(v.prix)} = <strong>{mad(nb * v.prix)}</strong></p>
            {err && <p className="d-alerte" role="alert">{err}</p>}
            <button className="btn">{t === "reserver" ? "Confirmer la réservation" : "Enregistrer"}</button>
          </form>
        )}
        {t === "facture" && <Facture r={r} v={v} now={now} />}
      </div>
    </div>
  );
}

function Facture({ r, v, now }) {
  const n = jours(r.debut, r.fin);
  const p = penalite(r, now);
  return (
    <>
      <div className="d-fac-tete"><strong className="d-logo">SMC <b>CAR</b></strong><span>Facture {r.id}</span></div>
      <p>Client : Yassine A.</p>
      <table>
        <tbody>
          <tr><td>{v.nom} · {date(r.debut)} → {date(r.fin)}</td><td></td></tr>
          <tr><td>{n} jour{n > 1 ? "s" : ""} × {mad(v.prix)}</td><td>{mad(n * v.prix)}</td></tr>
          {p.retard > 0 && <tr><td>Pénalité : {p.retard} j × {mad(v.prix)} × {TAUX}</td><td>{mad(p.montant)}</td></tr>}
          <tr className="tot"><td>Total</td><td>{mad(n * v.prix + p.montant)}</td></tr>
        </tbody>
      </table>
      <button className="btn" onClick={() => window.print()}>Imprimer / Télécharger</button>
    </>
  );
}