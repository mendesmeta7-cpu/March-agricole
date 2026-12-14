// Décision D-21 (feuille de route d'intégration Supabase, § 10.5 et § 17, lot 4.2) : l'aperçu de
// démonstration est inaccessible lorsqu'une session réelle est ouverte, pour qu'aucun écran ne mélange
// démonstration et données réelles. Expo Go tourne en mode développement, où l'aperçu existe.
// Le magasin est éprouvé tel quel ; les branchements (session, garde, accueil) sur le code source.
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

globalThis.__DEV__ = true; // avant l'import : PREVIEW_AVAILABLE est lu au chargement du module
const store = await import("../src/preview/store.ts");
const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

test("magasin : sans session l'aperçu s'ouvre ; une session réelle le ferme et l'empêche de rouvrir", () => {
  store.setRealSessionPresent(false);
  store.enterPreview("reseller");
  assert.equal(store.getPreviewSpace(), "reseller");
  store.setRealSessionPresent(true);
  assert.equal(store.getPreviewSpace(), null, "fermé dès qu'une session existe");
  store.enterPreview("company");
  assert.equal(store.getPreviewSpace(), null, "impossible à rouvrir pendant la session");
  store.setRealSessionPresent(false);
  store.enterPreview("company");
  assert.equal(store.getPreviewSpace(), "company", "de nouveau disponible après la déconnexion");
  store.exitPreview();
  assert.equal(store.getPreviewSpace(), null);
});

test("session : chaque changement d'état tient le magasin à jour (lecture en cours et erreur comptent comme session possible)", () => {
  const provider = read("../src/session/SessionProvider.tsx");
  assert.match(provider, /import \{ setRealSessionPresent \} from "@\/preview\/store";/);
  assert.match(provider, /setRealSessionPresent\(next\.status !== "ready" \|\| next\.session !== null\);\s*setRawState\(next\);/);
  assert.equal((provider.match(/setRawState\(/g) ?? []).length, 1, "un seul point d'écriture de l'état, dans setState");
});

test("garde d'espace : avec une session réelle, seul son rôle ouvre un espace ; l'aperçu seulement sans session", () => {
  const guard = read("../src/navigation/SpaceGuard.tsx");
  assert.match(guard, /const session = state\.status === "ready" \? state\.session : null;/);
  assert.match(guard, /const allowed = session \? session\.role === space && session\.onboardingCompleted : previewSpace === space;/);
});

test("accueil : boutons d'aperçu cachés quand une session réelle est ouverte ou en cours de lecture", () => {
  const welcome = read("../app/(auth)/welcome.tsx");
  assert.match(welcome, /const realSession = state\.status !== "ready" \|\| state\.session !== null;/);
  assert.match(welcome, /\{PREVIEW_AVAILABLE && !realSession \? \(/);
  // La déconnexion ferme toujours l'aperçu (ADR-077).
  assert.match(read("../src/session/useSignOut.ts"), /exitPreview\(\);\s*setSession\(null\);/);
});
