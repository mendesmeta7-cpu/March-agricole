// Anomalies A-1 et A-2 de l'essai local du build de W1 (2026-12-11, pilotage § 22.6),
// corrigées sur décision du propriétaire du même jour.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import nextConfig from "../../next.config.mjs";

const require = createRequire(import.meta.url);
// Correspondance de chemins de Next.js lui-même (celle qu'il applique aux règles `headers()`).
const { getPathMatch } = require("next/dist/shared/lib/router/utils/path-match");

type Regle = { source: string; headers: { key: string; value: string }[] };

// Next.js applique toutes les règles qui correspondent, dans l'ordre ; pour une même clé,
// la dernière l'emporte.
async function enTetes(chemin: string): Promise<Record<string, string>> {
  const regles: Regle[] = await nextConfig.headers();
  const effectifs: Record<string, string> = {};
  for (const regle of regles) {
    if (getPathMatch(regle.source)(chemin) === false) continue;
    for (const { key, value } of regle.headers) effectifs[key.toLowerCase()] = value;
  }
  return effectifs;
}

test("A-1 : /auth/confirm garde Referrer-Policy no-referrer malgré la règle générale", async () => {
  // /auth/confirm/verify ajouté le 2026-12-18 (lot Web 2, vérification en POST).
  for (const chemin of ["/auth/confirm", "/auth/confirm/verify"]) {
    const h = await enTetes(chemin);
    assert.equal(h["referrer-policy"], "no-referrer", chemin);
  }
});

test("A-1 : les autres en-têtes de sécurité restent posés sur /auth/confirm", async () => {
  const h = await enTetes("/auth/confirm");
  assert.match(h["content-security-policy"] ?? "", /frame-ancestors 'none'/);
  assert.equal(h["x-frame-options"], "DENY");
  assert.equal(h["x-content-type-options"], "nosniff");
  assert.match(h["strict-transport-security"] ?? "", /max-age=63072000/);
  assert.ok(h["permissions-policy"]);
});

test("A-1 : la règle générale est inchangée pour les autres chemins", async () => {
  for (const chemin of ["/", "/login", "/auth/callback", "/auth/confirm/autre", "/dashboard/reseller"]) {
    const h = await enTetes(chemin);
    assert.equal(h["referrer-policy"], "strict-origin-when-cross-origin", chemin);
  }
});

test("A-1 : la route pose toujours elle-même no-referrer et no-store", () => {
  // Vérification déplacée sous /auth/confirm/verify le 2026-12-18 (lot Web 2, N-2).
  const route = readFileSync("src/app/auth/confirm/verify/route.ts", "utf8");
  assert.match(route, /headers\.set\("Referrer-Policy", "no-referrer"\)/);
  assert.match(route, /headers\.set\("Cache-Control", "no-store"\)/);
});

test("A-2 : le tableau de bord revendeur renvoie un visiteur sans session vers /login", () => {
  const page = readFileSync("src/app/dashboard/reseller/page.tsx", "utf8");
  const garde = page.indexOf("if (!user) {");
  const lecture = page.indexOf('.eq("id", user.id)');
  assert.ok(garde > 0, "contrôle de session absent");
  assert.ok(lecture > garde, "la lecture du revendeur doit suivre le contrôle de session");
  assert.match(page, /redirect\("\/login\?redirect=\/dashboard\/reseller"\)/);
  assert.match(page, /import \{ redirect \} from "next\/navigation";/);
});

test("A-2 : aucune page des espaces n'affirme l'utilisateur non nul (user!.)", () => {
  const pages: string[] = [];
  const parcourir = (dossier: string) => {
    for (const nom of readdirSync(dossier)) {
      const chemin = join(dossier, nom);
      if (statSync(chemin).isDirectory()) parcourir(chemin);
      else if (/\.tsx?$/.test(nom)) pages.push(chemin);
    }
  };
  parcourir("src/app/dashboard");
  assert.ok(pages.length > 20);
  const fautifs = pages.filter((p) => /\buser!\./.test(readFileSync(p, "utf8")));
  assert.deepEqual(fautifs, []);
});
