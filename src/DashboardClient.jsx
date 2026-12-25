import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { fetchMe, getToken, getUtilisateur, logout, espacePourRole } from "./api/auth.js";
import {
  fetchEspaceClient,
  modifierReservation,
  annulerReservation,
  marquerNotificationsLues,
  messageErreurClient,
} from "./api/espaceClient.js";
import "./dashboard.css";
import CompteRebours from "./components/CompteRebours.jsx";

/* ---------- Utilitaires ---------- */
const MS = 864e5;
const plus = (j, h = 10) => {
  const d = new Date(Date.now() + j * MS);
  d.setHours(h, 0, 0, 0);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const mad = (n) => `${Math.round(n).toLocaleString("fr-FR")} DH`;
const date = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

const Badge = ({ s }) => (
  <span className={`d-badge s-${String(s || "").normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase()}`}>{s}</span>
);

function Photo({ v }) {
  const [erreur, setErreur] = useState(false);
  const alt = v ? `${v.marque || ""} ${v.modele || ""}`.trim() || "Véhicule" : "Véhicule";
  if (!v?.image_url || erreur) return <div className="d-photo-vide">{alt}</div>;
  return <img src={v.image_url} alt={alt} loading="lazy" onError={() => setErreur(true)} />;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  // État transmis par le checkout (onglet, toast, réservation à mettre en avant) : lu une seule fois.
  const [etatNavigation] = useState(() => location.state);
  const [onglet, setOnglet] = useState(() => etatNavigation?.onglet || "apercu");
  const [menu, setMenu] = useState(false);
  const [reduit, setReduit] = useState(false);
  const [resas, setResas] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [vehicules, setVehicules] = useState([]);
  const [kpis, setKpis] = useState({ en_cours: 0, a_venir: 0, total_depense: 0, points_fidelite: 0, non_lues: 0 });
  const [tauxPenalite, setTauxPenalite] = useState(1.5);
  const [cloche, setCloche] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(() => etatNavigation?.toast || "");
  const [nouvelleResa, setNouvelleResa] = useState(() => etatNavigation?.nouvelleReservation || null);
  const [filtre, setFiltre] = useState("Toutes");
  const [hq, setHq] = useState("");
  const [f, setF] = useState({ cat: "Toutes", marque: "Toutes", max: 700, debut: plus(2).slice(0, 10), fin: plus(5).slice(0, 10) });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [utilisateur, setUtilisateur] = useState(null);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    document.title = "Mon espace — SMC CAR";
  }, []);

  useEffect(() => {
    if (!toast && !nouvelleResa) return undefined;
    const t = setTimeout(() => {
      setToast("");
      setNouvelleResa(null);
    }, 5000);
    return () => clearTimeout(t);
  }, [toast, nouvelleResa]);

  const chargerDonnees = useCallback(
    async (uid, { silencieux = false } = {}) => {
      if (!uid) return;
      if (!silencieux) {
        setLoading(true);
        setError("");
      }
      try {
        const data = await fetchEspaceClient(uid);
        setResas(Array.isArray(data?.reservations) ? data.reservations : []);
        setNotifs(Array.isArray(data?.notifications) ? data.notifications : []);
        setVehicules(Array.isArray(data?.vehicules) ? data.vehicules : []);
        setKpis(data?.kpis || { en_cours: 0, a_venir: 0, total_depense: 0, points_fidelite: 0, non_lues: 0 });
        const taux = Number(data?.taux_penalite);
        setTauxPenalite(Number.isFinite(taux) ? taux : 1.5);
      } catch (e) {
        const statut = e?.response?.status;
        if (statut === 401) {
          setPret(false);
          navigate(`/connexion?redirect=${encodeURIComponent(`/client/${uid}`)}`, { replace: true });
          return;
        }
        if (statut === 403) {
          const u = getUtilisateur();
          navigate(u?.role === "client" && u?.id ? `/client/${u.id}` : "/connexion", { replace: true });
          return;
        }
        if (silencieux) setToast(messageErreurClient(e));
        else setError(messageErreurClient(e));
      } finally {
        if (!silencieux) setLoading(false);
      }
    },
    [navigate],
  );

  useEffect(() => {
    let actif = true;
    const initialiser = async () => {
      let u = getUtilisateur();
      if (!u) {
        if (!getToken()) {
          navigate(`/connexion?redirect=${encodeURIComponent(location.pathname + location.search)}`, { replace: true });
          return;
        }
        try {
          u = await fetchMe();
        } catch {
          if (actif) navigate("/connexion", { replace: true });
          return;
        }
      }
      if (!actif) return;
      if (u?.role !== "client") {
        navigate(espacePourRole(u), { replace: true });
        return;
      }
      if (!u?.id) {
        navigate("/connexion", { replace: true });
        return;
      }
      if (id && id !== u.id) {
        navigate(`/client/${u.id}`, { replace: true, state: etatNavigation });
        return;
      }
      setUtilisateur(u);
      setPret(true);
      // L'état de navigation (onglet, toast) est consommé une seule fois : un rechargement
      // de la page ne doit pas rejouer le message de confirmation.
      if (etatNavigation) {
        navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
      }
      await chargerDonnees(u.id);
    };
    initialiser();
    return () => {
      actif = false;
    };
  }, [id, navigate, location.pathname, location.search, etatNavigation, chargerDonnees]);

  const info = (msg) => {
    setToast(msg);
    setNotifs((n) => [{ id: `local-${Date.now()}`, message: msg, msg, lue: false }, ...n]);
  };

  const vehiculeDe = (r) => r?.vehicule || vehicules.find((v) => v.id === r?.vehicule_id) || null;

  const montant = (r) => {
    const brut = r?.montant;
    if (brut !== null && brut !== undefined && Number.isFinite(Number(brut))) return Number(brut);
    const nb = Number(r?.nombre_jours) || 0;
    const prix = Number(r?.prix_jour ?? vehiculeDe(r)?.prix_jour) || 0;
    return nb * prix;
  };

  const penalite = (r) => r?.penalite || { retard: 0, montant: 0, estimee: false };

  const ACTIFS = ["en_attente", "confirmee", "en_cours"];

  const libre = (vehiculeId, d, fin, ignoreId) => {
    return !resas
      .filter((r) => ACTIFS.includes(r.statut) && r.id !== ignoreId)
      .some((r) => r.vehicule_id === vehiculeId && new Date(d) < new Date(r.date_fin_prevue) && new Date(fin) > new Date(r.date_debut));
  };

  const verifier = (vehiculeId, d, fin, ignoreId) => {
    if (!(new Date(fin) > new Date(d))) return "La date de fin doit être postérieure à la date de début.";
    if (new Date(d) < new Date(Date.now() - MS)) return "La date de début ne peut pas être dans le passé.";
    if (!libre(vehiculeId, d, fin, ignoreId)) return "Ce véhicule est déjà réservé sur cette période.";
    return "";
  };

  const enCours = resas.find((r) => r.statut === "en_cours");
  const avenir = resas
    .filter((r) => ["confirmee", "en_attente"].includes(r.statut))
    .sort((a, b) => a.date_debut.localeCompare(b.date_debut));
  const terminees = resas.filter((r) => r.statut === "terminee");
  const peutModifier = (r) => ["en_attente", "confirmee"].includes(r.statut) && new Date(r.date_debut) > Date.now();

  const handleModifier = async (r, debut, fin) => {
    if (!utilisateur?.id) return;
    try {
      await modifierReservation(utilisateur.id, r.id, { date_debut: debut, date_fin_prevue: fin });
      info(`Réservation ${r.id} modifiée.`);
      setModal(null);
      await chargerDonnees(utilisateur.id, { silencieux: true });
    } catch (e) {
      setToast(messageErreurClient(e));
    }
  };

  const handleAnnuler = async (r) => {
    if (!utilisateur?.id) return;
    try {
      await annulerReservation(utilisateur.id, r.id);
      info(`Réservation ${r.id} annulée.`);
      setModal(null);
      await chargerDonnees(utilisateur.id, { silencieux: true });
    } catch (e) {
      setToast(messageErreurClient(e));
    }
  };

  const handleMarquerLues = async () => {
    if (!utilisateur?.id) return;
    try {
      await marquerNotificationsLues(utilisateur.id);
      setNotifs((liste) => liste.map((n) => ({ ...n, lue: true })));
    } catch (e) {
      setToast(messageErreurClient(e));
    }
  };

  const handleDeconnexion = () => {
    logout();
    navigate("/connexion");
  };

  /* ---------- Vues ---------- */
  const ligne = (r) => {
    const v = vehiculeDe(r);
    return (
      <article key={r.id} className={`d-resa${r.id === nouvelleResa ? " nouvelle" : ""}`}>
        <div className="d-mini"><Photo v={v} /></div>
        <div className="d-resa-info">
          <h3>{v ? `${v.marque || ""} ${v.modele || ""}`.trim() : "Véhicule inconnu"}</h3>
          <p>{r.id} · {date(r.date_debut)} → {date(r.date_fin_prevue)} · {r.lieu || ""}</p>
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
    return (
      <CompteRebours
        enCours={enCours}
        vehiculeDe={vehiculeDe}
        penalite={penalite}
        tauxPenalite={tauxPenalite}
        setModal={setModal}
      />
    );
  };

  const Apercu = () => (
    <>
      <div className="d-kpis">
        {[
          ["Location en cours", kpis.en_cours],
          ["Réservations à venir", kpis.a_venir],
          ["Total dépensé", mad(kpis.total_depense)],
          ["Points de fidélité", kpis.points_fidelite],
        ].map(([l, n]) => (
          <div key={l} className="d-carte d-kpi"><span>{l}</span><strong>{n}</strong></div>
        ))}
      </div>
      {compte()}
      <section className="d-carte d-rapide">
        <h3>Recherche rapide</h3>
        <form onSubmit={(e) => { e.preventDefault(); setOnglet("recherche"); }}>
          <label>Départ<input type="date" value={f.debut} min={plus(0).slice(0, 10)} onChange={(e) => setF({ ...f, debut: e.target.value })} /></label>
          <label>Retour<input type="date" value={f.fin} min={f.debut} onChange={(e) => setF({ ...f, fin: e.target.value })} /></label>
          <button type="submit" className="btn">Rechercher</button>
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
    const liste = resas.filter((r) => filtre === "Toutes" || r.statut === filtre).filter((r) => r.statut !== "terminee");
    return (
      <>
        <div className="d-filtres">
          {["Toutes", "en_attente", "confirmee", "en_cours", "annulee"].map((s) => (
            <button key={s} className={s === filtre ? "actif" : ""} onClick={() => setFiltre(s)}>{s.charAt(0).toUpperCase() + s.slice(1).replace("_", " ")}</button>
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
    const liste = vehicules.filter((v) => (f.cat === "Toutes" || v.categorie === f.cat) && (f.marque === "Toutes" || v.marque === f.marque) && v.prix_jour <= f.max && v.modele.toLowerCase().includes(hq.toLowerCase()));
    return (
      <>
        <form className="d-carte d-filtres-form" onSubmit={(e) => e.preventDefault()}>
          <label>Départ<input type="date" min={plus(0).slice(0, 10)} value={f.debut} onChange={(e) => setF({ ...f, debut: e.target.value })} /></label>
          <label>Retour<input type="date" min={f.debut} value={f.fin} onChange={(e) => setF({ ...f, fin: e.target.value })} /></label>
          <label>Catégorie<select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>{["Toutes", "economique", "compacte", "berline", "suv", "premium"].map((c) => <option key={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}</select></label>
          <label>Marque<select value={f.marque} onChange={(e) => setF({ ...f, marque: e.target.value })}>{["Toutes", ...new Set(vehicules.map((v) => v.marque))].map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="d-range">Prix max : {f.max} DH / jour<input type="range" min="200" max="1000" step="10" value={f.max} onChange={(e) => setF({ ...f, max: +e.target.value })} /></label>
        </form>
        {!ok && <p className="d-alerte">La date de retour doit être après la date de départ.</p>}
        <div className="d-grille">
          {liste.map((v) => {
            const dispo = ok && libre(v.id, `${f.debut}T10:00`, `${f.fin}T10:00`);
            return (
              <article key={v.id} className="d-carte d-voiture">
                <div className="d-photo-grande"><Photo v={v} /></div>
                <h3>{v.marque} {v.modele}</h3>
                <p>{v.categorie} · {v.marque}</p>
                <span className={dispo ? "d-dispo" : "d-dispo non"}>{dispo ? "Disponible sur la période" : "Indisponible"}</span>
                <p className="d-prix"><strong>{mad(v.prix_jour)}</strong> / jour</p>
                <button
                  className="btn petit"
                  disabled={!dispo}
                  onClick={() =>
                    navigate(`/reserver/${v.id}?debut=${encodeURIComponent(f.debut)}&fin=${encodeURIComponent(f.fin)}`)
                  }
                >
                  Réserver
                </button>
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
    const liste = terminees.filter((r) => {
      const v = vehiculeDe(r);
      return (v && String(v.modele || "").toLowerCase().includes(q)) || r.id.toLowerCase().includes(q);
    });
    return (
      <div className="d-liste">
        {liste.map((r) => {
          const v = vehiculeDe(r);
          const p = penalite(r);
          return (
            <article key={r.id} className="d-resa">
              <div className="d-mini"><Photo v={v} /></div>
              <div className="d-resa-info">
                <h3>{v ? `${v.marque || ""} ${v.modele || ""}`.trim() : "Véhicule"}</h3>
                <p>{r.id} · {date(r.date_debut)} → {date(r.date_fin_prevue)}</p>
                {p.retard > 0 && <p className="d-alerte">Retard de {p.retard} j : pénalité {mad(p.montant)}</p>}
                <div className="d-etoiles" aria-label="Note">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} aria-label={`${n} étoile${n > 1 ? "s" : ""}`} className={n <= (r.note || 0) ? "on" : ""} onClick={() => {}}>★</button>
                  ))}
                </div>
              </div>
              <div className="d-resa-fin"><strong>{mad(montant(r) + (p.montant || 0))}</strong></div>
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

  if (!pret || loading) return <div className={`dash${reduit ? " reduit" : ""}`}><div className="d-loading" role="status">Chargement de votre espace…</div></div>;
  if (error) {
    return (
      <div className="dash">
        <div className="d-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn petit" onClick={() => chargerDonnees(utilisateur?.id)}>
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`dash${reduit ? " reduit" : ""}`}>
      <aside className={menu ? "d-side ouvert" : "d-side"}>
        <button type="button" className="d-collapse" onClick={() => setReduit(r=>!r)} aria-label="Réduire le menu" title="Réduire">{reduit ? "»" : "«"}</button>
        <Link to="/" className="d-logo">SMC <b>CAR</b></Link>
        <nav>
          {ONGLETS.map(([k, l]) => (
            <button key={k} className={k === onglet ? "actif" : ""} onClick={() => { setOnglet(k); setMenu(false); }}>{l}</button>
          ))}
        </nav>
        <div className="d-bas">
          <div className="d-profil">
            <span aria-hidden="true">{utilisateur?.nom?.charAt(0) || "U"}</span>
            <div><strong>{utilisateur?.nom || "Client"}</strong><small>Client</small></div>
          </div>
          <button type="button" className="d-deconnexion" onClick={handleDeconnexion}>
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M15 8l4 4-4 4M19 12H9" /></svg>
            Se déconnecter
          </button>
        </div>
      </aside>

      <div className="d-main">
        <header className="d-haut">
          <button className="d-burger" onClick={() => setMenu(!menu)} aria-label="Menu">☰</button>
          <h1>{ONGLETS.find(([k]) => k === onglet)[1]}</h1>
          <input type="search" placeholder="Rechercher un modèle ou un contrat" value={hq} onChange={(e) => { setHq(e.target.value); if (onglet !== "historique") setOnglet("recherche"); }} />
          <div className="d-cloche">
            <button onClick={() => setCloche(!cloche)} aria-label="Notifications" aria-expanded={cloche}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4" /></svg>{nonLues > 0 && <i>{nonLues}</i>}
            </button>
            {cloche && (
              <ul>
                {notifs.slice(0, 6).map((n) => <li key={n.id} className={n.lue ? "" : "nl"}>{n.message || n.msg}</li>)}
                <li><button className="lien-n" onClick={handleMarquerLues}>Tout marquer comme lu</button></li>
              </ul>
            )}
          </div>
        </header>
        <main className="d-contenu" key={onglet}>{vues[onglet]()}</main>
      </div>

      {modal && (
        <Modale
          modal={modal}
          fermer={() => setModal(null)}
          verifier={verifier}
          modifier={handleModifier}
          annuler={handleAnnuler}
          vehicules={vehicules}
          utilisateur={utilisateur}
          tauxPenalite={tauxPenalite}
        />
      )}
      {toast && <div className="d-toast" role="status">{toast}</div>}
    </div>
  );
}

/* ---------- Fenêtres modales ---------- */
function Modale({ modal, fermer, verifier, modifier, annuler, vehicules, utilisateur, tauxPenalite }) {
  const { t, r } = modal;
  const v = r ? r.vehicule || vehicules.find((veh) => veh.id === r.vehicule_id) || null : null;
  const [debut, setDebut] = useState(r ? r.date_debut.slice(0, 10) : "");
  const [fin, setFin] = useState(r ? r.date_fin_prevue.slice(0, 10) : "");
  const [err, setErr] = useState("");
  const d = `${debut}T10:00`;
  const e = `${fin}T10:00`;
  const nb = Math.max(0, Math.ceil((new Date(e) - new Date(d)) / MS));

  const valider = (ev) => {
    ev.preventDefault();
    if (!r || !v) return setErr("Véhicule introuvable.");
    const m = verifier(v.id, d, e, r.id);
    if (m) return setErr(m);
    modifier(r, d, e);
  };

  return (
    <div className="d-voile" onClick={fermer}>
      <div className={t === "facture" ? "d-modal facture" : "d-modal"} role="dialog" aria-modal="true" onClick={(x) => x.stopPropagation()}>
        <button className="d-fermer" onClick={fermer} aria-label="Fermer">×</button>
        {t === "annuler" && r && (
          <>
            <h2>Annuler la réservation ?</h2>
            <p>{r.id} · {v ? `${v.marque || ""} ${v.modele || ""}`.trim() : "Véhicule"}, du {date(r.date_debut)} au {date(r.date_fin_prevue)}.</p>
            <div className="d-modal-actions">
              <button className="btn fonce" onClick={fermer}>Garder</button>
              <button className="btn" onClick={() => annuler(r)}>Confirmer l'annulation</button>
            </div>
          </>
        )}
        {t === "modifier" && v && (
          <form onSubmit={valider}>
            <h2>Modifier · {v.marque || ""} {v.modele || ""}</h2>
            <label>Début<input type="date" value={debut} onChange={(x) => { setDebut(x.target.value); setErr(""); }} required /></label>
            <label>Fin<input type="date" value={fin} min={debut} onChange={(x) => { setFin(x.target.value); setErr(""); }} required /></label>
            <p className="d-recap">{nb} jour{nb > 1 ? "s" : ""} × {mad(v.prix_jour)} = <strong>{mad(nb * (v.prix_jour || 0))}</strong></p>
            {err && <p className="d-alerte" role="alert">{err}</p>}
            <button type="submit" className="btn">Enregistrer</button>
          </form>
        )}
        {t === "facture" && r && (
          <Facture r={r} v={v} utilisateur={utilisateur} tauxPenalite={tauxPenalite} />
        )}
      </div>
    </div>
  );
}

function Facture({ r, v, utilisateur, tauxPenalite }) {
  const n = Number(r.nombre_jours) || Math.ceil((new Date(r.date_fin_prevue) - new Date(r.date_debut)) / MS);
  const p = r.penalite || { retard: 0, montant: 0 };
  const prixJour = Number(r.prix_jour ?? v?.prix_jour) || 0;
  const taux = p.taux ?? tauxPenalite;
  const total = n * prixJour + (p.montant || 0);
  return (
    <>
      <div className="d-fac-tete"><strong className="d-logo">SMC <b>CAR</b></strong><span>Facture {r.id}</span></div>
      <p>Client : {utilisateur?.nom || "Client"}</p>
      <table>
        <tbody>
          <tr><td>{v ? `${v.marque || ""} ${v.modele || ""}`.trim() : "Véhicule"} · {date(r.date_debut)} → {date(r.date_fin_prevue)}</td><td></td></tr>
          <tr><td>{n} jour{n > 1 ? "s" : ""} × {mad(prixJour)}</td><td>{mad(n * prixJour)}</td></tr>
          {p.retard > 0 && <tr><td>Pénalité : {p.retard} j × {mad(prixJour)} × {taux}</td><td>{mad(p.montant)}</td></tr>}
          <tr className="tot"><td>Total</td><td>{mad(total)}</td></tr>
        </tbody>
      </table>
      <button className="btn" onClick={() => window.print()}>Imprimer / Télécharger</button>
    </>
  );
}

const ONGLETS = [
  ["apercu", "Vue d'ensemble"],
  ["reservations", "Mes réservations"],
  ["recherche", "Rechercher un véhicule"],
  ["historique", "Historique"],
];

/* ---------- Accès direct sans ID (fallback) ---------- */
export function DashboardClientWrapper() {
  return <Dashboard />;
}