// Services Supabase du flux, des campagnes (Revendeur) et du profil (Revendeur et Société), mission B
// du 2026-12-03. Double de test du client : requêtes du Web, valeurs calculées par les copies des
// modules du Web, pannes jamais présentées comme du vide, écritures limitées aux colonnes autorisées
// en production (relevé du 2026-12-03). Valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const feedMod = await import("../src/services/supabase/feed.ts");
const campMod = await import("../src/services/supabase/campaigns.ts");
const profMod = await import("../src/services/supabase/profile.ts");

const USER = "00000000-0000-4000-8000-0000000000e1";
const P1 = "00000000-0000-4000-8000-0000000000a1";
const P2 = "00000000-0000-4000-8000-0000000000a2";
const C1 = "00000000-0000-4000-8000-0000000000c1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().split("T")[0];
const reseller = { id: USER, country_id: C1, province_id: P1, city: "Ville d'essai", delivery_address: "Adresse d'essai", provinces: { id: P1, name: "Province d'essai", code: "PE" }, countries: { id: C1, name: "Pays d'essai", code: "PE" } };
const company = { id: "co-1", name: "Société d'essai", slug: "societe-essai", logo_url: null, city: "Ville S", country_id: C1, province_id: P1, verification_status: "verified", provinces: { name: "Province d'essai" }, countries: [{ name: "Pays d'essai" }] };
const openCampaign = (over = {}) => ({
  id: "camp-1", title: "Campagne d'essai", marketable_quantity: "40", unit_price: "12.5", currency: "USD", min_order_quantity: "2",
  start_date: day(-3), end_date: day(10), status: "active",
  campaign_destinations: [{ id: "dest-1", province_id: P1, city_name: "Ville D", order_deadline_date: day(4) }],
  campaign_delivery_zones: [],
  ...over,
});
const productionRow = (over = {}) => ({
  id: "prod-1", company_id: "co-1", product_id: "pr-1", title: "Production d'essai", description: null, main_image_url: null,
  location_name: "Lieu d'essai", expected_quantity: "100", unit: "tonne", planting_start_month: 3, planting_end_month: 4,
  harvest_start_month: 8, harvest_end_month: 9, period_start: "2026-01-01", period_end: null, status: "growing", created_at: "2026-11-01T00:00:00Z",
  product: { id: "pr-1", name: "Produit d'essai", category: "Catégorie d'essai", default_unit: "tonne", image_url: null },
  company, campaigns: [openCampaign()],
  ...over,
});

test("flux : requête du Web (filtres, recherche nettoyée, page, comptage) et campagne commandable", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      resellers: [{ data: reseller, error: null }],
      products: [{ data: [{ id: "pr-1" }], error: null }],
      companies: [{ data: [], error: null }],
      productions: [{ data: [productionRow(), productionRow({ id: "prod-2", campaigns: [] }), productionRow({ id: "prod-3", company: null })], count: 13, error: null }],
      "rpc:get_campaigns_available_quantity": [{ data: [{ campaign_id: "camp-1", available_quantity: "5" }], error: null }],
    },
  });
  const r = await feedMod.createSupabaseFeedService(f.client).listProductions({ search: " maïs,(", category: "Céréales", cycle: "growing", provinceId: P2, page: 2 });
  assert.equal(r.ok, true, JSON.stringify(r));
  const ops = f.calls.find((c) => c.key === "productions").ops;
  assert.deepEqual(ops.slice(1), [
    ["select", feedMod.FEED_LIST_COLUMNS, { count: "exact" }],
    ["eq", "is_public", true],
    ["in", "status", ["planned", "growing", "harvested"]],
    ["order", "created_at", { ascending: false }],
    ["order", "id", { ascending: false }],
    ["eq", "status", "growing"],
    ["eq", "product.category", "Céréales"],
    ["eq", "company.province_id", P2],
    ["or", "title.ilike.%maïs%,location_name.ilike.%maïs%,product_id.in.(pr-1)"],
    ["range", 12, 23],
  ]);
  assert.deepEqual(f.calls.find((c) => c.key === "products").ops.slice(1), [["select", "id"], ["ilike", "name", "%maïs%"], ["limit", 200]]);
  assert.deepEqual([r.data.totalCount, r.data.page, r.data.pageSize, r.data.items.length], [13, 2, 12, 2]);
  const [first, second] = r.data.items;
  assert.equal(first.company.verified, true);
  assert.equal(first.company.countryName, "Pays d'essai");
  assert.deepEqual(first.campaign.availability, { known: true, quantity: 5 });
  assert.deepEqual(first.campaign.access, { isEligible: true, canOrder: true, reason: "ORDER_ALLOWED", message: null });
  assert.deepEqual([first.campaign.unitPrice, first.campaign.minOrderQuantity, first.campaign.unit, first.campaign.destinationCityName], [12.5, 2, "tonne", "Ville D"]);
  assert.equal(second.campaign, null);
  assert.deepEqual(f.calls.find((c) => c.key === "rpc:get_campaigns_available_quantity").ops[0], ["rpc", "get_campaigns_available_quantity", { p_campaign_ids: ["camp-1"] }]);
});

