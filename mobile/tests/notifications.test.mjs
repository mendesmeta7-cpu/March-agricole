// Notifications du revendeur (lot M5) : onglets, compteurs, étiquettes, libellés d'action, adresse
// de destination et groupes par date, comparés à ResellerNotificationsView.tsx du Web (non modifié).
// Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import {
  NOTIFICATION_FILTER_LABELS,
  NOTIFICATION_GROUP_LABELS,
  NOTIFICATION_TEXTS,
  countNotifications,
  groupNotifications,
  isUnread,
  notificationActionLabel,
  notificationDefaultPath,
  notificationMatchesFilter,
  notificationTag,
  notificationTone,
  notificationWebPath,
  unreadBadgeLabel,
} from "../src/domain/notifications.ts";

const web = readFileSync(
  fileURLToPath(new URL("../../src/components/notifications/ResellerNotificationsView.tsx", import.meta.url)),
  "utf8"
)
  .replace(/&apos;/g, "'")
  .replace(/\s+/g, " ");

const TYPES = [
  "DEMANDE_REPONSE",
  "DEMANDE_ACCEPTEE",
  "DEMANDE_REFUSEE",
  "CAMPAGNE_OUVERTE",
  "COMMANDE_CREEE",
  "DATE_ARRIVEE_MODIFIEE",
];

const notif = (over = {}) => ({
  id: "n1",
  type: "DEMANDE_REPONSE",
  title: "Titre",
  message: "Message",
  relatedEntityType: "demand",
  relatedEntityId: "d1",
  actionUrl: null,
  readAt: null,
  createdAt: "2026-11-27T08:00:00Z",
  ...over,
});

test("libellés de l'écran repris du Web, mot pour mot", () => {
  for (const [key, text] of Object.entries(NOTIFICATION_TEXTS)) assert.ok(web.includes(text), `${key} : ${text}`);
  for (const label of [...Object.values(NOTIFICATION_FILTER_LABELS), ...Object.values(NOTIFICATION_GROUP_LABELS)]) {
    assert.ok(web.includes(label), label);
  }
});

test("étiquette et libellé d'action de chaque type : ceux du Web ; type inconnu : repli", () => {
  for (const type of TYPES) {
    assert.ok(web.includes(`tag: "${notificationTag(type)}"`), `${type} : ${notificationTag(type)}`);
    assert.ok(web.includes(`return "${notificationActionLabel(type)}"`), `${type} : ${notificationActionLabel(type)}`);
    assert.notEqual(notificationTone(type), "default", type);
  }
  assert.equal(notificationTag("TYPE_INCONNU"), "Notification");
  assert.equal(notificationActionLabel("TYPE_INCONNU"), "Consulter");
  assert.equal(notificationTone("TYPE_INCONNU"), "default");
});

// Écart voulu avec le Web (ADR-110) : le serveur envoie aussi au revendeur la livraison confirmée et la
// fermeture d'une offre, que le Web range sous « Notification ». Sur mobile, elles sont nommées, comptées
// avec les commandes et ouvrent la commande concernée.
test("livraison et offre fermée : nommées sur mobile, encore sans étiquette sur le Web", () => {
  assert.deepEqual(
    ["COMMANDE_LIVREE", "DESTINATION_FERMEE"].map((type) => [notificationTag(type), notificationActionLabel(type), notificationTone(type)]),
    [
      ["Commande livrée", "Détails de la commande", "delivered"],
      ["Offre fermée", "Détails de la commande", "closed"],
    ]
  );
  assert.ok(!web.includes('"COMMANDE_LIVREE"') && !web.includes('"DESTINATION_FERMEE"'), "le Web ne les connaît pas encore : retirer cet écart ce jour-là");
});

