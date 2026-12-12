// Notifications de la Société (lot M6.1) : onglets, compteurs, recherche, étiquettes, libellés
// d'action, adresse de destination (sanitisation) et groupes par date, comparés à
// CompanyNotificationsView.tsx du Web (non modifié).
// Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  COMPANY_NOTIFICATION_GROUP_LABELS,
  COMPANY_NOTIFICATION_TABS,
  COMPANY_NOTIFICATION_TEXTS,
  companyNotificationActionLabel,
  companyNotificationDefaultPath,
  companyNotificationMatchesFilter,
  companyNotificationMatchesSearch,
  companyNotificationTag,
  companyNotificationTone,
  companyNotificationWebPath,
  companyWebPathToTarget,
  countCompanyNotifications,
} from "../src/domain/companyNotifications.ts";
import { groupNotifications } from "../src/domain/notifications.ts";

const web = readFileSync(
  fileURLToPath(new URL("../../src/components/notifications/CompanyNotificationsView.tsx", import.meta.url)),
  "utf8"
)
  .replace(/&apos;/g, "'")
  .replace(/\s+/g, " ");

const TYPES = [
  "COMMANDE_CREEE",
  "DEMANDE_PRODUCTION_RECUE",
  "DEMANDE_GENERALE_RECUE",
  "DEMANDE_REPONSE",
  "DEMANDE_ACCEPTEE",
  "DEMANDE_REFUSEE",
  "DATE_ARRIVEE_MODIFIEE",
  "CAMPAGNE_OUVERTE",
];

const notif = (over = {}) => ({
  id: "n1",
  type: "COMMANDE_CREEE",
  title: "Nouvelle commande",
  message: "Un revendeur a commandé 2 t de maïs.",
  relatedEntityType: "order",
  relatedEntityId: "o1",
  actionUrl: null,
  readAt: null,
  createdAt: "2026-11-27T08:00:00Z",
  ...over,
});

test("libellés de l'écran repris du Web, mot pour mot", () => {
  for (const [key, value] of Object.entries(COMPANY_NOTIFICATION_TEXTS)) {
    const text = typeof value === "function" ? value(3).replace("3", "{unreadCount}") : value;
    assert.ok(web.includes(text), `${key} : ${text}`);
  }
  for (const tab of COMPANY_NOTIFICATION_TABS) {
    assert.ok(web.includes(`<span>${tab.label}</span>`), tab.label);
    if (tab.hint) assert.ok(web.includes(`<span className="font-normal">${tab.hint}</span>`), tab.hint);
  }
  for (const label of Object.values(COMPANY_NOTIFICATION_GROUP_LABELS)) assert.ok(web.includes(`label: "${label}"`), label);
});

test("onglets dans l'ordre du Web, légendes NAV-06 sur les demandes et les commandes seulement", () => {
  assert.deepEqual(
    COMPANY_NOTIFICATION_TABS.map((t) => t.value),
    ["ALL", "UNREAD", "DEMANDS", "ORDERS", "CAMPAIGNS"]
  );
  assert.deepEqual(
    COMPANY_NOTIFICATION_TABS.filter((t) => t.hint).map((t) => t.value),
    ["DEMANDS", "ORDERS"]
  );
});

test("étiquette et libellé d'action de chaque type : ceux du Web ; type inconnu : repli", () => {
  for (const type of TYPES) {
    assert.ok(web.includes(`categoryName: "${companyNotificationTag(type)}"`), `${type} : ${companyNotificationTag(type)}`);
    assert.ok(web.includes(`return "${companyNotificationActionLabel(type)}"`), `${type} : ${companyNotificationActionLabel(type)}`);
    assert.notEqual(companyNotificationTone(type), "default", type);
  }
  assert.equal(companyNotificationTag("COMMANDE_LIVREE"), "Notification");
  assert.equal(companyNotificationActionLabel("COMMANDE_LIVREE"), "Consulter");
  assert.equal(companyNotificationTone("COMMANDE_LIVREE"), "default");
});

test("compteurs et onglets : mêmes familles de types que le Web", () => {
  const items = [
    notif({ id: "1", type: "COMMANDE_CREEE" }),
    notif({ id: "2", type: "DEMANDE_GENERALE_RECUE", readAt: "2026-11-27T09:00:00Z" }),
    notif({ id: "3", type: "DEMANDE_PRODUCTION_RECUE" }),
    notif({ id: "4", type: "DEMANDE_REFUSEE", readAt: "2026-11-27T09:00:00Z" }),
    notif({ id: "5", type: "CAMPAGNE_OUVERTE" }),
    notif({ id: "6", type: "DATE_ARRIVEE_MODIFIEE" }),
    notif({ id: "7", type: "TYPE_INCONNU" }),
  ];
  assert.deepEqual(countCompanyNotifications(items), { ALL: 7, UNREAD: 5, DEMANDS: 3, ORDERS: 1, CAMPAIGNS: 2 });
  assert.deepEqual(countCompanyNotifications([]), { ALL: 0, UNREAD: 0, DEMANDS: 0, ORDERS: 0, CAMPAIGNS: 0 });
  // Un type inconnu n'apparaît que sous « Toutes » (et « Non lues » s'il l'est).
  const unknown = items[6];
  assert.ok(companyNotificationMatchesFilter(unknown, "ALL"));
  assert.ok(companyNotificationMatchesFilter(unknown, "UNREAD"));
  for (const filter of ["DEMANDS", "ORDERS", "CAMPAIGNS"]) assert.ok(!companyNotificationMatchesFilter(unknown, filter), filter);
  assert.ok(!companyNotificationMatchesFilter(items[1], "UNREAD"));
});

