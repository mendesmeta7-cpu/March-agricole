// Services Supabase de l'espace Revendeur : fiches des sociétés (CompanyService) et commandes
// (OrderService). Double du client (helpers/fakeSupabase.mjs) : aucun réseau. Valeurs d'essai
// seulement (identifiants 00000000-…, adresses en .invalid) : elles ne sortent pas des tests (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const compMod = await import("../src/services/supabase/companies.ts");
const ordMod = await import("../src/services/supabase/orders.ts");
const supa = await import("../src/services/supabase/index.ts");

const USER = "00000000-0000-4000-8000-0000000000e1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const noSession = { data: { session: null }, error: null };
const malformed = { message: "invalid input syntax for type uuid", code: "22P02" };
const outage = { message: "connection reset", code: "XX000" };
const sqlRefusal = (message) => ({ message, code: "P0001" });

const companyRow = { id: "co-1", name: "Société d'essai", slug: "societe-essai", description: "Présentation d'essai", logo_url: null, city: "Ville S", verification_status: "verified", is_active: true, created_at: "2026-01-02T00:00:00Z", provinces: [{ name: "Province d'essai" }], countries: { name: "Pays d'essai" } };
const productionRow = (over = {}) => ({ id: "prod-1", company_id: "co-1", product_id: "pr-1", title: "Production d'essai", description: null, main_image_url: null, location_name: "Lieu", expected_quantity: "12.5", unit: null, planting_start_month: 3, planting_end_month: 4, harvest_start_month: 8, harvest_end_month: 13, period_start: "2026-01-01", period_end: null, status: "growing", created_at: "2026-02-01T00:00:00Z", product: [{ id: "pr-1", name: "Maïs d'essai", category: "Céréales", default_unit: "tonne", image_url: null }], ...over });

const orderRow = (over = {}) => ({
  id: "ord-1", order_number: "CMD-ESSAI-1", reseller_id: USER, company_id: "co-1", campaign_id: "camp-1", production_id: null, origin_type: "campaign",
  total_amount: "150.00", currency: "USD", delivery_province_id: "prov-1", delivery_city: "Ville saisie", delivery_address: "Adresse d'essai", status: "pending", notes: "Note d'essai",
  delivered_at: null, delivered_quantity: null, delivered_by: null, delivery_notes: null,
  company_name_snapshot: "Nom figé", campaign_title_snapshot: "Titre figé", production_title_snapshot: null,
  destination_id: "dest-1", depot_id: "dep-1", expected_arrival_date_snapshot: null, destination_city_snapshot: null, depot_name_snapshot: null,
  destination: { id: "dest-1", city_name: "Ville D", expected_arrival_date: "2026-12-20", previous_arrival_date: "2026-12-15" },
  depot: [{ id: "dep-1", name: "Dépôt d'essai", commune: "Commune", quartier: null, address: "Rue", complement: null }],
  created_at: "2026-12-01T10:00:00Z", updated_at: "2026-12-01T10:00:00Z",
  company: companyRow, delivery_province: { id: "prov-1", name: "Province d'essai", code: "PE" },
  campaign: { id: "camp-1", title: "Campagne d'essai", unit: "tonne", unit_price: "50", currency: "USD" },
  order_items: [{ id: "it-1", product_id: "pr-1", quantity: "3", unit: "tonne", unit_price: "50", subtotal: "150", product_name_snapshot: "Maïs figé", product: { id: "pr-1", name: "Maïs d'essai", category: "Céréales", default_unit: "tonne", image_url: null } }],
  stock_reservations: [{ id: "res-1", campaign_id: "camp-1", quantity: "3", status: "active" }],
  ...over,
});

