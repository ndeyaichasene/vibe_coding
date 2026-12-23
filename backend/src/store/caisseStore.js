// Store mémoire préparé pour une future migration PostgreSQL (UNIQUE(reference_recu))

const INITIAL_MEMBRES = [
  { id: 1, nom: "Mariama Sow", role: "TRESORIERE", active: true },
  { id: 2, nom: "Aminata Fall", role: "PRESIDENTE", active: true },
  { id: 3, nom: "Awa Diallo", role: "MEMBRE", active: true },
  { id: 4, nom: "Fatou Ndiaye", role: "MEMBRE", active: true },
];

const INITIAL_EPARGNES = [
  {
    id: 1,
    membre: "Awa Diallo",
    montant: 15000,
    referenceRecu: "REC-2026-001",
    libelle: "Cotisation mensuelle Janvier",
    enregistrePar: "Mariama Sow",
    date: "2026-01-15T10:00:00.000Z",
  },
  {
    id: 2,
    membre: "Fatou Ndiaye",
    montant: 20000,
    referenceRecu: "REC-2026-002",
    libelle: "Épargne volontaire",
    enregistrePar: "Mariama Sow",
    date: "2026-01-16T14:30:00.000Z",
  },
];

const INITIAL_AUDIT = [
  {
    id: 1,
    horodatage: "2026-01-15T10:00:00.000Z",
    acteur: "Mariama Sow",
    roleActeur: "TRESORIERE",
    action: "ENREGISTREMENT_EPARGNE",
    cibleMembre: "Awa Diallo",
    montant: 15000,
    referenceRecu: "REC-2026-001",
  },
  {
    id: 2,
    horodatage: "2026-01-16T14:30:00.000Z",
    acteur: "Mariama Sow",
    roleActeur: "TRESORIERE",
    action: "ENREGISTREMENT_EPARGNE",
    cibleMembre: "Fatou Ndiaye",
    montant: 20000,
    referenceRecu: "REC-2026-002",
  },
];

export function createCaisseStore() {
  const membres = INITIAL_MEMBRES.map((m) => ({ ...m }));
  const epargnes = INITIAL_EPARGNES.map((e) => ({ ...e }));
  const auditLogs = INITIAL_AUDIT.map((a) => ({ ...a }));
  const references = new Set(epargnes.map((e) => e.referenceRecu));

  return {
    getMembres() {
      return membres.map((m) => ({ ...m }));
    },
    findMembreByNom(nom) {
      return membres.find((m) => m.nom.toLowerCase() === nom.trim().toLowerCase()) || null;
    },
    hasReference(referenceRecu) {
      return references.has(referenceRecu);
    },
    addEpargne(epargne) {
      const record = {
        id: epargnes.length + 1,
        ...epargne,
      };
      epargnes.push(record);
      references.add(record.referenceRecu);
      return { ...record };
    },
    getEpargnes() {
      return epargnes.map((e) => ({ ...e }));
    },
    addAuditLog(entry) {
      const record = Object.freeze({
        id: auditLogs.length + 1,
        ...entry,
      });
      auditLogs.push(record);
      return { ...record };
    },
    getAuditLogs() {
      return auditLogs.map((a) => ({ ...a }));
    },
  };
}

export const defaultStore = createCaisseStore();
