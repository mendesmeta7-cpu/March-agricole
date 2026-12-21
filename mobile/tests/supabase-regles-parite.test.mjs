// Parité des modules purs copiés du Web dans mobile/src/services/supabase/rules (feuille de route § 10 :
// « modules purs copiés du Web avec tests de parité »). Deux preuves : le code des fonctions est le même
// (seule différence admise : l'assertion de typage `!` après `[0]`), et les résultats sont identiques sur
// une grille de cas, en appelant le module du Web lui-même quand il est importable sans serveur.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8").replace(/\r\n/g, "\n");
const normalize = (code) => code.replace(/\]!/g, "]").replace(/[ \t]+$/gm, "").trim();

/** Code d'une fonction exportée : de `export function nom(` à l'accolade fermante en début de ligne. */
function functionSource(source, name) {
  // `nom(` ou `nom<T>(` (fonctions génériques de currencyTotals).
  const match = new RegExp(`export function ${name}[(<]`).exec(source);
  const start = match ? match.index : -1;
  assert.ok(start >= 0, `${name} introuvable`);
  const end = source.indexOf("\n}\n", start);
  return normalize(source.slice(start, end + 2));
}

const pairs = [
  ["../../src/lib/utils/campaignStatus.ts", "../src/services/supabase/rules/campaignStatus.ts", ["getEffectiveCampaignStatus", "isCampaignActive"]],
  ["../../src/lib/services/campaignEligibility.ts", "../src/services/supabase/rules/campaignEligibility.ts", ["isResellerEligibleForCampaign"]],
  ["../../src/lib/actions/campaignAvailability.ts", "../src/services/supabase/rules/campaignAvailability.ts", ["toCampaignAvailabilityLookup", "resolveCampaignAvailability", "chunkIds", "toProductionAvailability"]],
  ["../../src/lib/queries/campaigns.ts", "../src/services/supabase/rules/campaignAvailability.ts", ["applyAvailabilityToEligibility"]],
  ["../../src/lib/queries/feed.ts", "../src/services/supabase/rules/feedSearch.ts", ["sanitizeFeedSearchTerm"]],
  ["../../src/lib/utils/currencyTotals.ts", "../src/services/supabase/rules/currencyTotals.ts", ["sumByCurrency", "sumByUnit"]],
  ["../../src/lib/utils/demandRpc.ts", "../src/services/supabase/rules/demandRpc.ts", ["isMissingRpcFunction"]],
  // Phase Mobile (2026-12-19) : plan des destinations d'une campagne modifiée (C-6).
  ["../../src/lib/utils/destinationSync.ts", "../src/services/supabase/rules/destinationSync.ts", ["isDeadlineOpen", "sortOpenDestinationsFirst", "planDestinationSync"]],
  // Phase Mobile (2026-12-19) : verrous des productions engagées (A4, D1, D3, C-4).
  ["../../src/lib/utils/productionRules.ts", "../src/services/supabase/companyCatalog.ts", ["getProductionChangeBlocker"]],
  // Phase Mobile (2026-12-19) : date de livraison estimée (MP-1, D-12 Z1).
  ["../../src/lib/demands/estimatedDeliveryDate.ts", "../src/domain/estimatedDeliveryDate.ts", ["parseEstimatedDeliveryDate", "checkEstimatedDeliveryDate", "formatEstimatedDeliveryDate"]],
];

test("parité du code : chaque fonction copiée est identique à celle du Web", () => {
  for (const [web, mobile, names] of pairs) {
    const w = read(web), m = read(mobile);
    for (const name of names) assert.equal(functionSource(m, name), functionSource(w, name), `${name} diffère du Web (${web})`);
  }
  // Types et constantes de l'éligibilité et de la disponibilité : mêmes textes.
  const body = (s) => normalize(s.slice(s.indexOf("export type CampaignEligibilityReason")));
  assert.equal(body(read(pairs[1][1])), body(read(pairs[1][0])));
  for (const constant of ["AVAILABILITY_RPC_MAX_IDS = 200", 'AVAILABILITY_UNAVAILABLE_MESSAGE = "Disponibilité momentanément indisponible"']) {
    assert.ok(read(pairs[2][0]).includes(constant) && read(pairs[2][1]).includes(constant), constant);
  }
});

const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().split("T")[0];
// Modules du Web chargés par adresse : tsc (allowJs) ne les suit pas (il les vérifierait avec les règles du mobile).
const web = (rel) => import(new URL(rel, import.meta.url).href);
const webStatus = await web("../../src/lib/utils/campaignStatus.ts");
const mobStatus = await import("../src/services/supabase/rules/campaignStatus.ts");
const webElig = await web("../../src/lib/services/campaignEligibility.ts");
const mobElig = await import("../src/services/supabase/rules/campaignEligibility.ts");
const webAvail = await web("../../src/lib/actions/campaignAvailability.ts");
const mobAvail = await import("../src/services/supabase/rules/campaignAvailability.ts");

