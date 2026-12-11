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