test("recherche du Web : titre et message, sans tenir compte de la casse", () => {
  const n = notif();
  assert.ok(companyNotificationMatchesSearch(n, ""));
  assert.ok(companyNotificationMatchesSearch(n, "  "));
  assert.ok(companyNotificationMatchesSearch(n, "COMMANDE"));
  assert.ok(companyNotificationMatchesSearch(n, "maïs"));
  assert.ok(!companyNotificationMatchesSearch(n, "haricot"));
});

test("groupes par date avec les libellés de l'espace Société (« Plus anciennes »)", () => {
  const now = new Date(2026, 10, 27, 15, 0, 0);
  const at = (days, hours = 10) => new Date(2026, 10, 27 - days, hours).toISOString();
  const groups = groupNotifications(
    [notif({ id: "a", createdAt: at(0) }), notif({ id: "b", createdAt: at(1) }), notif({ id: "c", createdAt: at(3) }), notif({ id: "d", createdAt: at(30) })],
    now,
    COMPANY_NOTIFICATION_GROUP_LABELS
  );
  assert.deepEqual(
    groups.map((g) => [g.label, g.items.map((n) => n.id)]),
    [
      ["Aujourd'hui", ["a"]],
      ["Hier", ["b"]],
      ["Cette semaine", ["c"]],
      ["Plus anciennes", ["d"]],
    ]
  );
});

test("adresse de destination : celle du Web, ramenée à l'espace Société, jamais vers l'espace Revendeur", () => {
  // Adresse du serveur dans l'espace Société : suivie telle quelle.
  assert.equal(
    companyNotificationWebPath(notif({ actionUrl: "/dashboard/company/orders/o9" })),
    "/dashboard/company/orders/o9"
  );
  // Adresses de l'espace Revendeur : ramenées (comme getCompanyTargetUrl du Web).
  assert.equal(
    companyNotificationWebPath(notif({ actionUrl: "/dashboard/reseller/orders/o9" })),
    "/dashboard/company/orders/o9"
  );
  assert.equal(
    companyNotificationWebPath(notif({ type: "DEMANDE_REPONSE", actionUrl: "/dashboard/reseller/demands/d1" })),
    "/dashboard/company/demands"
  );
  assert.equal(companyNotificationWebPath(notif({ actionUrl: "/dashboard/reseller/campaigns" })), "/dashboard/company");
  // Adresse étrangère ou absente : page de repli selon le type.
  assert.equal(companyNotificationWebPath(notif({ actionUrl: "https://exemple.invalid/x" })), "/dashboard/company/orders/o1");
  assert.equal(
    companyNotificationWebPath(notif({ type: "DEMANDE_GENERALE_RECUE", relatedEntityId: "d7" })),
    "/dashboard/company/demands/d7"
  );
  assert.equal(companyNotificationDefaultPath(notif({ type: "DEMANDE_GENERALE_RECUE", relatedEntityId: null })), "/dashboard/company/demands");
  assert.equal(companyNotificationDefaultPath(notif({ relatedEntityId: null })), "/dashboard/company/orders");
  assert.equal(companyNotificationDefaultPath(notif({ type: "CAMPAGNE_OUVERTE" })), "/dashboard/company/campaigns");
  assert.equal(companyNotificationDefaultPath(notif({ type: "DATE_ARRIVEE_MODIFIEE" })), "/dashboard/company/campaigns");
  assert.equal(companyNotificationDefaultPath(notif({ type: "TYPE_INCONNU" })), "/dashboard/company");
  // Chaque adresse de repli du Web correspond à un écran mobile.
  for (const type of TYPES) {
    for (const relatedEntityId of ["x1", null]) {
      const path = companyNotificationDefaultPath(notif({ type, relatedEntityId }));
      assert.ok(web.includes(path.replace(/\/x1$/, "/${notif.related_entity_id}")), path);
      assert.ok(companyWebPathToTarget(path), path);
    }
  }
});

test("adresse du Web → écran mobile de l'espace Société", () => {
  assert.deepEqual(companyWebPathToTarget("/dashboard/company"), { screen: "dashboard" });
  assert.deepEqual(companyWebPathToTarget("/dashboard/company/"), { screen: "dashboard" });
  assert.deepEqual(companyWebPathToTarget("/dashboard/company/orders?tab=pending"), { screen: "orders" });
  assert.deepEqual(companyWebPathToTarget("/dashboard/company/orders/abc-123"), { screen: "order", id: "abc-123" });
  assert.deepEqual(companyWebPathToTarget("/dashboard/company/demands/d%201"), { screen: "demand", id: "d 1" });
  assert.deepEqual(companyWebPathToTarget("/dashboard/company/notifications"), { screen: "notifications" });
  assert.deepEqual(companyWebPathToTarget("/dashboard/company/profile"), { screen: "profile" });
  // Sans écran équivalent, ou adresse invalide : null (le mobile prend alors la page de repli).
  assert.equal(companyWebPathToTarget("/dashboard/company/campaigns/c1"), null);
  assert.equal(companyWebPathToTarget("/dashboard/company/orders/a/b"), null);
  assert.equal(companyWebPathToTarget("/dashboard/company/demands/%E0%A4%A"), null);
  assert.equal(companyWebPathToTarget("dashboard/company"), null);
  assert.equal(companyWebPathToTarget(""), null);
});
