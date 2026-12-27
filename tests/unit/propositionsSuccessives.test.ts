// ADR-112 (2026-12-27) : propositions successives d'une société pour une même demande, et refus d'une
// proposition par le revendeur, côté Web. Les vraies actions et lectures du serveur sont exécutées avec un
// double du client (aucun réseau, valeurs d'essai seulement). Les règles de la base sont prouvées par
// supabase/tests/refus_proposition_054_test.sql ; le module commun (src/lib/utils/demandResponses.ts) et sa
// parité avec le téléphone, par mobile/tests/propositions-successives.test.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as nodeModule from "node:module";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8").replace(/\r\n/g, "\n");

/** Remplace le serveur de Next.js et Supabase ; « @/ » suit tsconfig.json. */
const essai = globalThis as unknown as { __client: unknown; __relues: string[] };
essai.__relues = [];
const DOUBLES: Record<string, string> = {
  "next/cache": "export const revalidatePath = (chemin) => void globalThis.__relues.push(chemin);",
  "@/lib/supabase/server": "export const createClient = async () => globalThis.__client;",
};
type Suite = (specifier: string, context: unknown) => unknown;
(nodeModule as unknown as { registerHooks: (hooks: object) => void }).registerHooks({
  resolve(specifier: string, context: unknown, suite: Suite) {
    if (DOUBLES[specifier]) return { url: `data:text/javascript,${encodeURIComponent(DOUBLES[specifier])}`, shortCircuit: true };
    if (specifier.startsWith("@/")) return { url: new URL(`src/${specifier.slice(2)}.ts`, RACINE).href, shortCircuit: true };
    return suite(specifier, context);
  },
});
const actions = await import("../../src/lib/actions/demands.ts");
const lectures = await import("../../src/lib/queries/demands.ts");
const regles = await import("../../src/lib/utils/demandResponses.ts");
// Double du client partagé avec le mobile, chargé par une adresse calculée (JavaScript, hors de tsconfig.json).
const { fakeDb } = await import(new URL("mobile/tests/helpers/fakeSupabase.mjs", RACINE).href);

const COMPTE = "00000000-0000-4000-8000-0000000000a1";
const SOCIETE = "00000000-0000-4000-9000-0000000000a1";
const AUTRE_SOCIETE = "00000000-0000-4000-9000-0000000000b1";
const DEMANDE = "00000000-0000-4000-a000-0000000000d1";
const PRODUCTION = "00000000-0000-4000-b000-0000000000f1";
const ok = (data: unknown) => ({ data, error: null });

type Ligne = Record<string, unknown>;
const ligne = (id: string, status: string, plus: Ligne = {}): Ligne => ({
  id, demand_id: DEMANDE, company_id: SOCIETE, status, proposed_quantity: "10", unit: "tonne", unit_price: "400", currency: "USD", message: null,
  created_at: "2026-12-20T08:00:00Z", updated_at: "2026-12-20T08:00:00Z", reseller_refused_at: null, reseller_refusal_reason: null, ...plus,
});
const refusee = (id: string, jour: string, motif: string | null = null) =>
  ligne(id, "cancelled", { created_at: `2026-12-${jour}T08:00:00Z`, reseller_refused_at: `2026-12-${jour}T18:00:00Z`, reseller_refusal_reason: motif });
const declinee = (id: string) => ligne(id, "refused", { proposed_quantity: null, unit: null, unit_price: null, currency: null });

interface Appel {
  key: string;
  ops: unknown[][];
}
/** Exécute une action ou une lecture avec les réponses préparées ; rend aussi les écritures envoyées et les pages relues. */
async function executer<T>(responses: Record<string, unknown[]>, action: () => Promise<T>, connecte = true) {
  const base = fakeDb({ auth: connecte ? { getUser: ok({ user: { id: COMPTE } }) } : {}, responses });
  essai.__client = base.client;
  essai.__relues = [];
  const erreurs = console.error;
  console.error = () => {};
  try {
    const resultat = await action();
    const appels: Appel[] = base.calls;
    const reponses = appels.filter((a) => a.key === "demand_responses");
    const ecritures = reponses.flatMap((a) => a.ops.filter((o) => ["insert", "update", "upsert", "delete"].includes(String(o[0]))));
    return { resultat, appels, reponses, ecritures, relues: essai.__relues };
  } finally {
    console.error = erreurs;
  }
}

