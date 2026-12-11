// W2, partie campagnes (MP-4 ; 2026-12-07, non déployé) : createCampaignAction appelle
// public.create_campaign_with_destinations et ne suit le chemin direct d'avant (W1) que lorsque la fonction
// est absente. Câblage vérifié sur la source de l'action, contre la migration MP-4 (sans banc ni base).
// Le comportement en base est prouvé par supabase/tests/mp4_creation_campagne_test.sql (banc local).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8").replace(/\r\n/g, "\n");

/** Fichier de MP-4 : dans supabase/pending tant qu'elle n'est pas appliquée, puis dans supabase/migrations. */
function fichierMp4(suffixe: RegExp): string {
  for (const dossier of ["supabase/pending", "supabase/migrations"]) {
    if (!existsSync(new URL(`${dossier}/`, RACINE))) continue;
    const nom = readdirSync(new URL(`${dossier}/`, RACINE)).find((n) => suffixe.test(n));
    if (nom) return lire(`${dossier}/${nom}`);
  }
  throw new Error(`Fichier de MP-4 introuvable : ${suffixe}`);
}

const MP4 = fichierMp4(/_mp4_creation_campagne_par_rpc\.sql$/);
const RETOUR = fichierMp4(/_mp4_creation_campagne_par_rpc\.rollback\.sql$/);
const ACTIONS = lire("src/lib/actions/campaigns.ts");

/** Corps d'une action exportée, de sa déclaration à l'export suivant. */
function corps(source: string, nom: string): string {
  const debut = source.indexOf(`export async function ${nom}`);
  assert.ok(debut >= 0, `${nom} introuvable`);
  const suivante = source.indexOf("\nexport ", debut + 1);
  return source.slice(debut, suivante === -1 ? undefined : suivante);
}

const CREATION = corps(ACTIONS, "createCampaignAction");
const APPEL = CREATION.indexOf('rpc("create_campaign_with_destinations", {');
const CHEMIN_DIRECT = CREATION.indexOf("// Chemin W1 (MP-4 absente)");

/** Texte de l'appel RPC : de supabase.rpc( à la fin de son objet d'arguments. */
function appelRpc(): string {
  assert.ok(APPEL >= 0, "appel de create_campaign_with_destinations introuvable");
  return CREATION.slice(APPEL, CREATION.indexOf("\n  });", APPEL));
}

/** Clés lues par la fonction SQL sur un objet jsonb (p_fields ->> 'x', v_dest ->> 'x', d.value ->> 'x'). */
function clesLues(variable: string): Set<string> {
  const echappee = variable.replace(/\./g, "\\.");
  return new Set([...MP4.matchAll(new RegExp(`${echappee}\\s*->>?\\s*'(\\w+)'`, "g"))].map((m) => m[1]));
}

/** Clés d'un littéral d'objet { a, b: x, … } passé à un niveau donné (sans les objets imbriqués). */
function clesObjet(texte: string): string[] {
  const cles: string[] = [];
  let profondeur = 0;
  for (const ligne of texte.split("\n")) {
    const m = /^\s*(\w+)(?::|,|$)/.exec(ligne);
    if (m && profondeur === 0) cles.push(m[1]);
    profondeur += (ligne.match(/[{([]/g) ?? []).length - (ligne.match(/[})\]]/g) ?? []).length;
  }
  return cles;
}

test("MP-4 : signature de la fonction, droits et retour arrière", () => {
  const m = /CREATE OR REPLACE FUNCTION public\.create_campaign_with_destinations\(([\s\S]*?)\)\s*RETURNS uuid/.exec(MP4);
  assert.ok(m, "create_campaign_with_destinations absente de MP-4");
  assert.deepEqual([...m[1].matchAll(/\b(p_\w+)\s+\w+/g)].map((x) => x[1]), [
    "p_production_id",
    "p_fields",
    "p_province_ids",
    "p_destinations",
  ]);
  const entete = /RETURNS uuid\n([\s\S]*?)\nAS \$function\$/.exec(MP4);
  assert.ok(entete, "en-tête de la fonction introuvable");
  assert.deepEqual(entete[1].split("\n"), ["LANGUAGE plpgsql", "SECURITY INVOKER", "SET search_path = ''"]);
  assert.match(MP4, /REVOKE ALL ON FUNCTION public\.create_campaign_with_destinations\(uuid, jsonb, uuid\[\], jsonb\) FROM PUBLIC, anon;/);
  assert.match(MP4, /GRANT EXECUTE ON FUNCTION public\.create_campaign_with_destinations\(uuid, jsonb, uuid\[\], jsonb\) TO authenticated;/);
  assert.match(RETOUR, /DROP FUNCTION IF EXISTS public\.create_campaign_with_destinations\(uuid, jsonb, uuid\[\], jsonb\);/);
  // Aucune politique, aucun droit de table, aucun déclencheur n'est modifié : la migration ajoute une fonction.
  assert.doesNotMatch(MP4, /\b(CREATE|DROP|ALTER) POLICY\b/);
  assert.doesNotMatch(MP4, /\bGRANT\b[^;]*\bON TABLE\b/i);
  assert.doesNotMatch(MP4, /\bCREATE (OR REPLACE )?TRIGGER\b/);
});

