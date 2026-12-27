// Tableau de bord Société (lot M4) : alertes, premiers pas, actions à traiter, textes du Web.
// Les blocs ci-dessous sont des entrées construites par le test ; aucun n'est affiché à l'écran.
// Exécution : npm test.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const {
  VISIBLE_ALERTS,
  buildDashboardAlerts,
  buildFirstSteps,
  dayLabel,
  daysUntil,
  demandActionSubtitle,
  demandActionTitle,
  firstStepsComplete,
  firstStepsProgress,
  greeting,
  moreAlertsLabel,
  orderActionBadge,
  requiredActionsLabel,
  verificationLabel,
} = await import("../src/domain/companyDashboard.ts");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readWeb = (path) => readFileSync(join(root, "..", path), "utf8");

const NOW = new Date("2026-11-26T09:00:00Z");
const inDays = (n) => new Date(NOW.getTime() + n * 86400000).toISOString().slice(0, 10);

const okBlock = (data) => ({ ok: true, data });
const down = { ok: false };

function dashboard({ products = 1, productions = 1, campaigns = 1, active = [], pending = 0 } = {}) {
  return {
    productsCount: products === null ? down : okBlock(products),
    productions: productions === null ? down : okBlock({ total: productions, growing: 0, harvested: 0 }),
    campaigns:
      campaigns === null
        ? down
        : okBlock({ activeCount: active.length, totalCount: campaigns, reservedByUnit: {}, availableByUnit: {}, active }),
    orders: pending === null ? down : okBlock({ total: 0, toProcess: 0, delivered: 0, revenueByCurrency: { CDF: 0, USD: 0 }, pendingCount: pending }),
  };
}

const campaign = (id, endDate, destinations = []) => ({ id, title: `Campagne ${id}`, endDate, destinations });

test("jours restants en jours entiers UTC et libellés du Web", () => {
  assert.equal(daysUntil(inDays(0), NOW), 0);
  assert.equal(daysUntil(inDays(3), NOW), 3);
  assert.equal(daysUntil(inDays(-2), NOW), -2);
  assert.equal(dayLabel(0), "aujourd'hui");
  assert.equal(dayLabel(1), "demain");
  assert.equal(dayLabel(4), "dans 4 jours");
});

test("alertes : commandes en attente d'abord, puis campagne qui se termine (la plus proche)", () => {
  const alerts = buildDashboardAlerts(
    dashboard({ pending: 2, active: [campaign("a", inDays(6)), campaign("b", inDays(1)), campaign("c", inDays(30))] }),
    NOW
  );
  assert.deepEqual(
    alerts.map((a) => a.message),
    ["2 commandes attendent votre confirmation", 'Campagne "Campagne b" se termine demain']
  );
  assert.equal(alerts[0].target, "orders");
  assert.equal(alerts[1].target, "campaigns");
  assert.equal(buildDashboardAlerts(dashboard({ pending: 1 }), NOW)[0].message, "1 commande attend votre confirmation");
});

test("alertes : date limite d'une destination (5 jours) seulement sans fin de campagne proche", () => {
  const active = [
    campaign("a", inDays(20), [
      { id: "d1", cityName: "Goma", orderDeadlineDate: inDays(4) },
      { id: "d2", cityName: null, orderDeadlineDate: inDays(2) },
      { id: "d3", cityName: "Bukavu", orderDeadlineDate: inDays(-1) },
    ]),
  ];
  assert.deepEqual(
    buildDashboardAlerts(dashboard({ active }), NOW).map((a) => a.message),
    ['Clôture des commandes pour "une destination" dans 2 jours']
  );
  const withEnding = [...active, campaign("z", inDays(0))];
  assert.deepEqual(
    buildDashboardAlerts(dashboard({ active: withEnding }), NOW).map((a) => a.type),
    ["campaign_ending"]
  );
});