const CONDITIONS = { production_id: PRODUCTION, proposed_quantity: 9, unit: "tonne", unit_price: 380, currency: "USD", message: null, estimated_delivery_date: null, status: "proposed" };
function proposer(lignes: Ligne[], ecriture?: unknown, proposition?: string) {
  const formulaire = new FormData();
  for (const [cle, valeur] of Object.entries({ demand_id: DEMANDE, production_id: PRODUCTION, proposed_quantity: "9", unit_price: "380", currency: "USD" })) formulaire.set(cle, valeur);
  if (proposition) formulaire.set("proposal_id", proposition);
  return executer(
    {
      company_members: [ok({ company_id: SOCIETE })],
      productions: [ok({ id: PRODUCTION, product_id: "p-1", unit: "tonne", company_id: SOCIETE })],
      demands: [ok({ id: DEMANDE, product_id: "p-1" })],
      demand_responses: [ok(lignes), ...(ecriture ? [ecriture] : [])],
      "rpc:notify_reseller_of_demand_response": [ok(null)],
    },
    () => actions.createDemandProposalAction(formulaire)
  );
}
const cible = (reponses: Appel[]) => reponses.at(-1)?.ops.filter((o) => o[0] === "eq");

// ─── Envoi d'une proposition ─────────────────────────────────────────────────

test("après deux refus, l'envoi ajoute une troisième proposition ; les refus ne sont pas touchés", async () => {
  const r = await proposer([refusee("p1", "20", "Trop cher"), refusee("p2", "22")], ok({ id: "p3" }));
  assert.equal(r.resultat.success, true);
  assert.deepEqual(r.ecritures, [["insert", { demand_id: DEMANDE, company_id: SOCIETE, ...CONDITIONS }]]);
  assert.deepEqual(r.reponses[0].ops.slice(2), [["eq", "demand_id", DEMANDE], ["eq", "company_id", SOCIETE]], "ses propres réponses seulement");
  const notification = r.appels.find((a) => a.key === "rpc:notify_reseller_of_demand_response");
  assert.deepEqual(notification?.ops[0][2], { p_response_id: "p3" }, "le revendeur est prévenu pour la nouvelle");
  assert.ok(r.relues.includes(`/dashboard/company/demands/${DEMANDE}`), "la fiche ouverte est relue");
});

test("proposition en attente affichée dans le formulaire : elle seule est modifiée, sans sa société, sa demande ni ses dates", async () => {
  const r = await proposer([refusee("p1", "20"), ligne("p2", "proposed")], ok({ id: "p2" }), "p2");
  assert.equal(r.resultat.success, true);
  assert.deepEqual(r.ecritures, [["update", CONDITIONS]]);
  assert.deepEqual(cible(r.reponses), [["eq", "id", "p2"]]);
});

test("écran dépassé : rien n'est écrit, la raison est dite et la page est relue", async () => {
  const pendantLaSaisie = await proposer([refusee("p1", "20")], undefined, "p1");
  assert.equal(pendantLaSaisie.resultat.error, regles.PROPOSAL_NOT_PENDING_MESSAGE);
  const unCollegue = await proposer([ligne("p1", "proposed")]);
  assert.equal(unCollegue.resultat.error, regles.RESPONSE_ALREADY_SAVED_MESSAGE);
  for (const r of [pendantLaSaisie, unCollegue]) {
    assert.deepEqual(r.ecritures, []);
    assert.ok(!r.appels.some((a) => a.key.startsWith("rpc:")), "le revendeur n'est pas dérangé");
    assert.ok(r.relues.includes("/dashboard/company/demands"));
  }
  const simultanes = await proposer([], { data: null, error: { code: "23505", message: 'duplicate key value violates unique constraint "uq_demand_responses_current"' } });
  assert.equal(simultanes.resultat.error, regles.RESPONSE_ALREADY_SAVED_MESSAGE, "deux envois simultanés : la base garde le premier");
});

test("base sans la 054 : l'unique ligne est réutilisée, comme avant", async () => {
  const { reseller_refused_at: _date, reseller_refusal_reason: _motif, ...ancienne } = ligne("p1", "refused");
  const r = await proposer([ancienne], ok({ id: "p1" }));
  assert.deepEqual(r.ecritures, [["update", CONDITIONS]]);
  assert.deepEqual(cible(r.reponses), [["eq", "id", "p1"]]);
});