test("W2 : createCampaignAction appelle MP-4 avec ses quatre paramètres, dans l'ordre", () => {
  const cles = [...appelRpc().matchAll(/^\s{4}(p_\w+):/gm)].map((x) => x[1]);
  assert.deepEqual(cles, ["p_production_id", "p_fields", "p_province_ids", "p_destinations"]);
});

test("W2 : les champs transmis sont exactement ceux que la fonction lit", () => {
  const appel = appelRpc();
  const champs = appel.slice(appel.indexOf("p_fields: {") + "p_fields: {".length, appel.indexOf("    },"));
  assert.deepEqual(new Set(clesObjet(champs)), clesLues("p_fields"));

  const destination = appel.slice(appel.indexOf("p_destinations:"));
  const ligneDest = destination.slice(destination.indexOf("({") + 2, destination.indexOf("}))"));
  assert.deepEqual(new Set(clesObjet(ligneDest)), clesLues("v_dest"));

  // Dépôts : construits par buildDepotRow (mêmes clés que celles lues par la fonction).
  assert.match(ligneDest, /depots: \(dest\.depots \|\| \[\]\)\.map\(buildDepotRow\)/);
  const depot = /function buildDepotRow\(depot: ParsedDepot\) \{\n\s*return \{([\s\S]*?)\};/.exec(ACTIONS);
  assert.ok(depot, "buildDepotRow introuvable");
  const lus = new Set([...clesLues("v_depot"), ...clesLues("d.value")]);
  assert.deepEqual(new Set(clesObjet(depot[1])), lus);
});

test("W2 : chemin direct (W1) suivi seulement si la fonction est absente ; aucune notification séparée", () => {
  assert.ok(APPEL >= 0 && CHEMIN_DIRECT > APPEL, "le chemin direct doit suivre l'appel de MP-4");
  const avant = CREATION.slice(0, APPEL);
  const blocRpc = CREATION.slice(APPEL, CHEMIN_DIRECT);
  // Aucune écriture avant l'appel de MP-4.
  for (const ecriture of [".insert(", ".update(", ".delete(", ".upsert("]) {
    assert.ok(!avant.includes(ecriture), `écriture ${ecriture} avant l'appel de MP-4`);
    assert.ok(!blocRpc.includes(ecriture), `écriture ${ecriture} dans le chemin MP-4`);
  }
  // Fonction présente : l'action rend la main (succès ou erreur) sans atteindre le chemin direct.
  assert.match(blocRpc, /if \(!isMissingRpcFunction\(viaRpc\.error\)\) \{[\s\S]*return \{[\s\S]*return \{ success: true, message: createdMessage, campaignId: viaRpc\.data \};\n  \}/);
  // La notification d'ouverture est faite par la fonction, dans la même transaction.
  assert.ok(!blocRpc.includes("notify_resellers_on_campaign_opened"));
  assert.match(MP4, /PERFORM public\.notify_resellers_on_campaign_opened\(v_campaign_id\)/);
  // Message d'erreur : refus métier (P0001) tel quel, sinon message de repli sans détail technique.
  assert.match(blocRpc, /toUserFacingDbError\(\s*viaRpc\.error,/);
  // Le chemin W1 est conservé (production tant que MP-4 n'est pas appliquée).
  const direct = CREATION.slice(CHEMIN_DIRECT);
  for (const table of ["campaigns", "campaign_delivery_zones", "campaign_destinations", "campaign_depots"]) {
    assert.ok(direct.includes(`.from("${table}")`), `écriture directe dans ${table} absente du chemin W1`);
  }
});

test("W2 : les refus de l'action du Web figurent mot pour mot dans MP-4", () => {
  const sql = MP4.replace(/''/g, "'");
  const fixes = [...CREATION.slice(0, APPEL).matchAll(/error: "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(fixes.length >= 10, "messages de l'action non trouvés");
  for (const message of fixes) assert.ok(sql.includes(message), `message absent de MP-4 : ${message}`);
  // Messages des destinations (FUN-07) : gabarits du Web, paramètres remplacés par % dans la fonction.
  const gabarits = [...ACTIONS.slice(ACTIONS.indexOf("function validateDestinations")).matchAll(/return `([^`]+)`;/g)]
    .slice(0, 7)
    .map((m) => m[1].replace(/\$\{[^}]+\}/g, "%"));
  assert.equal(gabarits.length, 7);
  for (const g of gabarits) assert.ok(sql.includes(g), `gabarit absent de MP-4 : ${g}`);
  // Statut initial : seule règle nouvelle (le Web n'en avait pas ; la contrainte de table le laissait passer).
  assert.ok(sql.includes("Statut initial invalide : une campagne est créée en brouillon ou ouverte (active)."));
});
