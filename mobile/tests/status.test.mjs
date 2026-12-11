// Statuts métier (lot M2) : les libellés mobiles doivent rester identiques à ceux des badges du Web.
// Les fichiers du Web sont seulement lus. Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  CAMPAIGN_STATUS_LABELS,
  DEMAND_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PRODUCTION_STATUS_LABELS,
  STATUS_FALLBACK,
  normalizeStatus,
  statusLabel,
} from "../src/domain/status.ts";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const readWeb = (path) => readFileSync(join(webRoot, path), "utf8");

/** Extrait { statut: { label, shortLabel? } } d'un badge du Web. */
function webLabels(path) {
  const source = readWeb(path);
  const labels = {};
  const entry = /(\w+):\s*\{\s*label:\s*"([^"]+)"(?:,\s*shortLabel:\s*"([^"]+)")?/g;
  for (const [, status, label, shortLabel] of source.matchAll(entry)) {
    labels[status] = shortLabel ? { label, shortLabel } : { label };
  }
  return labels;
}

function assertSameLabels(mobile, path) {
  const web = webLabels(path);
  assert.deepEqual(Object.keys(mobile).sort(), Object.keys(web).sort(), `statuts de ${path}`);
  for (const [status, { label, shortLabel }] of Object.entries(web)) {
    assert.equal(mobile[status].label, label, `${path} : ${status}`);
    if (shortLabel) assert.equal(mobile[status].shortLabel, shortLabel, `${path} : ${status} (court)`);
  }
}

test("productions : libellés de ProductionStatusBadge du Web", () => {
  assertSameLabels(PRODUCTION_STATUS_LABELS, "src/components/productions/ProductionStatusBadge.tsx");
});

test("campagnes : libellés de CampaignStatusBadge du Web", () => {
  assertSameLabels(CAMPAIGN_STATUS_LABELS, "src/components/campaigns/CampaignStatusBadge.tsx");
});

test("demandes : libellés de DemandStatusBadge du Web", () => {
  assertSameLabels(DEMAND_STATUS_LABELS, "src/components/demands/DemandStatusBadge.tsx");
});

test("commandes : libellés complets et courts d'OrderStatusBadge du Web", () => {
  assertSameLabels(ORDER_STATUS_LABELS, "src/components/orders/OrderStatusBadge.tsx");
});

test("statuts des types du Web : mêmes valeurs, aucune entité fusionnée", () => {
  const unionOf = (path, name) => {
    const source = readWeb(path);
    const match = source.match(new RegExp(`export type ${name} =([^;]+);`));
    assert.ok(match, `${name} introuvable dans ${path}`);
    return [...match[1].matchAll(/"(\w+)"/g)].map((m) => m[1]).sort();
  };
  assert.deepEqual(Object.keys(PRODUCTION_STATUS_LABELS).sort(), unionOf("src/lib/queries/productions.ts", "ProductionStatus"));
  assert.deepEqual(Object.keys(CAMPAIGN_STATUS_LABELS).sort(), unionOf("src/lib/queries/campaigns.ts", "CampaignStatus"));
  assert.deepEqual(Object.keys(DEMAND_STATUS_LABELS).sort(), unionOf("src/lib/queries/demands.ts", "DemandStatus"));
  assert.deepEqual(Object.keys(ORDER_STATUS_LABELS).sort(), unionOf("src/lib/queries/orders.ts", "OrderStatus"));
});

test("valeur inconnue : statut de repli du Web", () => {
  assert.equal(normalizeStatus("production", "inconnu"), STATUS_FALLBACK.production);
  assert.equal(normalizeStatus("campaign", null), "draft");
  assert.equal(normalizeStatus("demand", undefined), "active");
  assert.equal(normalizeStatus("order", "toString"), "pending");
  assert.equal(normalizeStatus("order", "ready"), "ready");
});

test("libellé complet ou court", () => {
  assert.equal(statusLabel("order", "pending"), "En attente de confirmation");
  assert.equal(statusLabel("order", "pending", true), "En attente");
  assert.equal(statusLabel("production", "growing", true), "En culture");
  assert.equal(statusLabel("campaign", "active"), "Ouverte / Active");
});
