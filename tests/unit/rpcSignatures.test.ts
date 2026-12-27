// Lot E (2026-12-14, ADR-101) : chaque appel de fonction Supabase du Web et du mobile est confronté
// aux signatures réelles de production (tests/fixtures/rpc-signatures-production.json, relevé en
// lecture seule de pg_proc ; relevé de nouveau le 2026-12-21 après P2, historique 53 = 53 fichiers,
// ADR-108 : 47 fonctions, les 41 du lot E inchangées). Un nom inconnu ou une clé
// en trop fait échouer PostgREST (PGRST202) ; un paramètre sans défaut oublié aussi. Le test vérifie
// aussi que les migrations du dépôt définissent ces fonctions avec les mêmes paramètres, et que les
// fonctions de lecture ouvertes par le verrou mobile (READ_ONLY_RPCS) existent et n'écrivent rien.
// Lecture des sources seulement : ni base, ni réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";

const RACINE = new URL("../../", import.meta.url);
const lire = (chemin: string) => readFileSync(new URL(chemin, RACINE), "utf8").replace(/\r\n/g, "\n");

interface Signature {
  name: string;
  args: string[];
  defaults: number;
  securityDefiner: boolean;
  anon: boolean;
  authenticated: boolean;
  volatility: string;
}

const REFERENCE = JSON.parse(lire("tests/fixtures/rpc-signatures-production.json")) as {
  source: string;
  functions: Signature[];
};
const SIGNATURES = new Map(REFERENCE.functions.map((f) => [f.name, f]));

/** Fichiers .ts et .tsx d'un dossier (chemins relatifs à la racine), node_modules exclu. */
function sources(dossier: string): string[] {
  if (!existsSync(new URL(`${dossier}/`, RACINE))) return [];
  return readdirSync(new URL(`${dossier}/`, RACINE)).flatMap((nom) => {
    if (nom === "node_modules") return [];
    const chemin = `${dossier}/${nom}`;
    if (statSync(new URL(chemin, RACINE)).isDirectory()) return sources(chemin);
    return /\.(ts|tsx)$/.test(nom) ? [chemin] : [];
  });
}

const FICHIERS = [...sources("src"), ...sources("mobile/src"), ...sources("mobile/app")];

/** Fin du groupe ouvert à `debut` ({, [ ou (), en sautant chaînes et commentaires. */
function finDeGroupe(texte: string, debut: number): number {
  let profondeur = 0;
  for (let i = debut; i < texte.length; i++) {
    const c = texte[i];
    if (c === '"' || c === "'" || c === "`") {
      i++;
      while (i < texte.length && texte[i] !== c) i += texte[i] === "\\" ? 2 : 1;
    } else if (c === "/" && texte[i + 1] === "/") {
      i = texte.indexOf("\n", i);
      if (i < 0) return -1;
    } else if (c === "/" && texte[i + 1] === "*") {
      i = texte.indexOf("*/", i) + 1;
    } else if (c === "{" || c === "[" || c === "(") {
      profondeur++;
    } else if (c === "}" || c === "]" || c === ")") {
      profondeur--;
      if (profondeur === 0) return i;
    }
  }
  return -1;
}