test("messages de la garde 054 : montrés tels quels ; toute autre erreur reste masquée", async () => {
  const dossier = ["supabase/pending/", "supabase/migrations/"].find(
    (d) => existsSync(new URL(d, RACINE)) && readdirSync(new URL(d, RACINE)).some((n) => /000054_refus_proposition_revendeur\.sql$/.test(n))
  );
  assert.ok(dossier, "migration 054 introuvable");
  const sql = lire(dossier + readdirSync(new URL(dossier, RACINE)).find((n) => /000054_refus_proposition_revendeur\.sql$/.test(n)));
  for (const message of [
    "Cette proposition a été refusée par le revendeur et ne peut plus être modifiée.",
    "Cette proposition a été annulée et ne peut plus être modifiée.",
    "Votre société a retiré cette proposition : elle ne peut plus être modifiée.",
  ]) {
    assert.ok(sql.includes(message), message);
    const r = await proposer([ligne("p1", "proposed")], { data: null, error: { code: "P0001", message } }, "p1");
    assert.equal(r.resultat.error, message);
  }
  const panne = await proposer([ligne("p1", "proposed")], { data: null, error: { code: "42501", message: "permission denied for table demand_responses" } }, "p1");
  assert.equal(panne.resultat.error, "L'envoi de votre proposition a échoué. Veuillez réessayer.");
});

// ─── La société refuse la demande ────────────────────────────────────────────

test("la société refuse la demande : sa proposition en attente est retirée ; un refus du revendeur reste intact", async () => {
  const refuser = (lignes: Ligne[], ecriture?: unknown) =>
    executer(
      { company_members: [ok({ company_id: SOCIETE })], demand_responses: [ok(lignes), ...(ecriture ? [ecriture] : [])] },
      () => actions.refuseDemandAction(DEMANDE)
    );
  const enAttente = await refuser([refusee("p1", "20"), ligne("p2", "proposed")], ok({ id: "p2" }));
  assert.deepEqual(enAttente.ecritures, [["update", { production_id: null, status: "refused" }]], "conditions jamais effacées");
  assert.deepEqual(cible(enAttente.reponses), [["eq", "id", "p2"]]);
  const apresRefus = await refuser([refusee("p1", "20")], ok({ id: "d" }));
  assert.deepEqual(apresRefus.ecritures, [["insert", { demand_id: DEMANDE, company_id: SOCIETE, production_id: null, status: "refused" }]]);
  const deja = await refuser([declinee("d")]);
  assert.deepEqual([deja.resultat.success, deja.ecritures], [true, []]);
});

// ─── Le revendeur refuse une proposition ─────────────────────────────────────

test("refus par le revendeur : la fonction de la base seule, avec le motif et la version affichée", async () => {
  const refuser = (reponse: unknown, reason = "  Trop cher ", connecte = true) =>
    executer(
      { "rpc:refuse_demand_response": [reponse] },
      () => actions.refuseProposalAction({ responseId: "p1", reason, seenVersion: "2026-12-20T08:00:00.123456+00:00" }),
      connecte
    );
  const fait = await refuser(ok("Proposition refusée. La société en est informée."));
  assert.deepEqual(fait.resultat, { success: true, message: "Proposition refusée. La société en est informée." });
  assert.deepEqual(fait.appels.map((a) => a.ops[0]), [
    ["rpc", "refuse_demand_response", { p_demand_response_id: "p1", p_reason: "Trop cher", p_expected_updated_at: "2026-12-20T08:00:00.123456+00:00" }],
  ], "aucune écriture directe ; version renvoyée sans être arrondie");
  const sansMotif = await refuser(ok("Proposition refusée."), "   ");
  assert.equal((sansMotif.appels[0].ops[0][2] as Ligne).p_reason, null, "motif vide : absent");

  const modifiee = "La société vient de modifier cette proposition. Vérifiez ses nouvelles conditions avant de la refuser.";
  const depassee = await refuser({ data: null, error: { code: "P0001", message: modifiee } });
  assert.equal(depassee.resultat.error, modifiee);
  assert.ok(depassee.relues.includes("/dashboard/reseller/demands"), "les nouvelles conditions sont relues");
  const absente = await refuser({ data: null, error: { code: "PGRST202", message: "Could not find the function public.refuse_demand_response" } });
  assert.equal(absente.resultat.error, "Le refus de la proposition n'a pas été enregistré. Veuillez réessayer.");

  const deconnecte = await refuser(ok("x"), "", false);
  assert.equal(deconnecte.resultat.success, undefined);
  assert.equal(deconnecte.appels.length, 0, "aucun appel sans session");
});