test("onglets et compteurs : catégories du Web, non lues d'après read_at", () => {
  const items = [
    notif({ id: "1", type: "DEMANDE_REPONSE" }),
    notif({ id: "2", type: "DEMANDE_REFUSEE", readAt: "2026-11-26T10:00:00Z" }),
    notif({ id: "3", type: "CAMPAGNE_OUVERTE" }),
    notif({ id: "4", type: "COMMANDE_CREEE", readAt: "2026-11-26T10:00:00Z" }),
    notif({ id: "5", type: "DATE_ARRIVEE_MODIFIEE" }),
    notif({ id: "6", type: "COMMANDE_LIVREE" }),
  ];
  assert.deepEqual(countNotifications(items), { total: 6, unread: 4, demands: 2, campaigns: 1, orders: 3 });
  assert.deepEqual(countNotifications([]), { total: 0, unread: 0, demands: 0, campaigns: 0, orders: 0 });
  const ids = (filter) => items.filter((n) => notificationMatchesFilter(n, filter)).map((n) => n.id);
  assert.deepEqual(ids("ALL"), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(ids("UNREAD"), ["1", "3", "5", "6"]);
  assert.deepEqual(ids("DEMANDS"), ["1", "2"]);
  assert.deepEqual(ids("CAMPAIGNS"), ["3"]);
  assert.deepEqual(ids("ORDERS"), ["4", "5", "6"], "livraison confirmée rangée avec les commandes (ADR-110)");
  assert.equal(isUnread(notif()), true);
  assert.equal(isUnread(notif({ readAt: "2026-11-26T10:00:00Z" })), false);
});

test("pastille de l'en-tête : nombre de non lues, ou « Tout est à jour »", () => {
  assert.equal(unreadBadgeLabel(0), "Tout est à jour");
  assert.equal(unreadBadgeLabel(1), "1 non lue");
  assert.equal(unreadBadgeLabel(3), "3 non lues");
  assert.ok(web.includes("Tout est à jour"));
});

test("adresse de destination : espace Revendeur seulement, adresses Société ramenées (anti-fuite)", () => {
  // Adresses écrites par le serveur (migrations) : suivies telles quelles.
  assert.equal(notificationWebPath(notif({ actionUrl: "/dashboard/reseller/demands" })), "/dashboard/reseller/demands");
  assert.equal(
    notificationWebPath(notif({ type: "COMMANDE_CREEE", actionUrl: "/dashboard/reseller/orders/o1" })),
    "/dashboard/reseller/orders/o1"
  );
  // Adresses de l'espace Société : jamais suivies telles quelles.
  assert.equal(
    notificationWebPath(notif({ type: "COMMANDE_CREEE", actionUrl: "/dashboard/company/orders/o1" })),
    "/dashboard/reseller/orders/o1"
  );
  assert.equal(notificationWebPath(notif({ actionUrl: "/dashboard/company/demands/d1" })), "/dashboard/reseller/demands");
  assert.equal(notificationWebPath(notif({ actionUrl: "/dashboard/company/productions" })), "/dashboard/reseller");
  // Adresse hors espace Revendeur (externe, admin, vide) : page de repli selon le type.
  for (const actionUrl of [null, "", "https://exemple.invalid/piege", "/dashboard/admin", "/campaigns/c1"]) {
    assert.equal(notificationWebPath(notif({ actionUrl })), "/dashboard/reseller/demands", String(actionUrl));
  }
});

test("pages de repli selon le type (fin de getTargetUrl du Web)", () => {
  assert.equal(notificationDefaultPath(notif({ type: "DEMANDE_ACCEPTEE" })), "/dashboard/reseller/demands");
  assert.equal(notificationDefaultPath(notif({ type: "CAMPAGNE_OUVERTE" })), "/dashboard/reseller/campaigns");
  assert.equal(
    notificationDefaultPath(notif({ type: "DATE_ARRIVEE_MODIFIEE", relatedEntityId: "o9" })),
    "/dashboard/reseller/orders/o9"
  );
  assert.equal(notificationDefaultPath(notif({ type: "COMMANDE_CREEE", relatedEntityId: null })), "/dashboard/reseller/orders");
  assert.equal(notificationDefaultPath(notif({ type: "TYPE_INCONNU" })), "/dashboard/reseller");
  // ADR-110 : la commande concernée, et non l'accueil.
  for (const type of ["COMMANDE_LIVREE", "DESTINATION_FERMEE"]) {
    assert.equal(notificationDefaultPath(notif({ type, relatedEntityId: "o7" })), "/dashboard/reseller/orders/o7", type);
  }
});

test("groupes par date : aujourd'hui, hier, 7 derniers jours, plus ancien ; groupes vides absents", () => {
  const now = new Date(2026, 10, 27, 15, 0, 0); // 27 novembre 2026, 15 h, heure du téléphone
  const at = (day, hour) => new Date(2026, 10, day, hour, 0, 0).toISOString();
  const items = [
    notif({ id: "today", createdAt: at(27, 0) }),
    notif({ id: "yesterday-late", createdAt: at(26, 23) }),
    notif({ id: "yesterday", createdAt: at(26, 0) }),
    notif({ id: "week", createdAt: at(20, 0) }),
    notif({ id: "older", createdAt: at(19, 23) }),
  ];
  const groups = groupNotifications(items, now);
  assert.deepEqual(
    groups.map((g) => [g.id, g.label, g.items.map((n) => n.id)]),
    [
      ["TODAY", "Aujourd'hui", ["today"]],
      ["YESTERDAY", "Hier", ["yesterday-late", "yesterday"]],
      ["THIS_WEEK", "Cette semaine", ["week"]],
      ["OLDER", "Plus ancien", ["older"]],
    ]
  );
  assert.deepEqual(
    groupNotifications([notif({ id: "x", createdAt: at(27, 9) })], now).map((g) => g.id),
    ["TODAY"]
  );
  assert.deepEqual(groupNotifications([], now), []);
});