/** Clés de premier niveau d'un objet littéral `{ … }` ; null si une clé n'est pas lisible (spread). */
function clesDeObjet(objet: string): string[] | null {
  const interieur = objet.slice(1, -1);
  const segments: string[] = [];
  let courant = "";
  let profondeur = 0;
  for (let i = 0; i < interieur.length; i++) {
    const c = interieur[i];
    if (c === '"' || c === "'" || c === "`") {
      const fin = (() => {
        let j = i + 1;
        while (j < interieur.length && interieur[j] !== c) j += interieur[j] === "\\" ? 2 : 1;
        return j;
      })();
      courant += interieur.slice(i, fin + 1);
      i = fin;
      continue;
    }
    if (c === "/" && interieur[i + 1] === "/") {
      const fin = interieur.indexOf("\n", i);
      i = fin < 0 ? interieur.length : fin;
      continue;
    }
    if (c === "{" || c === "[" || c === "(") profondeur++;
    if (c === "}" || c === "]" || c === ")") profondeur--;
    if (c === "," && profondeur === 0) {
      segments.push(courant);
      courant = "";
    } else {
      courant += c;
    }
  }
  segments.push(courant);
  const cles: string[] = [];
  for (const brut of segments) {
    const s = brut.trim();
    if (s === "") continue;
    const m = /^(\w+)\s*(?::|$)/.exec(s);
    if (!m) return null;
    cles.push(m[1]);
  }
  return cles;
}

interface Appel {
  fichier: string;
  ligne: number;
  fonction: string;
  cles: string[];
}

/** Objet renvoyé par `function nom(` du même fichier (ex. createCampaignArgs du mobile). */
function objetRenvoye(source: string, nom: string): string | null {
  const debut = source.indexOf(`function ${nom}(`);
  if (debut < 0) return null;
  const retour = source.indexOf("return {", debut);
  if (retour < 0) return null;
  const ouverture = retour + "return ".length;
  const fin = finDeGroupe(source, ouverture);
  return fin < 0 ? null : source.slice(ouverture, fin + 1);
}

