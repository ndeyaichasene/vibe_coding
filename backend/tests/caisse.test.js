import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createCaisseStore } from "../src/store/caisseStore.js";
import { createApp } from "../src/app.js";

let server;
let baseUrl;

before(async () => {
  const app = createApp(createCaisseStore());
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe("Sprint 1 - Caisse Sociale Femmes Espoir (RM-01 à RM-05)", () => {
  it("RM-02: TRESORIERE peut enregistrer une cotisation valide (201 Created)", async () => {
    const res = await fetch(`${baseUrl}/api/epargnes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-role": "TRESORIERE",
        "x-user-name": "Mariama Sow",
      },
      body: JSON.stringify({
        membre: "Awa Diallo",
        montant: 10000,
        referenceRecu: "REC-2026-100",
        libelle: "Cotisation test",
      }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.montant, 10000);
  });

  it("RM-01: Rejette un montant <= 0 ou > 5 000 000 ou champs manquants (400 Bad Request)", async () => {
    const res = await fetch(`${baseUrl}/api/epargnes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-role": "TRESORIERE",
        "x-user-name": "Mariama Sow",
      },
      body: JSON.stringify({
        membre: "Awa Diallo",
        montant: -500,
        referenceRecu: "REC-2026-101",
      }),
    });
    assert.equal(res.status, 400);
  });

  it("RM-02: PRESIDENTE et MEMBRE ne peuvent pas enregistrer une cotisation (403 Forbidden)", async () => {
    for (const [role, nom] of [
      ["PRESIDENTE", "Aminata Fall"],
      ["MEMBRE", "Awa Diallo"],
    ]) {
      const res = await fetch(`${baseUrl}/api/epargnes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": role,
          "x-user-name": nom,
        },
        body: JSON.stringify({
          membre: "Awa Diallo",
          montant: 5000,
          referenceRecu: `REC-FORBID-${role}`,
        }),
      });
      assert.equal(res.status, 403);
    }
  });

  it("RM-03: Rejette une référence de reçu en doublon (409 Conflict)", async () => {
    const res = await fetch(`${baseUrl}/api/epargnes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-role": "TRESORIERE",
        "x-user-name": "Mariama Sow",
      },
      body: JSON.stringify({
        membre: "Awa Diallo",
        montant: 10000,
        referenceRecu: "REC-2026-100",
      }),
    });
    assert.equal(res.status, 409);
  });

  it("RM-04: MEMBRE ne voit que ses propres épargnes et reçoit 403 sur /api/audit", async () => {
    const resEpargnes = await fetch(`${baseUrl}/api/epargnes`, {
      headers: { "x-user-role": "MEMBRE", "x-user-name": "Awa Diallo" },
    });
    assert.equal(resEpargnes.status, 200);
    const bodyEpargnes = await resEpargnes.json();
    assert.ok(bodyEpargnes.data.every((e) => e.membre === "Awa Diallo"));

    const resAudit = await fetch(`${baseUrl}/api/audit`, {
      headers: { "x-user-role": "MEMBRE", "x-user-name": "Awa Diallo" },
    });
    assert.equal(resAudit.status, 403);
  });

  it("RM-05: PRESIDENTE peut consulter le journal d'audit (200 OK)", async () => {
    const resAudit = await fetch(`${baseUrl}/api/audit`, {
      headers: { "x-user-role": "PRESIDENTE", "x-user-name": "Aminata Fall" },
    });
    assert.equal(resAudit.status, 200);
    const bodyAudit = await resAudit.json();
    assert.ok(bodyAudit.data.some((a) => a.referenceRecu === "REC-2026-100"));
  });
});