test("fiche société : colonnes publiques du Web seulement (aucun téléphone, e-mail ni adresse), société active ; introuvable ≠ panne", async () => {
  const f = fakeDb({ responses: { companies: [{ data: companyRow, error: null }, { data: null, error: null }, { data: null, error: malformed }, { data: null, error: outage }] } });
  const svc = compMod.createSupabaseCompanyService(f.client);
  const r = await svc.getProfile("co-1");
  assert.equal(r.ok, true);
  assert.deepEqual(r.data, { id: "co-1", name: "Société d'essai", logoUrl: null, city: "Ville S", provinceName: "Province d'essai", countryName: "Pays d'essai", verified: true, description: "Présentation d'essai", createdAt: "2026-01-02T00:00:00Z" });
  const ops = f.calls[0].ops;
  const columns = ops.find((o) => o[0] === "select")[1];
  for (const privee of ["phone", "email", "address", "created_by"]) assert.ok(!new RegExp(`\\b${privee}\\b`).test(columns), privee);
  assert.deepEqual(ops.filter((o) => o[0] === "eq"), [["eq", "id", "co-1"], ["eq", "is_active", true]]);
  assert.equal((await svc.getProfile("co-1")).error.code, "NOT_FOUND");
  assert.equal((await svc.getProfile("pas-un-uuid")).error.code, "NOT_FOUND");
  const down = await svc.getProfile("co-1");
  assert.notEqual(down.error.code, "NOT_FOUND", "une panne n'est jamais « introuvable »");
  assert.equal(down.error.message, compMod.COMPANY_LOAD_FAILED_MESSAGE);
});

test("productions d'une société : publiques, statuts du flux, plus récentes d'abord ; panne = erreur, jamais une liste vide", async () => {
  const f = fakeDb({ responses: { productions: [{ data: [productionRow(), { id: null }], error: null }, { data: null, error: outage }] } });
  const svc = compMod.createSupabaseCompanyService(f.client);
  const r = await svc.listProductions("co-1");
  assert.equal(r.data.length, 1);
  assert.deepEqual(r.data[0], { id: "prod-1", title: "Production d'essai", productName: "Maïs d'essai", category: "Céréales", imageUrl: null, expectedQuantity: 12.5, unit: "tonne", status: "growing", season: { plantingStart: 3, plantingEnd: 4, harvestStart: 8, harvestEnd: null } });
  assert.deepEqual(f.calls[0].ops.slice(2), [["eq", "company_id", "co-1"], ["eq", "is_public", true], ["in", "status", ["planned", "growing", "harvested"]], ["order", "created_at", { ascending: false }]]);
  const down = await svc.listProductions("co-1");
  assert.equal(down.ok, false);
  assert.equal(down.error.message, compMod.COMPANY_PRODUCTIONS_FAILED_MESSAGE);
});

test("commandes : sans session, aucune lecture ; liste du revendeur connecté, sans le jeton du QR, replis du Web", async () => {
  const anonymous = fakeDb({ auth: { getSession: noSession } });
  const none = await ordMod.createSupabaseOrderService(anonymous.client).listMine();
  assert.equal(none.error.code, "UNAUTHENTICATED");
  assert.equal(anonymous.calls.length, 0);

  const bare = orderRow({ company: null, campaign: null, destination: null, depot: null, order_items: [], company_name_snapshot: "Nom figé", campaign_title_snapshot: null, destination_city_snapshot: null, delivery_city: "Ville saisie", status: "inconnu" });
  const f = fakeDb({ auth: { getSession: session }, responses: { orders: [{ data: [orderRow(), bare], error: null }, { data: null, error: outage }] } });
  const svc = ordMod.createSupabaseOrderService(f.client);
  const r = await svc.listMine();
  assert.equal(r.data.length, 2);
  assert.deepEqual(r.data[0], { id: "ord-1", orderNumber: "CMD-ESSAI-1", status: "pending", createdAt: "2026-12-01T10:00:00Z", companyName: "Société d'essai", campaignTitle: "Campagne d'essai", productName: "Maïs d'essai", quantity: 3, unit: "tonne", totalAmount: 150, currency: "USD", destinationCity: "Ville D", depotName: "Dépôt d'essai (Commune)", expectedArrivalDate: "2026-12-20" });
  assert.equal(r.data[1].companyName, "Nom figé");
  assert.equal(r.data[1].campaignTitle, "Offre commerciale");
  assert.equal(r.data[1].productName, "Offre commerciale");
  assert.equal(r.data[1].destinationCity, "Ville saisie");
  assert.equal(r.data[1].status, "pending", "statut inconnu : repli du domaine");
  const ops = f.calls[0].ops;
  assert.ok(!ops.find((o) => o[0] === "select")[1].includes("qr_code_token"), "la liste ne lit jamais le jeton");
  assert.deepEqual(ops.slice(2), [["eq", "reseller_id", USER], ["order", "created_at", { ascending: false }]]);
  const down = await svc.listMine();
  assert.equal(down.ok, false, "panne : erreur, jamais « aucune commande »");
});