test("flux : disponibilité illisible → commande désactivée avec le message du Web ; panne → erreur, jamais un flux vide", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      resellers: [{ data: reseller, error: null }, { data: reseller, error: null }],
      productions: [{ data: [productionRow()], count: 1, error: null }, { data: null, error: { message: "fetch", code: "" , name: "TypeError" } }],
      "rpc:get_campaigns_available_quantity": [{ data: null, error: { message: "x", code: "XX000" } }],
    },
  });
  const svc = feedMod.createSupabaseFeedService(f.client);
  const q = { search: "", category: "all", cycle: "all", provinceId: "all", page: 1 };
  const r = await svc.listProductions(q);
  const offer = r.data.items[0].campaign;
  assert.deepEqual(offer.availability, { known: false });
  assert.equal(offer.access.canOrder, false);
  assert.equal(offer.access.reason, null);
  assert.match(offer.access.message, /^Disponibilité momentanément indisponible\. La commande est temporairement désactivée/);
  const down = await svc.listProductions(q);
  assert.equal(down.ok, false);
  assert.equal(down.error.message, feedMod.FEED_LOAD_FAILED_MESSAGE);
  // Sans filtre ni recherche : aucune requête products/companies, aucun filtre ajouté.
  assert.equal(f.calls.filter((c) => c.key === "products").length, 0);
  assert.equal(f.calls.find((c) => c.key === "productions").ops.filter((o) => o[0] === "eq").length, 1);
});

test("fiche production : campagne ouverte, absente ou illisible (jamais confondues) ; identifiant mal formé = introuvable", async () => {
  const camp = { ...openCampaign(), unit: "tonne", description: null, delivery_zones: [], destinations: [{ id: "dest-1", province_id: P1, city_name: "Ville D", order_deadline_date: day(4), provinces: [{ name: "Province d'essai" }], depots: [{ id: "dep-1", name: "Dépôt d'essai", commune: "Commune", address: "Rue", quartier: null, complement: null }] }], company, product: productionRow().product, production: { main_image_url: null, unit: "tonne" } };
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      resellers: [{ data: reseller, error: null }, { data: reseller, error: null }, { data: reseller, error: null }, { data: reseller, error: null }],
      productions: [{ data: productionRow(), error: null }, { data: productionRow({ status: "planned" }), error: null }, { data: productionRow(), error: null }, { data: null, error: { message: "invalid input syntax for type uuid", code: "22P02" } }],
      campaigns: [{ data: camp, error: null }, { data: null, error: null }, { data: null, error: { message: "x", code: "XX000" } }, { data: null, error: null }],
      "rpc:get_campaigns_available_quantity": [{ data: [{ campaign_id: "camp-1", available_quantity: 3 }], error: null }],
    },
  });
  const svc = feedMod.createSupabaseFeedService(f.client);
  const open = await svc.getProduction("prod-1");
  assert.equal(open.data.campaign.state, "open");
  assert.equal(open.data.campaign.offer.access.canOrder, true);
  assert.equal(open.data.demandAllowed, true);
  assert.deepEqual(open.data.season, { plantingStart: 3, plantingEnd: 4, harvestStart: 8, harvestEnd: 9 });
  const none = await svc.getProduction("prod-1");
  assert.equal(none.data.campaign.state, "none");
  assert.equal(none.data.demandAllowed, false, "planifiée : pas de demande (règle du Web)");
  assert.equal((await svc.getProduction("prod-1")).data.campaign.state, "unavailable");
  assert.equal((await svc.getProduction("pas-un-uuid")).error.code, "NOT_FOUND");
  const campOps = f.calls.find((c) => c.key === "campaigns").ops;
  assert.deepEqual(campOps.slice(2), [["eq", "production_id", "prod-1"], ["eq", "status", "active"], ["order", "created_at", { ascending: false }], ["limit", 1], ["maybeSingle"]]);
});