/** Tous les appels nommés `.rpc("nom", …)` et `callDemandRpc(db, "nom", …)`, avec leurs clés. */
function appels(): { trouves: Appel[]; illisibles: string[] } {
  const trouves: Appel[] = [];
  const illisibles: string[] = [];
  const motif = /(?:\.rpc|\bcallDemandRpc)\(\s*(?:\w+\s*,\s*)?"(\w+)"\s*([,)])/g;
  for (const fichier of FICHIERS) {
    const source = lire(fichier);
    for (const m of source.matchAll(motif)) {
      const ligne = source.slice(0, m.index).split("\n").length;
      const lieu = `${fichier}:${ligne}`;
      if (m[2] === ")") {
        trouves.push({ fichier, ligne, fonction: m[1], cles: [] });
        continue;
      }
      let i = m.index! + m[0].length;
      while (/\s/.test(source[i])) i++;
      let objet: string | null = null;
      if (source[i] === "{") {
        const fin = finDeGroupe(source, i);
        objet = fin < 0 ? null : source.slice(i, fin + 1);
      } else {
        const appelDeFonction = /^(\w+)\(/.exec(source.slice(i));
        if (appelDeFonction) objet = objetRenvoye(source, appelDeFonction[1]);
      }
      const cles = objet ? clesDeObjet(objet) : null;
      if (cles) trouves.push({ fichier, ligne, fonction: m[1], cles });
      else illisibles.push(lieu);
    }
  }
  return { trouves, illisibles };
}

/** Enveloppes génériques connues : le nom et les paramètres viennent de l'appelant, vérifié ici. */
const ENVELOPPES = [
  { fichier: "mobile/src/services/supabase/demands.ts", texte: "db.rpc(fn, args)" },
  { fichier: "mobile/src/services/supabase/writeGate.ts", texte: "db.rpc(fn, args)" },
];

test("signatures : la référence de production est complète et lisible", () => {
  assert.match(REFERENCE.source, /lecture seule/);
  assert.equal(REFERENCE.functions.length, 47);
  assert.equal(SIGNATURES.size, 47, "un seul exemplaire par nom (aucune surcharge)");
  for (const f of REFERENCE.functions) {
    assert.ok(f.args.every((a) => /^p_\w+$/.test(a)), `${f.name} : paramètres p_…`);
    assert.ok(f.defaults >= 0 && f.defaults <= f.args.length, `${f.name} : défauts`);
  }
});

/**
 * Lot Web 3b-3c (ADR-106, 2026-12-18) : fonctions créées par les migrations en attente
 * (supabase/pending), pas encore appliquées en production. Depuis P2 (ADR-108, 2026-12-21), les
 * fonctions de ces lots sont en production et dans la référence ; depuis P4 (052), plus aucune migration
 * n'était en attente. ADR-110 (2026-12-27) : 054 (refus d'une proposition) et 055 (notifications du
 * téléphone) préparées ; le mobile n'ouvre leurs fonctions que pour l'essai. ADR-112 : le Web appelle celle
 * de la 054, depuis un bouton absent tant que la base ne connaît pas le refus.
 */
function signaturesEnAttente(): Map<string, Signature> {
  const dossier = "supabase/pending";
  const fichiers = existsSync(new URL(`${dossier}/`, RACINE))
    ? readdirSync(new URL(`${dossier}/`, RACINE)).filter((n) => /^\d+_.*\.sql$/.test(n) && !/\.rollback\.sql$/.test(n))
    : [];
  const sql = fichiers.map((f) => lire(`${dossier}/${f}`)).join("\n");
  const noms = new Set([...sql.matchAll(/CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+public\.(\w+)\s*\(/gi)].map((m) => m[1]));
  const resultat = new Map<string, Signature>();
  for (const nom of noms) {
    if (SIGNATURES.has(nom)) continue;
    const def = derniereDefinition(nom, dossier);
    if (!def) continue;
    resultat.set(nom, {
      name: nom,
      args: def.args,
      defaults: def.defauts,
      securityDefiner: false,
      anon: false,
      authenticated: new RegExp(`GRANT EXECUTE ON FUNCTION public\\.${nom}\\([^)]*\\) TO authenticated`).test(sql),
      volatility: "inconnue",
    });
  }
  return resultat;
}

/** Fonctions des migrations 054 et 055 (ADR-110), pas encore en production. */
const EN_ATTENTE_MOBILE = ["refuse_demand_response", "register_push_device", "unregister_push_device"];

test("signatures : fonctions de la 054 et de la 055 seulement en attente ; mobile fermé en production, Web sans bouton avant la 054", () => {
  const enAttente = signaturesEnAttente();
  const attendues = appels().trouves.filter((a) => enAttente.has(a.fonction));
  assert.deepEqual([...new Set(attendues.map((a) => a.fonction))].sort(), EN_ATTENTE_MOBILE);
  assert.deepEqual(
    attendues.filter((a) => !a.fichier.startsWith("mobile/")).map((a) => [a.fichier, a.fonction]),
    [["src/lib/actions/demands.ts", "refuse_demand_response"]],
    "le Web n'appelle aucune autre fonction en attente"
  );
  // Le Web peut être en ligne avant la 054 : la date du refus manque alors, et « Refuser » n'est pas proposé.
  assert.match(lire("src/components/demands/DemandResponsesModal.tsx"), /resp\.reseller_refused_at === null/);
  // Verrou mobile : la politique de production n'ouvre aucune fonction (tests/supabase-verrou-ecritures.test.mjs).
  const verrou = lire("mobile/src/services/supabase/writeGate.ts");
  for (const nom of EN_ATTENTE_MOBILE) assert.ok(verrou.includes(`"${nom}"`), `${nom} : classée dans le verrou`);
  // Les fonctions des lots Web 3b-3c sont maintenant dans la référence de production.
  for (const nom of [
    "cancel_account_deletion_request",
    "company_demand_trend",
    "company_local_today",
    "local_date_at",
    "process_account_deletion",
    "request_account_deletion",
  ]) {
    const sig = SIGNATURES.get(nom);
    assert.ok(sig, `${nom} : présente en production`);
    assert.equal(sig.anon, false, `${nom} : fermée au visiteur`);
    assert.equal(sig.authenticated, true, `${nom} : exécutable par un compte connecté`);
  }
});

test("signatures : chaque appel du Web et du mobile correspond à une fonction réelle et à ses paramètres", () => {
  const { trouves, illisibles } = appels();
  const enAttente = signaturesEnAttente();
  assert.deepEqual(illisibles, [], "appels dont les paramètres ne sont pas lisibles");
  // 50 appels nommés, 25 fonctions distinctes au lot E : le seuil prouve seulement que la lecture marche.
  assert.ok(trouves.length >= 40, `appels trouvés : ${trouves.length}`);
  for (const a of trouves) {
    const lieu = `${a.fichier}:${a.ligne} → ${a.fonction}`;
    const sig = SIGNATURES.get(a.fonction) ?? enAttente.get(a.fonction);
    assert.ok(sig, `${lieu} : fonction absente de la production et des migrations en attente`);
    assert.ok(sig.authenticated, `${lieu} : non exécutable par un compte connecté`);
    const inconnues = a.cles.filter((c) => !sig.args.includes(c));
    assert.deepEqual(inconnues, [], `${lieu} : paramètres inconnus`);
    const obligatoires = sig.args.slice(0, sig.args.length - sig.defaults);
    const manquants = obligatoires.filter((c) => !a.cles.includes(c));
    assert.deepEqual(manquants, [], `${lieu} : paramètres obligatoires manquants`);
  }
});

test("signatures : seules les deux enveloppes génériques appellent une fonction sans nom écrit", () => {
  const { trouves } = appels();
  let total = 0;
  for (const fichier of FICHIERS) {
    total += [...lire(fichier).matchAll(/\.rpc\(/g)].length;
  }
  const nommes = trouves.filter((a) => !/callDemandRpc/.test(lire(a.fichier).split("\n")[a.ligne - 1])).length;
  for (const e of ENVELOPPES) assert.ok(lire(e.fichier).includes(e.texte), `${e.fichier} : ${e.texte}`);
  assert.equal(total, nommes + ENVELOPPES.length, "tout autre appel .rpc( a un nom écrit et vérifié");
});

test("signatures : les fonctions appelées sont exécutables par un visiteur seulement si la production le dit", () => {
  // Constat du lot E, sans changement : aucune page visiteur ne doit compter sur une fonction que
  // anon ne peut pas exécuter. get_campaigns_available_quantity est fermée au visiteur depuis 038
  // (disponibilité inconnue affichée) ; les fonctions ouvertes au visiteur sont des aides de RLS.
  const ouvertesAuVisiteur = REFERENCE.functions.filter((f) => f.anon).map((f) => f.name).sort();
  assert.deepEqual(ouvertesAuVisiteur, [
    "can_company_view_demand",
    "current_user_role",
    "is_company_admin_or_owner",
    "is_company_member",
    "is_company_member_or_creator",
    "reseller_has_order_on_company_product",
    "reseller_has_order_or_demand_on_production",
  ]);
  const appelees = new Set(appels().trouves.map((a) => a.fonction));
  assert.deepEqual(ouvertesAuVisiteur.filter((n) => appelees.has(n)), [], "aucune aide de RLS appelée par le client");
  assert.equal(SIGNATURES.get("get_campaigns_available_quantity")?.anon, false);
});

/** Paramètres d'entrée de la DERNIÈRE définition d'une fonction dans supabase/migrations. */
function derniereDefinition(
  nom: string,
  dossier = "supabase/migrations"
): { args: string[]; corps: string; defauts: number } | null {
  const fichiers = readdirSync(new URL(`${dossier}/`, RACINE))
    .filter((n) => /^\d+_.*\.sql$/.test(n) && !/\.rollback\.sql$/.test(n))
    .sort();
  let resultat: { args: string[]; corps: string; defauts: number } | null = null;
  const motif = new RegExp(`CREATE\\s+(?:OR\\s+REPLACE\\s+)?FUNCTION\\s+(?:public\\.|"public"\\.)"?${nom}"?\\s*\\(`, "gi");
  for (const f of fichiers) {
    const sql = lire(`${dossier}/${f}`);
    for (const m of sql.matchAll(motif)) {
      const ouverture = m.index! + m[0].length - 1;
      const fin = finDeGroupe(sql, ouverture);
      const parametres = sql.slice(ouverture + 1, fin);
      const args: string[] = [];
      let defauts = 0;
      let courant = "";
      let profondeur = 0;
      for (const c of parametres + ",") {
        if (c === "(") profondeur++;
        if (c === ")") profondeur--;
        if (c === "," && profondeur === 0) {
          const mots = courant.replace(/--[^\n]*/g, "").trim().split(/\s+/);
          if (mots[0] !== "") {
            const mode = mots[0].toUpperCase();
            if (mode !== "OUT") {
              args.push((["IN", "INOUT", "VARIADIC"].includes(mode) ? mots[1] : mots[0]).toLowerCase());
              if (/\bDEFAULT\b|=/i.test(courant)) defauts++;
            }
          }
          courant = "";
        } else courant += c;
      }
      const reste = sql.slice(fin);
      const delimiteur = /AS\s+(\$\w*\$)/i.exec(reste);
      let corps = "";
      if (delimiteur) {
        const d = reste.indexOf(delimiteur[1], delimiteur.index) + delimiteur[1].length;
        corps = reste.slice(d, reste.indexOf(delimiteur[1], d));
      }
      resultat = { args, corps, defauts };
    }
  }
  return resultat;
}

test("signatures : les migrations du dépôt définissent les 47 fonctions avec les paramètres de la production", () => {
  for (const f of REFERENCE.functions) {
    const def = derniereDefinition(f.name);
    assert.ok(def, `${f.name} : définition absente de supabase/migrations`);
    assert.deepEqual(def.args, f.args, `${f.name} : paramètres de la dernière définition`);
  }
});

test("signatures : les lectures ouvertes par le verrou mobile existent et n'écrivent rien", () => {
  const verrou = lire("mobile/src/services/supabase/writeGate.ts");
  const bloc = /export const READ_ONLY_RPCS\s*=\s*\[([^\]]*)\]/.exec(verrou);
  assert.ok(bloc, "READ_ONLY_RPCS lisible");
  const lectures = [...bloc[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
  // company_local_today (045, MP-1) ouverte le 2026-12-19 pour la date de livraison estimée du mobile ;
  // la 045 est appliquée en production depuis le 2026-12-21 (P2, ADR-108).
  // auth_user_has_password (AUTH-6, en production) ouverte le 2026-12-19 : changement du mot de passe du mobile.
  // company_demand_trend (050, en production depuis P2) ouverte par l'ADR-110 : graphique du tableau de bord Société.
  assert.deepEqual(lectures.sort(), [
    "auth_user_has_password",
    "company_demand_trend",
    "company_local_today",
    "get_campaigns_available_quantity",
    "get_productions_campaign_availability",
    "lookup_order_for_delivery",
  ]);
  assert.deepEqual(lectures.filter((nom) => !SIGNATURES.has(nom)), [], "toutes les lectures existent en production");
  for (const nom of lectures) {
    const sig = SIGNATURES.get(nom);
    assert.ok(sig?.authenticated, `${nom} : exécutable par un compte connecté`);
    const def = derniereDefinition(nom);
    assert.ok(def && def.corps.length > 0, `${nom} : corps lu`);
    assert.ok(!/\b(INSERT\s+INTO|UPDATE\s+public\.|DELETE\s+FROM|PERFORM\s+public\.notify)/i.test(def.corps), `${nom} : aucune écriture`);
  }
  // lookup_order_for_delivery est VOLATILE (valeur par défaut, jamais déclarée) mais ne fait que lire.
  assert.equal(SIGNATURES.get("lookup_order_for_delivery")?.volatility, "volatile");
});
