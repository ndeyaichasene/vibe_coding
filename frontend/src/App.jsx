import { useState, useEffect, useMemo, useCallback } from "react";
import "./App.css";

const icons = {
  dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  historique: "M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2",
  audit: "M12 2l9 4v5q0 7-9 11-9-4-9-11V6z M8 12l3 3 5-6",
  wallet: "M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12q0 2 2 2h15V8M21 12h-5v4h5z",
  users: "M3 20v-2q0-4 6-4t6 4v2M9 4a4 4 0 1 0 .01 0M16 4q7 4 0 8M17 14q5 1 4 6",
  receipt: "M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 10h6M9 14h4",
  plus: "M5 12h14M12 5v14",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  down: "M6 9l6 6 6-6",
  calendar: "M3 6h18v15H3zM7 3v5M17 3v5M3 11h18",
};
function Icon({ name }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}
const initials = name => name.split(" ").map(word => word[0]).join("");
const dateFormat = { day: "numeric", month: "short", year: "numeric" };
const API_BASE = "http://localhost:3001/api";

const PROFILES = [
  {
    role: "TRESORIERE",
    nom: "Mariama Sow",
    label: "Trésorière — Mariama Sow",
    color: "teal",
    description: "Saisie des cotisations, consultation du solde global et du journal d'audit.",
  },
  {
    role: "PRESIDENTE",
    nom: "Aminata Fall",
    label: "Présidente — Aminata Fall",
    color: "purple",
    description: "Supervision de la caisse, consultation globale et journal d'audit (lecture seule).",
  },
  {
    role: "MEMBRE",
    nom: "Awa Diallo",
    label: "Membre — Awa Diallo",
    color: "blue",
    description: "Consultation de votre solde personnel et de vos propres cotisations uniquement.",
  },
];

export default function App() {
  const [profile, setProfile] = useState(PROFILES[0]);
  return <Workspace key={profile.role} profile={profile} setProfile={setProfile} />;
}

