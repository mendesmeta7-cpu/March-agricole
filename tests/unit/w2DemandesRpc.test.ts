// W2, partie demandes (MP-3, S-04) : les quatre actions des demandes du revendeur appellent les
// fonctions de MP-3a. MP-3a (ADR-099) et MP-3b (ADR-100) sont appliquées en production depuis le
// 2026-12-14 ; le chemin direct d'avant (W1), suivi seulement quand la fonction manquait, est retiré au
// lot E (même jour, local, non déployé). Règles pures testées directement ; câblage des actions vérifié
// sur leur source, contre la signature SQL de MP-3a (sans banc ni base). Le comportement en base est
// prouvé par supabase/tests/mp3_demandes_rpc_test.sql et mp3b_ecriture_directe_test.sql (banc local).
// isMissingRpcFunction reste testé : la création de campagne (W2 campagnes) et le mobile s'en servent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { demandRpcMessage, isMissingRpcFunction } from "../../src/lib/utils/demandRpc.ts";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8").replace(/\r\n/g, "\n");

/** Migration MP-3a : dans supabase/pending tant qu'elle n'est pas appliquée, puis dans supabase/migrations. */
function migrationMp3a(): string {
  for (const dossier of ["supabase/pending", "supabase/migrations"]) {
    if (!existsSync(new URL(`${dossier}/`, RACINE))) continue;
    const nom = readdirSync(new URL(`${dossier}/`, RACINE)).find((n) => /_mp3a_demandes_par_rpc\.sql$/.test(n));
    if (nom) return lire(`${dossier}/${nom}`);
  }
  throw new Error("Migration MP-3a introuvable");
}

/** Paramètres d'une fonction SQL de MP-3a, dans l'ordre. */
function parametresSql(sql: string, fonction: string): string[] {
  const m = new RegExp(`CREATE OR REPLACE FUNCTION public\\.${fonction}\\(([^)]*)\\)`).exec(sql);
  assert.ok(m, `${fonction} absente de MP-3a`);
  return [...m[1].matchAll(/\b(p_\w+)\s+\w+/g)].map((x) => x[1]);
}

/** Corps d'une action exportée, de sa déclaration à l'export suivant. */
function corps(source: string, nom: string): string {
  const debut = source.indexOf(`export async function ${nom}`);
  assert.ok(debut >= 0, `${nom} introuvable`);
  const suivante = source.indexOf("\nexport ", debut + 1);
  return source.slice(debut, suivante === -1 ? undefined : suivante);
}

/** Clés de l'objet passé à supabase.rpc("fonction", { … }) dans un corps d'action. */
function clesRpc(action: string, fonction: string): string[] {
  const debut = action.indexOf(`rpc("${fonction}", {`);
  assert.ok(debut >= 0, `appel de ${fonction} introuvable`);
  const fin = action.indexOf("})", debut);
  return [...action.slice(debut, fin).matchAll(/\b(p_\w+):/g)].map((x) => x[1]);
}

const ACTIONS = [
  { action: "createGeneralDemandAction", fonction: "create_general_demand", ecriture: ".insert(" },
  { action: "createProductionDemandAction", fonction: "create_production_demand", ecriture: ".insert(" },
  { action: "updateDemandAction", fonction: "update_demand", ecriture: ".update(" },
  { action: "cancelDemandAction", fonction: "cancel_demand", ecriture: ".update(" },
];

test("W2 : fonction absente (PGRST202, 42883) seulement ; droit refusé ou règle métier n'en sont pas", () => {
  assert.equal(isMissingRpcFunction({ code: "PGRST202", message: "Could not find the function" }), true);
  assert.equal(isMissingRpcFunction({ code: "42883", message: "function does not exist" }), true);
  for (const e of [null, undefined, {}, { code: "P0001" }, { code: "42501" }, { code: "22P02" }, { code: "PGRST301" }, { code: null }]) {
    assert.equal(isMissingRpcFunction(e), false, JSON.stringify(e));
  }
});

test("W2 : refus métier (P0001) montré tel quel ; tout autre message remplacé par le repli", () => {
  const repli = "Échec.";
  assert.equal(demandRpcMessage({ code: "P0001", message: "Production introuvable." }, repli), "Production introuvable.");
  for (const e of [
    null,
    undefined,
    { code: "P0001", message: "" },
    { code: "P0001", message: "   " },
    { code: "P0001", message: null },
    { code: "23514", message: 'new row violates check constraint "demands_quantity_check"' },
    { code: "42501", message: "permission denied for function create_general_demand" },
    { code: "22P02", message: 'invalid input syntax for type uuid: "x"' },
    { message: "TypeError: fetch failed" },
  ]) {
    assert.equal(demandRpcMessage(e, repli), repli, JSON.stringify(e));
  }
});

test("W2 : chaque action passe exactement les paramètres de la fonction SQL de MP-3a", () => {
  const sql = migrationMp3a();
  const source = lire("src/lib/actions/demands.ts");
  for (const { action, fonction } of ACTIONS) {
    assert.deepEqual(clesRpc(corps(source, action), fonction), parametresSql(sql, fonction), `${action} → ${fonction}`);
  }
});

test("W2 (lot E) : la fonction seulement ; plus d'écriture directe ni de notification séparée", () => {
  const source = lire("src/lib/actions/demands.ts");
  assert.ok(!source.includes("isMissingRpcFunction"), "plus de garde « fonction absente » dans les demandes");
  assert.ok(!source.includes("Chemin W1"), "plus de chemin W1");
  assert.ok(!source.includes("notify_company_on_demand_received"), "notification faite par la fonction seule");
  assert.ok(!/\.from\("demands"\)\s*\.(insert|update|upsert|delete)\(/.test(source), "aucune écriture directe dans demands");
  for (const { action, fonction, ecriture } of ACTIONS) {
    const c = corps(source, action);
    const appel = c.indexOf(`rpc("${fonction}"`);
    assert.ok(appel > 0, `${action} : appel de ${fonction}`);
    assert.ok(!c.includes(ecriture), `${action} : aucune écriture ${ecriture}`);
    const refus = c.indexOf("if (viaRpc.error", appel);
    assert.ok(refus > appel, `${action} : erreur de la fonction contrôlée après l'appel`);
    assert.match(c.slice(refus), /demandRpcMessage\(\s*viaRpc\.error/, `${action} : message de la fonction ou repli`);
    assert.ok(c.indexOf("success: true") > refus, `${action} : succès seulement après le contrôle`);
  }
});

test("W2 (lot E) : messages de MP-3a absents du Web = ceux que seule la fonction peut constater", () => {
  const sql = migrationMp3a();
  const web = lire("src/lib/actions/demands.ts") + lire("src/lib/utils/territorySelection.ts");
  const messages = [...sql.matchAll(/RAISE EXCEPTION '((?:[^']|'')*)'/g)].map((m) => m[1].replace(/''/g, "'"));
  assert.ok(messages.length >= 25, "messages lus");
  const absents = [...new Set(messages.filter((m) => !web.includes(m)))];
  // Les deux derniers sont les messages nouveaux de MP-3a, validés avec le lot C (ADR-099) ; les trois
  // premiers étaient les contrôles du chemin W1, retiré au lot E : la fonction les fait et
  // demandRpcMessage les montre tels quels (P0001).
  assert.deepEqual(absents.sort(), [
    "Cette production n'accepte pas de demandes actuellement.",
    "Le produit sélectionné n'est pas actif dans le catalogue.",
    "Production introuvable.",
    "Seules les demandes actives peuvent être annulées.",
    "Seules les demandes générales peuvent être modifiées.",
  ]);
});