test("fiche commande : détail, réservation, dépôt, annulation permise en attente seulement ; introuvable et mal formé", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { orders: [
    { data: orderRow(), error: null },
    { data: orderRow({ status: "confirmed", delivered_quantity: "0", stock_reservations: [] }), error: null },
    { data: null, error: null },
    { data: null, error: malformed },
  ] } });
  const svc = ordMod.createSupabaseOrderService(f.client);
  const d = (await svc.getMine("ord-1")).data;
  assert.equal(d.canCancel, true);
  assert.equal(d.reservedQuantity, 3);
  assert.equal(d.previousArrivalDate, "2026-12-15");
  assert.deepEqual(d.depot, { id: "dep-1", name: "Dépôt d'essai", commune: "Commune", quartier: null, address: "Rue", complement: null });
  assert.equal(d.deliveryProvinceName, "Province d'essai");
  assert.equal(d.company.verified, true);
  assert.deepEqual(d.lines, [{ id: "it-1", productName: "Maïs d'essai", category: "Céréales", imageUrl: null, quantity: 3, unit: "tonne", unitPrice: 50, subtotal: 150 }]);
  assert.deepEqual(f.calls[0].ops.slice(2), [["eq", "id", "ord-1"], ["eq", "reseller_id", USER], ["maybeSingle"]]);
  const confirmed = (await svc.getMine("ord-1")).data;
  assert.equal(confirmed.canCancel, false);
  assert.equal(confirmed.reservedQuantity, null);
  assert.equal(confirmed.deliveredQuantity, 0);
  assert.equal((await svc.getMine("ord-1")).error.code, "NOT_FOUND");
  assert.equal((await svc.getMine("pas-un-uuid")).error.code, "NOT_FOUND");
});

test("passe de retrait : jeton lu pour la commande et son acheteur seulement ; commande annulée ou sans jeton : indisponible", async () => {
  const pass = { order_number: "CMD-ESSAI-1", qr_code_token: "jeton-essai", status: "ready", company_name_snapshot: null, campaign_title_snapshot: null, company: { name: "Société d'essai" }, campaign: { title: "Campagne d'essai", unit: "tonne" }, order_items: [{ quantity: "3", unit: "tonne", product_name_snapshot: null, product: { name: "Maïs d'essai" } }] };
  const f = fakeDb({ auth: { getSession: session }, responses: { orders: [
    { data: pass, error: null }, { data: { ...pass, status: "cancelled" }, error: null }, { data: { ...pass, qr_code_token: null }, error: null },
  ] } });
  const svc = ordMod.createSupabaseOrderService(f.client);
  assert.deepEqual((await svc.getPickupPass("ord-1")).data, { orderNumber: "CMD-ESSAI-1", qrToken: "jeton-essai", companyName: "Société d'essai", productName: "Maïs d'essai", quantity: 3, unit: "tonne" });
  assert.deepEqual(f.calls[0].ops.slice(2), [["eq", "id", "ord-1"], ["eq", "reseller_id", USER], ["maybeSingle"]]);
  assert.equal((await svc.getPickupPass("ord-1")).error.message, ordMod.PICKUP_PASS_UNAVAILABLE_MESSAGE);
  assert.equal((await svc.getPickupPass("ord-1")).error.message, ordMod.PICKUP_PASS_UNAVAILABLE_MESSAGE);
});