test("campagnes : statut effectif filtré, zones, destination attribuée, dépôts ; compteur jamais à 0 sur panne", async () => {
  const active = { ...openCampaign(), description: "Description", unit: "kg", company, product: productionRow().product, production: { main_image_url: "https://img.invalid/p.jpg", unit: "tonne" },
    delivery_zones: [{ country_id: C1, province_id: P2, provinces: { name: "Autre province" } }, { country_id: C1, province_id: P2, provinces: [{ name: "Autre province" }] }],
    destinations: [{ id: "dest-1", province_id: P1, city_name: "Ville D", expected_arrival_date: day(6), previous_arrival_date: null, order_deadline_date: day(4), provinces: { name: "Province d'essai" }, depots: [{ id: "dep-1", name: "Dépôt d'essai", commune: "Commune", quartier: "Q", address: "Rue", complement: null }, { id: null }] }] };
  const expired = { ...active, id: "camp-2", end_date: day(-1) };
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      resellers: [{ data: reseller, error: null }, { data: reseller, error: null }],
      campaigns: [{ data: [active, expired], error: null }, { data: null, error: null }, { data: null, error: { message: "x", code: "XX000" } }, { data: [{ id: "a", status: "active", end_date: day(3), campaign_destinations: [] }, { id: "b", status: "active", end_date: day(-2), campaign_destinations: [] }], error: null }],
      "rpc:get_campaigns_available_quantity": [{ data: [], error: null }],
    },
  });
  const svc = campMod.createSupabaseCampaignService(f.client);
  const list = await svc.listForReseller();
  assert.equal(list.ok, true, JSON.stringify(list));
  assert.equal(list.data.resellerProvinceName, "Province d'essai");
  assert.deepEqual(list.data.campaigns.map((c) => c.id), ["camp-1"], "campagne expirée écartée");
  const c = list.data.campaigns[0];
  assert.deepEqual([c.unit, c.imageUrl, c.status, c.assignedDestinationId], ["kg", "https://img.invalid/p.jpg", "active", "dest-1"]);
  assert.deepEqual(c.servedProvinces, ["Autre province"]);
  assert.deepEqual(c.destinations[0].depots.map((d) => d.id), ["dep-1"]);
  assert.deepEqual(c.availability, { known: true, quantity: 0 }, "absente du résultat = 0");
  assert.deepEqual([c.access.canOrder, c.access.reason], [false, "OUT_OF_STOCK"]);
  assert.equal((await svc.getForReseller("camp-9")).error.code, "NOT_FOUND");
  const failed = await svc.countOpen();
  assert.equal(failed.ok, false, "une panne n'est jamais un zéro");
  assert.equal((await svc.countOpen()).data, 1);
});

