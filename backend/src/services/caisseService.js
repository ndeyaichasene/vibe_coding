const MAX_MONTANT = 5_000_000;

export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function createCaisseService(store) {
  return {
    getDashboard(user) {
      const epargnes = store.getEpargnes();
      const membres = store.getMembres();
      const soldeGlobal = epargnes.reduce((sum, e) => sum + e.montant, 0);

      const data = {
        soldeGlobal,
        nombreCotisations: epargnes.length,
        nombreMembresActives: membres.filter((m) => m.active).length,
      };

      if (user.role === "MEMBRE") {
        data.soldePersonnel = epargnes
          .filter((e) => e.membre.toLowerCase() === user.nom.toLowerCase())
          .reduce((sum, e) => sum + e.montant, 0);
      }

      return data;
    },

    getMembres() {
      return store.getMembres();
    },

    getEpargnes(user) {
      const epargnes = store.getEpargnes();
      // RM-04: Isolation ABAC pour MEMBRE
      if (user.role === "MEMBRE") {
        return epargnes.filter(
          (e) => e.membre.toLowerCase() === user.nom.toLowerCase()
        );
      }
      return epargnes;
    },

    enregistrerEpargne(payload, user) {
      // RM-02: Seule TRESORIERE peut enregistrer une cotisation
      if (user.role !== "TRESORIERE") {
        throw new AppError(403, "Seule la Trésorière peut enregistrer une cotisation.");
      }

      const membre = typeof payload?.membre === "string" ? payload.membre.trim() : "";
      const referenceRecu =
        typeof payload?.referenceRecu === "string" ? payload.referenceRecu.trim() : "";
      const libelle =
        typeof payload?.libelle === "string" && payload.libelle.trim()
          ? payload.libelle.trim()
          : "Cotisation d'épargne";
      const montant = payload?.montant;

      // RM-01: Validation montant & champs obligatoires
      if (!membre || !referenceRecu) {
        throw new AppError(400, "Le nom de la membre et la référence de reçu sont obligatoires.");
      }

      if (!Number.isInteger(montant) || montant <= 0 || montant > MAX_MONTANT) {
        throw new AppError(
          400,
          "Le montant doit être un entier strictement positif (<= 5 000 000 FCFA)."
        );
      }

      // RM-03: Idempotence / Anti-doublon
      if (store.hasReference(referenceRecu)) {
        throw new AppError(409, `La référence de reçu ${referenceRecu} existe déjà.`);
      }

      const horodatage = new Date().toISOString();
      const nouvelleEpargne = store.addEpargne({
        membre,
        montant,
        referenceRecu,
        libelle,
        enregistrePar: user.nom,
        date: horodatage,
      });

      // RM-05: Audit Trail immuable
      store.addAuditLog({
        horodatage,
        acteur: user.nom,
        roleActeur: user.role,
        action: "ENREGISTREMENT_EPARGNE",
        cibleMembre: membre,
        montant,
        referenceRecu,
      });

      return nouvelleEpargne;
    },

    getAuditLogs(user) {
      // RM-04: MEMBRE n'a pas accès au journal d'audit
      if (user.role === "MEMBRE") {
        throw new AppError(403, "Accès au journal d'audit interdit pour le rôle MEMBRE.");
      }
      return store.getAuditLogs();
    },
  };
}