test("commande : contrôles du Web avant la fonction SQL, province du profil, refus traduits comme le Web", async () => {
  const input = { campaignId: "camp-1", quantity: 3, destinationId: "dest-1", depotId: null, deliveryCity: "  ", deliveryAddress: " Rue saisie ", notes: "" };
  const f = fakeDb({ auth: { getSession: session }, responses: {
    profiles: [{ data: { role: "company" }, error: null }, { data: { role: "reseller" }, error: null }, { data: { role: "reseller" }, error: null }, { data: { role: "reseller" }, error: null }, { data: { role: "reseller" }, error: null }],
    resellers: [{ data: { id: USER, province_id: null }, error: null }, { data: { id: USER, province_id: "prov-1", city: "Ville du profil", delivery_address: null }, error: null }, { data: { id: USER, province_id: "prov-1", city: null, delivery_address: null }, error: null }, { data: { id: USER, province_id: "prov-1", city: null, delivery_address: null }, error: null }],
    "rpc:create_order_with_reservation": [
      { data: [{ order_id: "ord-9", order_number: "CMD-ESSAI-9", total_amount: 150 }], error: null },
      { data: null, error: sqlRefusal("Stock disponible insuffisant : 1 restant") },
      { data: null, error: sqlRefusal("relation interne xyz") },
    ],
  } });
  const svc = ordMod.createSupabaseOrderService(f.client);
  assert.equal((await svc.create({ ...input, quantity: 0 })).error.message, ordMod.QUANTITY_INVALID_MESSAGE);
  assert.equal((await svc.create({ ...input, quantity: 1e10 })).error.message, ordMod.QUANTITY_TOO_LARGE_MESSAGE);
  assert.equal(f.calls.length, 0, "quantité refusée : aucune requête");
  assert.equal((await svc.create(input)).error.message, ordMod.RESELLER_ONLY_MESSAGE);
  assert.equal((await svc.create(input)).error.message, ordMod.NO_PROVINCE_MESSAGE);
  const created = await svc.create(input);
  assert.deepEqual(created.data, { orderId: "ord-9", orderNumber: "CMD-ESSAI-9" });
  const rpc = f.calls.find((c) => c.key === "rpc:create_order_with_reservation").ops[0];
  assert.deepEqual(rpc[2], { p_reseller_id: USER, p_campaign_id: "camp-1", p_quantity: 3, p_delivery_province_id: "prov-1", p_delivery_city: "Ville du profil", p_delivery_address: "Rue saisie", p_notes: null, p_destination_id: "dest-1", p_depot_id: null });
  assert.equal((await svc.create(input)).error.message, "Stock disponible insuffisant pour cette quantité sur cette offre.");
  assert.equal((await svc.create(input)).error.message, ordMod.CREATE_ORDER_FAILED_MESSAGE, "message technique jamais montré");
});

test("traductions des refus de commande : identiques au Web (messages sans accents de la fonction SQL)", () => {
  const t = ordMod.createOrderErrorMessage;
  assert.equal(t("Cette campagne ne dessert pas la province du revendeur"), "Cette campagne n'est pas disponible dans votre région.");
  assert.equal(t("La periode de commande pour la destination est terminee"), "La période de commande pour votre destination est terminée.");
  assert.equal(t("Stock disponible insuffisant sur la production"), "La quantité restante de la production est insuffisante pour cette commande.");
  assert.equal(t("Quantite inferieure au minimum autorise"), "La quantité demandée est inférieure au seuil minimum d'achat imposé par le producteur.");
  assert.equal(t("Profil revendeur incomplet"), "Votre profil revendeur est incomplet : renseignez votre province de rattachement.");
  assert.equal(t("Accès refusé"), "Seuls les revendeurs enregistrés peuvent commander pour leur propre compte.");
  assert.equal(t(null), ordMod.CREATE_ORDER_FAILED_MESSAGE);
});