test("profil revendeur : lectures du Web, compteurs illisibles = null ; modifications contrôlées comme sur le Web", async () => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      profiles: [
        { data: { full_name: "Nom d'essai", phone: null, role: "reseller", avatar_url: null, created_at: "2026-11-01T00:00:00Z" }, error: null },
        { data: { role: "company" }, error: null },
        { data: { role: "reseller" }, error: null },
        { data: { role: "reseller" }, error: null },
        { data: null, error: null },
      ],
      resellers: [{ data: { ...reseller, business_name: "Commerce d'essai", reseller_type: "retailer", created_at: null }, error: null }, { data: null, error: null }],
      orders: [{ data: null, count: 4, error: null }],
      demands: [{ data: null, count: null, error: { message: "x", code: "XX000" } }],
    },
  });
  const svc = profMod.createSupabaseProfileService(f.client, { now: () => new Date("2026-12-03T12:00:00.000Z") });
  const p = await svc.getResellerProfile();
  assert.equal(p.ok, true, JSON.stringify(p));
  assert.deepEqual([p.data.email, p.data.resellerType, p.data.provinceName, p.data.countryCode, p.data.ordersCount, p.data.demandsCount], ["compte@essai.invalid", "retailer", "Province d'essai", "PE", 4, null]);
  const input = { fullName: "Nom d'essai", businessName: "  ", resellerType: "retailer", phone: " 0800 " };
  assert.equal((await svc.updateResellerGeneral(input)).error.message, profMod.RESELLER_ONLY_MESSAGE);
  assert.equal((await svc.updateResellerGeneral({ ...input, fullName: " X " })).error.message, profMod.FULL_NAME_REQUIRED_MESSAGE);
  assert.equal((await svc.updateResellerGeneral(input)).ok, true);
  const updates = f.calls.filter((c) => c.ops.some((o) => o[0] === "update"));
  assert.deepEqual(updates.map((c) => [c.key, c.ops.find((o) => o[0] === "update")[1]]), [
    ["profiles", { full_name: "Nom d'essai", phone: "0800", updated_at: "2026-12-03T12:00:00.000Z" }],
    ["resellers", { business_name: null, reseller_type: "retailer", updated_at: "2026-12-03T12:00:00.000Z" }],
  ]);
});

test("profil Société : société du compte (rattachement puis créateur), droits SEC-15, colonnes autorisées seulement, e-mail public jamais copié", async () => {
  const companyRow = { id: "co-1", name: "Société d'essai", slug: "s", description: null, address: null, city: null, phone: null, email: null, verification_status: "pending", logo_url: null, created_at: null, provinces: null, countries: null };
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      profiles: [{ data: { full_name: "Gérant d'essai", phone: "0900", role: "company" }, error: null }],
      company_members: [
        { data: null, error: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: "Results contain 2 rows" } },
        { data: { company_id: "co-1" }, error: null },
        { data: { company_id: "co-1", role: "member" }, error: null },
        { data: { company_id: "co-1" }, error: null },
        { data: { company_id: "co-1", role: "owner" }, error: null },
      ],
      companies: [
        { data: { id: "co-1" }, error: null },
        { data: companyRow, error: null },
        { data: null, error: null },
        { data: [{ id: "co-1" }], error: null },
      ],
      productions: [{ data: null, count: 2, error: null }],
      campaigns: [{ data: null, count: 1, error: null }],
      orders: [{ data: null, count: null, error: { message: "x", code: "XX000" } }],
    },
  });
  const svc = profMod.createSupabaseProfileService(f.client, { now: () => new Date("2026-12-03T12:00:00.000Z") });
  const profile = await svc.getCompanyProfile();
  assert.equal(profile.ok, true, JSON.stringify(profile));
  assert.deepEqual([profile.data.companyId, profile.data.email, profile.data.accountEmail, profile.data.productionsCount, profile.data.ordersCount], ["co-1", null, "compte@essai.invalid", 2, null]);
  const input = { name: "Société d'essai", description: "", phone: "", email: "", city: "Ville", address: "" };
  assert.equal((await svc.updateCompanyProfile(input)).error.message, profMod.COMPANY_FORBIDDEN_MESSAGE, "simple membre, non créateur");
  assert.equal((await svc.updateCompanyProfile(input)).ok, true);
  const update = f.calls.filter((c) => c.key === "companies").at(-1).ops;
  const payload = update.find((o) => o[0] === "update")[1];
  const granted = ["name", "description", "phone", "email", "city", "address", "logo_url", "updated_at"];
  assert.ok(Object.keys(payload).every((k) => granted.includes(k)), Object.keys(payload).join(","));
  assert.equal(payload.email, null, "adresse publique vide : jamais l'adresse de connexion");
  assert.deepEqual(update.slice(-2), [["eq", "id", "co-1"], ["select", "id"]]);
});