// ─── Lectures ────────────────────────────────────────────────────────────────

const demande = (id: string, responses: Ligne[]) => ({ id, status: "active", demand_type: "general", quantity: "20", unit: "tonne", product: { id: "p-1", name: "Maïs" }, province: { id: "pv-1", name: "Province A" }, responses });

test("liste de la société : une demande dont la proposition vient d'être refusée reste affichée ; déclinée ou retirée, elle en sort", async () => {
  const r = await executer(
    {
      demands: [ok([
        demande("refusee", [refusee("p1", "20"), refusee("p2", "22", "Trop tard"), ligne("x", "proposed", { company_id: AUTRE_SOCIETE })]),
        demande("en-attente", [refusee("p1", "20"), ligne("p2", "proposed")]),
        demande("retiree", [refusee("p1", "20"), ligne("p2", "refused", { created_at: "2026-12-22T08:00:00Z" })]),
        demande("declinee", [declinee("d")]),
      ])],
    },
    () => lectures.getCompanyGeneralDemands(SOCIETE)
  );
  assert.deepEqual(r.resultat.map((d) => [d.id, d.my_response?.id, d.my_response?.reseller_refusal_reason]), [
    ["refusee", "p2", "Trop tard"],
    ["en-attente", "p2", null],
  ]);
});

test("historique : la société lit ses réponses de la plus récente à la plus ancienne ; le revendeur, celles à décider d'abord", async () => {
  const lignes = [refusee("p1", "20", "Trop cher"), ligne("p3", "proposed", { created_at: "2026-12-21T08:00:00Z" }), refusee("p2", "22")];
  const societe = await executer({ demand_responses: [ok(lignes)] }, () => lectures.getCompanyDemandResponses(DEMANDE, SOCIETE));
  assert.deepEqual(societe.resultat.map((x) => [x.id, x.unit_price, x.reseller_refusal_reason]), [["p2", 400, null], ["p3", 400, null], ["p1", 400, "Trop cher"]]);
  assert.deepEqual(societe.reponses[0].ops.slice(2), [["eq", "demand_id", DEMANDE], ["eq", "company_id", SOCIETE]]);
  const revendeur = await executer({ demands: [ok([demande(DEMANDE, lignes)])] }, () => lectures.getResellerDemands(COMPTE));
  assert.deepEqual(revendeur.resultat[0].responses?.map((x) => x.id), ["p3", "p2", "p1"]);
});

// ─── Écrans ──────────────────────────────────────────────────────────────────

test("« Refuser » n'apparaît que pour une proposition en attente, et si la base connaît le refus", () => {
  const fenetre = lire("src/components/demands/DemandResponsesModal.tsx");
  assert.match(fenetre, /const canRefuse = \(resp: DemandResponseItem\) => resp\.status === "proposed" && resp\.reseller_refused_at === null;/);
  assert.match(fenetre, /\{canRefuse\(resp\) && \(/);
  assert.match(fenetre, /<ConfirmDialog/, "confirmation avant le refus");
  assert.match(fenetre, /if \(!refusing \|\| isPending\) return;/, "un seul envoi à la fois");
  assert.match(fenetre, /seenVersion: refusing\.updated_at/, "version affichée");
});

test("fiche de la société : état relu par le serveur, formulaire seulement quand une proposition est attendue, historique complet", () => {
  const fiche = lire("src/components/demands/CompanyDemandDetailView.tsx");
  assert.match(fiche, /const awaitsProposal = isOpen && \(!shown \|\| shown\.status === "cancelled"\);/);
  assert.match(fiche, /\{awaitsProposal && \(/);
  assert.ok(!fiche.includes("temp-id"), "plus de proposition supposée côté interface");
  assert.match(fiche, /earlier\.map\(\(response\) => \(/);
  // Demande terminée, illisible pour la société : ses propositions et leurs refus restent consultables.
  assert.match(lire("src/app/dashboard/company/demands/[id]/page.tsx"), /if \(responsesRead\.data\.length > 0\) return <CompanyClosedDemandView/);
});