test("annulation : fonction SQL du Web, motif par défaut, refus métier montré, message technique masqué", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: { "rpc:cancel_order_and_release_reservation": [
    { data: null, error: null },
    { data: null, error: sqlRefusal("Un revendeur ne peut annuler qu'une commande en attente.") },
    { data: null, error: sqlRefusal("violates constraint fk_x") },
  ] } });
  const svc = ordMod.createSupabaseOrderService(f.client);
  assert.equal((await svc.cancel("ord-1", "  ")).ok, true);
  assert.deepEqual(f.calls[0].ops[0][2], { p_order_id: "ord-1", p_reason: "Annulation demandée par le revendeur" });
  assert.equal((await svc.cancel("ord-1", "Motif")).error.message, "Un revendeur ne peut annuler qu'une commande en attente.");
  assert.equal((await svc.cancel("ord-1", "Motif")).error.message, ordMod.CANCEL_ORDER_FAILED_MESSAGE);
});

test("commande depuis une proposition : quantité et devise de la proposition, prix attendu transmis, prix modifié signalé", async () => {
  const input = { proposalId: "resp-1", deliveryProvinceId: "prov-1", deliveryCity: "Ville", deliveryAddress: "", notes: " ", expectedUnitPrice: 40 };
  const f = fakeDb({ auth: { getSession: session }, responses: {
    profiles: [{ data: { role: "reseller" }, error: null }, { data: { role: "reseller" }, error: null }],
    demand_responses: [{ data: { proposed_quantity: "7", currency: "CDF" }, error: null }, { data: { proposed_quantity: "7", currency: "USD" }, error: null }],
    "rpc:create_order_from_demand_response": [
      { data: [{ order_id: "ord-7", order_number: "CMD-ESSAI-7", total_amount: "280" }], error: null },
      { data: null, error: sqlRefusal("Le prix de cette proposition a été modifié depuis son affichage.") },
    ],
  } });
  const svc = ordMod.createSupabaseOrderService(f.client);
  assert.equal((await svc.createFromProposal({ ...input, deliveryProvinceId: "" })).error.message, "Veuillez spécifier la province de livraison.");
  const r = await svc.createFromProposal(input);
  assert.deepEqual(r.data, { orderId: "ord-7", orderNumber: "CMD-ESSAI-7", totalAmount: 280, currency: "CDF" });
  const rpc = f.calls.find((c) => c.key === "rpc:create_order_from_demand_response").ops[0];
  assert.deepEqual(rpc[2], { p_reseller_id: USER, p_demand_response_id: "resp-1", p_quantity: 7, p_delivery_province_id: "prov-1", p_delivery_city: "Ville", p_delivery_address: null, p_notes: null, p_expected_unit_price: 40 });
  assert.equal((await svc.createFromProposal(input)).error.message, "Le prix de cette proposition a été modifié par la société. Vérifiez la nouvelle proposition avant de commander.");
});

test("composition : fiches des sociétés et commandes du Revendeur branchées sur Supabase quand l'application est configurée", () => {
  assert.ok(supa.MOBILE_ENABLED_CONTRACTS.includes("companies"));
  assert.ok(supa.MOBILE_ENABLED_CONTRACTS.includes("orders"));
  assert.ok(supa.MOBILE_ENABLED_CONTRACTS.includes("onboarding"), "onboarding : MP-2 appliquée (ADR-098), écriture au verrou");
  const f = fakeDb();
  const cfg = { url: "https://exemple.invalid", anonKey: "cle-essai", webUrl: "https://web.exemple.invalid" };
  const selected = supa.createSupabaseServices(f.client, { config: cfg, contracts: ["companies", "orders"] });
  assert.deepEqual(Object.keys(selected).sort(), ["companies", "orders"]);
  assert.equal(typeof selected.orders.getPickupPass, "function");
});