const P1 = "00000000-0000-4000-8000-0000000000a1";
const P2 = "00000000-0000-4000-8000-0000000000a2";
const C1 = "00000000-0000-4000-8000-0000000000c1";
const C2 = "00000000-0000-4000-8000-0000000000c2";

const campaigns = [];
for (const status of ["active", "draft", "paused", "completed", "cancelled", ""]) {
  for (const end of [null, day(-1), day(0), day(5)]) {
    for (const start of [null, day(-3), day(2)]) {
      for (const destinations of [
        null,
        [],
        [{ id: "d1", province_id: P1, city_name: "Ville d'essai", order_deadline_date: null }],
        [{ id: "d1", province_id: P1, city_name: "Ville d'essai", order_deadline_date: day(-2) }],
        [{ id: "d1", province_id: P1, city_name: "Ville d'essai", order_deadline_date: day(-2) }, { id: "d2", province_id: P2, order_deadline_date: day(3) }],
      ]) {
        campaigns.push({ status, start_date: start, end_date: end, destinations });
      }
    }
  }
}

test("parité du comportement : statut effectif sur 360 campagnes", () => {
  for (const c of campaigns) {
    assert.equal(mobStatus.getEffectiveCampaignStatus(c), webStatus.getEffectiveCampaignStatus(c), JSON.stringify(c));
    assert.equal(mobStatus.isCampaignActive(c), webStatus.isCampaignActive(c));
    const viaKey = { ...c, destinations: undefined, campaign_destinations: c.destinations };
    assert.equal(mobStatus.getEffectiveCampaignStatus(viaKey), webStatus.getEffectiveCampaignStatus(viaKey));
  }
});

test("parité du comportement : éligibilité sur territoires, zones, échéances et stocks", () => {
  const resellers = [
    null,
    { id: "r", province_id: null, country_id: C1 },
    { id: "r", province_id: P1, country_id: C1, provinces: { name: "Province d'essai" }, countries: [{ name: "Pays d'essai" }] },
    { id: "r", provinceId: P2, countryId: C2 },
    { id: "r", province_id: "00000000-0000-4000-8000-0000000000ff", country_id: C1 },
  ];
  const zoneSets = [[], [{ country_id: C1, province_id: P1 }], [{ country_id: C2, province_id: null }]];
  let compared = 0;
  for (const base of campaigns.filter((_, i) => i % 3 === 0)) {
    for (const zones of zoneSets) {
      for (const available of [undefined, null, 0, 12.5]) {
        const campaign = { ...base, marketable_quantity: 40, reserved_quantity: 10, available_quantity: available, delivery_zones: zones };
        for (const reseller of resellers) {
          assert.deepEqual(mobElig.isResellerEligibleForCampaign({ reseller, campaign }), webElig.isResellerEligibleForCampaign({ reseller, campaign }));
          compared++;
        }
      }
    }
  }
  assert.deepEqual(mobElig.isResellerEligibleForCampaign({ reseller: null, campaign: null }), webElig.isResellerEligibleForCampaign({ reseller: null, campaign: null }));
  assert.ok(compared > 1000);
});

test("parité du comportement : disponibilité (RPC en panne = inconnue, absente = 0) et découpage en lots", () => {
  const rows = [{ campaign_id: "a", available_quantity: "12.50" }, { campaign_id: "b", available_quantity: -3 }, { campaign_id: "c", available_quantity: null }];
  for (const failed of [false, true]) {
    const w = webAvail.toCampaignAvailabilityLookup(rows, failed), m = mobAvail.toCampaignAvailabilityLookup(rows, failed);
    for (const id of ["a", "b", "c", "absente"]) assert.deepEqual(mobAvail.resolveCampaignAvailability(m, id), webAvail.resolveCampaignAvailability(w, id));
  }
  const ids = Array.from({ length: 450 }, (_, i) => `id-${i % 430}`);
  assert.deepEqual(mobAvail.chunkIds(ids), webAvail.chunkIds(ids));
});

