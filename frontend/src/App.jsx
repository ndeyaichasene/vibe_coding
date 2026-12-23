import { useEffect, useState } from "react";
import "./App.css";

const API_BASE = "http://localhost:3001/api";

const PROFILES = [
  { role: "TRESORIERE", nom: "Mariama Sow", label: "Trésorière — Mariama Sow" },
  { role: "PRESIDENTE", nom: "Aminata Fall", label: "Présidente — Aminata Fall" },
  { role: "MEMBRE", nom: "Awa Diallo", label: "Membre — Awa Diallo" },
];

export default function App() {
  const [profile, setProfile] = useState(PROFILES[0]);
  const [dashboard, setDashboard] = useState(null);
  const [membres, setMembres] = useState([]);
  const [epargnes, setEpargnes] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [membre, setMembre] = useState("Awa Diallo");
  const [montant, setMontant] = useState("");
  const [referenceRecu, setReferenceRecu] = useState("");
  const [libelle, setLibelle] = useState("");
  const [feedback, setFeedback] = useState(null);

  const authHeaders = {
    "x-user-role": profile.role,
    "x-user-name": profile.nom,
  };

  async function loadData() {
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
      if (epJson.success) setEpargnes(epJson.data);

      if (profile.role !== "MEMBRE") {
        const auditRes = await fetch(`${API_BASE}/audit`, { headers: authHeaders });
        const auditJson = await auditRes.json();
        setAuditLogs(auditJson.success ? auditJson.data : []);
      } else {
        setAuditLogs([]);
      }
    } catch {
      setFeedback({ type: "error", text: "Impossible de joindre le serveur backend." });
    }
  }

  useEffect(() => {
    loadData();
    setFeedback(null);
  }, [profile]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFeedback(null);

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
      loadData();
    } catch {
      setFeedback({ type: "error", text: "Erreur réseau lors de l'enregistrement." });
    }
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div>
          <h1>Caisse Sociale — Femmes Espoir</h1>
          <p className="subtitle">Sprint 1 MVP · Gestion des cotisations d'épargne</p>
        </div>
        <div className="role-selector">
          <label htmlFor="role-select">Profil simulé :</label>
          <select
            id="role-select"
            value={profile.role}
            onChange={(e) => {
              const found = PROFILES.find((p) => p.role === e.target.value);
              if (found) setProfile(found);
            }}
          >
            {PROFILES.map((p) => (
              <option key={p.role} value={p.role}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </header>

      {dashboard && (
        <section className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-label">Solde global de la caisse</span>
            <strong className="kpi-value">
              {dashboard.soldeGlobal.toLocaleString("fr-FR")} FCFA
            </strong>
          </div>
          {profile.role === "MEMBRE" && dashboard.soldePersonnel !== undefined && (
            <div className="kpi-card highlight">
              <span className="kpi-label">Mon solde personnel</span>
              <strong className="kpi-value">
                {dashboard.soldePersonnel.toLocaleString("fr-FR")} FCFA
              </strong>
            </div>
          )}
          <div className="kpi-card">
            <span className="kpi-label">Nombre de cotisations</span>
            <strong className="kpi-value">{dashboard.nombreCotisations}</strong>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Membres actives</span>
            <strong className="kpi-value">{dashboard.nombreMembresActives}</strong>
          </div>
        </section>
      )}

      {profile.role === "TRESORIERE" && (
        <section className="card">
          <h2>Enregistrer une cotisation</h2>
          <form onSubmit={handleSubmit} className="form-grid">
            <div>
              <label htmlFor="membre">Membre</label>
              <select
                id="membre"
                value={membre}
                onChange={(e) => setMembre(e.target.value)}
              >
                {membres.map((m) => (
                  <option key={m.id} value={m.nom}>
                    {m.nom}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="montant">Montant (FCFA)</label>
              <input
                id="montant"
                type="number"
                value={montant}
                onChange={(e) => setMontant(e.target.value)}
                placeholder="Ex: 10000"
                required
              />
            </div>
            <div>
              <label htmlFor="referenceRecu">Référence de reçu</label>
              <input
                id="referenceRecu"
                type="text"
                value={referenceRecu}
                onChange={(e) => setReferenceRecu(e.target.value)}
                placeholder="Ex: REC-2026-003"
                required
              />
            </div>
            <div>
              <label htmlFor="libelle">Libellé (optionnel)</label>
              <input
                id="libelle"
                type="text"
                value={libelle}
                onChange={(e) => setLibelle(e.target.value)}
                placeholder="Cotisation mensuelle"
              />
            </div>
            <div className="form-actions">
              <button type="submit">Enregistrer la cotisation</button>
            </div>
          </form>
          {feedback && (
            <p className={`feedback ${feedback.type}`}>{feedback.text}</p>
          )}
        </section>
      )}

      <section className="card">
        <h2>
          {profile.role === "MEMBRE"
            ? "Mes cotisations d'épargne"
            : "Historique complet des cotisations"}
        </h2>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Membre</th>
              <th>Montant</th>
              <th>Référence</th>
              <th>Libellé</th>
            </tr>
          </thead>
          <tbody>
            {epargnes.map((ep) => (
              <tr key={ep.id}>
                <td>{new Date(ep.date).toLocaleDateString("fr-FR")}</td>
                <td>{ep.membre}</td>
                <td>{ep.montant.toLocaleString("fr-FR")} FCFA</td>
                <td>{ep.referenceRecu}</td>
                <td>{ep.libelle}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {profile.role !== "MEMBRE" && (
        <section className="card">
          <h2>Journal d'audit (immuable)</h2>
          <table>
            <thead>
              <tr>
                <th>Horodatage</th>
                <th>Acteur</th>
                <th>Action</th>
                <th>Membre</th>
                <th>Montant</th>
                <th>Référence</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.horodatage).toLocaleString("fr-FR")}</td>
                  <td>{log.acteur} ({log.roleActeur})</td>
                  <td>{log.action}</td>
                  <td>{log.cibleMembre}</td>
                  <td>{log.montant.toLocaleString("fr-FR")} FCFA</td>
                  <td>{log.referenceRecu}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