test("alertes : campagnes actives sans échéance, sinon message neutre honnête", () => {
  assert.deepEqual(
    buildDashboardAlerts(dashboard({ active: [campaign("a", inDays(30)), campaign("b", null)] }), NOW).map((a) => a.message),
    ["2 campagnes commerciales actives sur le marché"]
  );
  assert.equal(
    buildDashboardAlerts(dashboard({ active: [campaign("a", null)] }), NOW)[0].message,
    "1 campagne commerciale active sur le marché"
  );
  assert.equal(
    buildDashboardAlerts(dashboard(), NOW)[0].message,
    "Tout est à jour. Votre société est opérationnelle sur Radiza."
  );
  assert.equal(buildDashboardAlerts(dashboard({ products: 0 }), NOW)[0].message, "Aucune alerte pour le moment.");
  // Une lecture en échec : jamais « tout est à jour ».
  for (const failed of [{ products: null }, { productions: null }, { campaigns: null }, { pending: null }]) {
    const alerts = buildDashboardAlerts(dashboard(failed), NOW);
    assert.deepEqual(alerts.map((a) => a.message), ["Certaines données sont temporairement indisponibles."], JSON.stringify(failed));
    assert.equal(alerts[0].target, null);
  }
});

test("textes des alertes repris de la page du Web", () => {
  const page = readWeb("src/app/dashboard/company/page.tsx");
  for (const text of [
    "1 commande attend votre confirmation",
    "commandes attendent votre confirmation",
    "1 campagne commerciale active sur le marché",
    "campagnes commerciales actives sur le marché",
    "Certaines données sont temporairement indisponibles.",
    "Aucune alerte pour le moment.",
    "Tout est à jour. Votre société est opérationnelle sur Radiza.",
    "Clôture des commandes pour",
    "se termine ${dayLabel(days)}",
  ]) {
    assert.ok(page.includes(text), text);
  }
  const card = readWeb("src/components/company/dashboard/DashboardAlertCard.tsx");
  assert.match(card, new RegExp(`VISIBLE_ALERTS = ${VISIBLE_ALERTS};`));
  assert.ok(card.includes("Afficher l'autre alerte") && card.includes("Afficher les ${hiddenCount} autres alertes"));
  assert.equal(moreAlertsLabel(1), "Afficher l'autre alerte");
  assert.equal(moreAlertsLabel(4), "Afficher les 4 autres alertes");
});

test("premiers pas : fait, à faire, ou indisponible si la lecture a échoué", () => {
  const steps = buildFirstSteps(dashboard({ products: 0, productions: null, campaigns: 2 }));
  assert.deepEqual(
    steps.map((s) => [s.key, s.done]),
    [
      ["product", false],
      ["production", null],
      ["campaign", true],
    ]
  );
  assert.equal(firstStepsComplete(steps), false);
  assert.equal(firstStepsProgress(steps), "1 étape sur 3 terminée");
  const done = buildFirstSteps(dashboard());
  assert.equal(firstStepsComplete(done), true);
  assert.equal(firstStepsProgress(done), "3 étapes sur 3 terminées");
  const web = readWeb("src/app/dashboard/company/page.tsx");
  for (const step of steps) {
    assert.ok(web.includes(`label: "${step.label}"`), step.label);
    assert.ok(web.includes(`actionLabel: "${step.actionLabel}"`), step.actionLabel);
  }
});

test("actions à traiter, en-tête : libellés du Web", () => {
  assert.equal(
    demandActionTitle({ productName: null, quantity: 5, unit: "tonne", provinceName: null }),
    "Produit recherché"
  );
  assert.equal(
    demandActionSubtitle({ productName: "Maïs", quantity: 5, unit: "tonne", provinceName: null }),
    "5 tonnes — Province non précisée"
  );
  assert.deepEqual(["pending", "confirmed", "preparing"].map(orderActionBadge), ["En attente", "Confirmée", "En préparation"]);
  assert.equal(requiredActionsLabel(1), "1 action requise");
  assert.equal(requiredActionsLabel(4), "4 actions requises");
  assert.deepEqual([greeting(8), greeting(12), greeting(17), greeting(18)], ["Bonjour", "Bon après-midi", "Bon après-midi", "Bonsoir"]);
  assert.equal(verificationLabel("verified"), "Société vérifiée");
  assert.equal(verificationLabel("unverified"), "Société inscrite sur la plateforme");
  const page = readWeb("src/app/dashboard/company/page.tsx");
  assert.ok(page.includes('"Province non précisée"') && page.includes("recherché`"));
});