test("parité du comportement : plan des destinations d'une campagne modifiée (C-6, C3)", async () => {
  const webSync = await web("../../src/lib/utils/destinationSync.ts");
  const mobSync = await import("../src/services/supabase/rules/destinationSync.ts");
  // Interfaces : mêmes textes.
  const types = (src) => normalize(src.slice(src.indexOf("export interface ExistingDestination"), src.indexOf("export function isDeadlineOpen")));
  assert.equal(types(read("../src/services/supabase/rules/destinationSync.ts")), types(read("../../src/lib/utils/destinationSync.ts")));
  const today = day(0);
  const existing = [
    { id: "d1", city_name: "Kinshasa", order_deadline_date: day(5) },
    { id: "d2", city_name: "Matadi", order_deadline_date: day(-2) },
    { id: "d3", city_name: "Kikwit", order_deadline_date: null },
  ];
  const expired = [
    { id: "e1", city_name: "Kinshasa", order_deadline_date: day(-3) },
    { id: "e2", city_name: "Matadi", order_deadline_date: day(-1) },
  ];
  const cases = [
    [existing, [{ id: "d1", city_name: "Kinshasa", order_deadline_date: day(6) }, { id: "d3", city_name: "Kikwit" }]],
    [existing, [{ id: "d1", city_name: "Matadi", order_deadline_date: day(2) }, { city_name: "Kinshasa", order_deadline_date: day(9) }]],
    [existing, [{ city_name: "Matadi", order_deadline_date: day(4) }, { city_name: "Mbandaka", order_deadline_date: day(-1) }, { city_name: "Goma" }]],
    [existing, []],
    [expired, [{ id: "e1", city_name: "Kinshasa", order_deadline_date: day(-3) }, { city_name: "Goma", order_deadline_date: day(10) }]],
    [expired, [{ id: "e1", city_name: "Kinshasa", order_deadline_date: day(4) }]],
    [expired, [{ city_name: "Kinshasa", order_deadline_date: day(8) }]],
    [[], [{ city_name: "Goma", order_deadline_date: day(-1) }, { city_name: "Bukavu" }]],
  ];
  for (const [before, submitted] of cases) {
    assert.deepEqual(mobSync.planDestinationSync(before, submitted, today), webSync.planDestinationSync(before, submitted, today));
  }
  // Cas témoin : ajout seul sur une campagne fermée par ses destinations → refus C3.
  assert.equal(mobSync.planDestinationSync(expired, [{ city_name: "Goma", order_deadline_date: day(10) }], today).reopensWithoutPostponement, true);
});

test("parité du comportement : verrous des productions engagées et unité figée (A4, D1, D3, C-4)", async () => {
  const webRules = await web("../../src/lib/utils/productionRules.ts");
  const catalog = await import("../src/services/supabase/companyCatalog.ts");
  const domain = await import("../src/domain/companyProductions.ts");
  assert.deepEqual(catalog.PRODUCTION_LOCK_MESSAGES, webRules.PRODUCTION_LOCK_MESSAGES);
  assert.deepEqual(domain.PRODUCTION_LOCK_MESSAGES, webRules.PRODUCTION_LOCK_MESSAGES, "messages affichés par les écrans = Web");
  const before = { status: "harvested", product_id: "p1", company_product_id: "cp1", unit: "tonne", is_public: true };
  const afters = [
    {}, { status: "harvested" }, { status: "cancelled" }, { unit: "tonne" }, { unit: "sac" }, { product_id: "p2" },
    { company_product_id: "cp2" }, { is_public: true }, { is_public: false }, { status: "cancelled", is_public: false },
  ];
  for (const engaged of [false, true]) for (const unitCommitted of [false, true, undefined]) for (const after of afters) {
    assert.equal(catalog.getProductionChangeBlocker(engaged, before, after, unitCommitted), webRules.getProductionChangeBlocker(engaged, before, after, unitCommitted));
  }
  const sets = [
    {}, { campaigns: [{ status: "cancelled" }] }, { campaigns: [{ status: "draft" }] }, { orders: [{ status: "delivered" }, { status: "cancelled" }] },
    { orders: [{ status: "ready" }] }, { demandResponses: [{ status: "rejected" }] }, { demandResponses: [{ status: "proposed" }] }, { demandResponses: [{ status: "accepted" }] },
  ];
  for (const input of sets) assert.equal(catalog.hasUnitCommitments(input), webRules.hasUnitCommitments(input), JSON.stringify(input));
});

test("parité du comportement : date de livraison estimée (MP-1, D-12 Z1), messages compris", async () => {
  const w = await web("../../src/lib/demands/estimatedDeliveryDate.ts");
  const m = await import("../src/domain/estimatedDeliveryDate.ts");
  for (const k of ["ESTIMATED_DELIVERY_PAST_MESSAGE", "ESTIMATED_DELIVERY_NO_TIMEZONE_MESSAGE", "ESTIMATED_DELIVERY_INVALID_MESSAGE"]) assert.equal(m[k], w[k], k);
  for (const raw of [null, undefined, "", "  ", "2026-12-19", "2026-02-30", "19/12/2026", "2026-1-5", 20261219]) {
    assert.deepEqual(m.parseEstimatedDeliveryDate(raw), w.parseEstimatedDeliveryDate(raw), String(raw));
  }
  for (const [value, today] of [[null, null], ["2026-12-19", null], ["2026-12-18", "2026-12-19"], ["2026-12-19", "2026-12-19"], ["2027-01-02", "2026-12-19"]]) {
    assert.equal(m.checkEstimatedDeliveryDate(value, today), w.checkEstimatedDeliveryDate(value, today));
  }
  for (const value of [null, "", "2026-12-19", "2027-03-01", "pas une date"]) assert.equal(m.formatEstimatedDeliveryDate(value), w.formatEstimatedDeliveryDate(value));
});