function Workspace({profile, setProfile}) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [dashboard, setDashboard] = useState(null);
  const [membres, setMembres] = useState([]);
  const [epargnes, setEpargnes] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const [membre, setMembre] = useState("Awa Diallo");
  const [montant, setMontant] = useState("");
  const [referenceRecu, setReferenceRecu] = useState("");
  const [libelle, setLibelle] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const authHeaders = useMemo(() => ({
    "x-user-role": profile.role,
    "x-user-name": profile.nom,
  }), [profile]);

  const loadData = useCallback(async () => {
    try {
      const [dashRes, memRes, epRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard`, { headers: authHeaders }),
        fetch(`${API_BASE}/membres`, { headers: authHeaders }),
        fetch(`${API_BASE}/epargnes`, { headers: authHeaders }),
      ]);

      const dashJson = await dashRes.json();
      const memJson = await memRes.json();
      const epJson = await epRes.json();

      if (dashJson.success) setDashboard(dashJson.data);
      if (memJson.success) setMembres(memJson.data);
      if (epJson.success) setEpargnes(epJson.data.reverse());

      if (profile.role !== "MEMBRE") {
        const auditRes = await fetch(`${API_BASE}/audit`, { headers: authHeaders });
        const auditJson = await auditRes.json();
        setAuditLogs(auditJson.success ? auditJson.data.reverse() : []);
      } else {
        setAuditLogs([]);

      }
    } catch {
      setFeedback({ type: "error", text: "Impossible de joindre le serveur. Vérifiez votre connexion." });
    }
  }, [authHeaders, profile.role]);

  useEffect(() => {
    const timer = setTimeout(loadData, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const filteredEpargnes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return epargnes;
    return epargnes.filter(
      (ep) =>
        ep.membre.toLowerCase().includes(q) ||
        ep.referenceRecu.toLowerCase().includes(q) ||
        (ep.libelle || "").toLowerCase().includes(q)
    );
  }, [epargnes, searchTerm]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/epargnes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({
          membre,
          montant: Number(montant),
          referenceRecu,
          libelle,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: `Erreur ${res.status} : ${json.error}` });
        return;
      }

      setFeedback({
        type: "success",
        text: `Cotisation de ${json.data.montant.toLocaleString("fr-FR")} FCFA enregistrée pour ${json.data.membre} (${json.data.referenceRecu}).`,
      });
      setMontant("");
      setReferenceRecu("");
      setLibelle("");
      await loadData();
    } catch {
      setFeedback({ type: "error", text: "Erreur réseau lors de l'enregistrement." });
    } finally {
      setSubmitting(false);
    }
  }


  const personal = profile.role === "MEMBRE";
  const home = activeTab === "dashboard";
  const audit = activeTab === "audit";
  const tabs = { dashboard: "Tableau de bord", historique: "Historique", audit: "Journal d’audit" };
  const rows = audit ? auditLogs : home ? epargnes.slice(0, 5) : filteredEpargnes;
  const stats = [
    ["wallet", "Solde global", dashboard?.soldeGlobal, true],
    ...(personal ? [["wallet", "Mon épargne", dashboard?.soldePersonnel, true]] : []),
    ["receipt", "Cotisations totales", dashboard?.nombreCotisations],
    ["users", "Membres actives", dashboard?.nombreMembresActives],
  ];

  return <>
    <header><div className="wrap bar">
      <div className="brand"><img width="40" src="/favicon.svg" alt="" />
        <div>Femmes Espoir<small>Caisse sociale</small></div>
      </div>
      <nav>{Object.entries(tabs).map(([key, label]) =>
        (key !== "audit" || !personal) && <button key={key}
          aria-current={key === activeTab ? "page" : undefined}
          onClick={() => setActiveTab(key)}><Icon name={key}/>{label}</button>
      )}</nav>
      <label className="account">
        <span className="avatar">{initials(profile.nom)}</span>
        <span>{profile.nom}<small>{profile.label.split(" — ")[0]} · Démo</small></span>
        <Icon name="down"/>
        <select aria-label="Changer de profil de démonstration" value={profile.role}
          onChange={e => setProfile(PROFILES.find(p => p.role === e.target.value))}>
          {PROFILES.map(p => <option key={p.role} value={p.role}>{p.label}</option>)}
        </select>
      </label>
    </div></header>
    <main className="wrap">
      <div className="title">
        <h1>{tabs[activeTab]}</h1>
        <span><Icon name="calendar"/>{new Date().toLocaleDateString("fr-FR", {dateStyle:"full"})}</span>
      </div>
      {!dashboard && !feedback && <p role="status">Chargement de la caisse…</p>}
      {home && dashboard && <>
        <div className="stats">
          {stats.map(([icon, label, value, money], index) =>
            <section key={label}>
              {!index && <svg className="waves" viewBox="0 0 240 150" aria-hidden="true">
                {Array.from({length: 26}, (_, i) => <path key={i} d={`M0 ${160+i*3} C120 ${155-i*5} 140 ${220-i*6} 250 ${10-i*4}`}/>)}
              </svg>}
              <div><i><Icon name={icon}/></i>{label}</div>
              <strong>{value?.toLocaleString("fr-FR")} {money && <em>FCFA</em>}</strong>
            </section>
          )}
        </div>
        {profile.role === "TRESORIERE" && <section>
          <h2><Icon name="plus"/>Nouvelle cotisation</h2>
          <form onSubmit={handleSubmit}>
            <div className="fields">
              <label>Membre<select required value={membre} onChange={e => setMembre(e.target.value)}>
                {membres.map(m => <option key={m.id}>{m.nom}</option>)}
              </select></label>
              <label>Montant (FCFA)<input required type="number" min="1" max="5000000" placeholder="Ex. 10 000" value={montant} onChange={e => setMontant(e.target.value)}/></label>
              <label>Référence du reçu<input required placeholder="Ex. REC-2026-003" value={referenceRecu} onChange={e => setReferenceRecu(e.target.value)}/></label>
              <label>Libellé <span>(facultatif)</span><input placeholder="Cotisation mensuelle" value={libelle} onChange={e => setLibelle(e.target.value)}/></label>
            </div>
            <footer><span><Icon name="audit"/>Chaque saisie est inscrite au journal d’audit.</span>
              <button disabled={submitting}>{submitting ? "Enregistrement…" : "Enregistrer la cotisation"}<Icon name="arrow"/></button>
            </footer>
          </form>
        </section>}
      </>}
      {feedback && <p role="status" className={feedback.type}>{feedback.text}
        {feedback.type === "error" && !dashboard && <button onClick={() => {setFeedback(null); loadData()}}>Réessayer</button>}
      </p>}
      {dashboard && <section className="records">
        <div className="toolbar">
          <h2>{audit ? "Opérations enregistrées" : home ? "Dernières cotisations" : personal ? "Mes cotisations" : "Toutes les cotisations"}</h2>
          {home ? <button onClick={() => {setSearchTerm(""); setActiveTab("historique")}}>Voir tout <Icon name="arrow"/></button>
            : !audit && <input type="search" aria-label="Rechercher une cotisation" placeholder="Membre, reçu ou libellé…" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/>}
        </div>
        {!rows.length ? <p>Aucune opération trouvée.</p> : <div className="scroll">
          <table><thead><tr>
            {audit && <><th>Acteur</th><th>Action</th></>}
            <th>Membre</th><th>Date</th><th>Référence</th>{!audit && <th>Libellé</th>}<th>Montant</th>
          </tr></thead>
          <tbody>{rows.map(row => {
            const name = audit ? row.cibleMembre : row.membre;
            return <tr key={row.id}>
              {audit && <><td>{row.acteur}<small>{row.roleActeur}</small></td><td>{row.action === "ENREGISTREMENT_EPARGNE" ? "Cotisation enregistrée" : row.action}</td></>}
              <td><div className="person"><span className="avatar">{initials(name)}</span>{name}</div></td>
              <td>{audit ? new Date(row.horodatage).toLocaleString("fr-FR") : new Date(row.date).toLocaleDateString("fr-FR", dateFormat)}</td>
              <td><code>{row.referenceRecu}</code></td>{!audit && <td>{row.libelle}</td>}
              <td>{row.montant.toLocaleString("fr-FR")} FCFA</td>
            </tr>
          })}</tbody></table>
        </div>}
      </section>}
    </main>
  </>;
}
