// Résolution des imports du code mobile pour les tests exécutés par Node (lots M6.2 et M6.3).
// Les modules de domaine des lots M6.2 et M6.3 importent des valeurs d'autres modules du projet
// (`@/lib/season`, `./marketDemands`), comme le reste de l'application : Metro et TypeScript les
// résolvent, Node non (ni alias `@/`, ni extension omise). Ce crochet, chargé par les seuls tests
// qui en ont besoin, applique les mêmes règles que tsconfig.json (`@/*` → `src/*`), uniquement pour
// les fichiers de mobile/src ; tout le reste suit la résolution normale de Node.
// Les modules concernés sont ensuite importés dynamiquement (`await import(...)`), après ce crochet.
import { registerHooks } from "node:module";
import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const mobileSrc = fileURLToPath(new URL("../../src/", import.meta.url));

/** Fichier désigné par un chemin sans extension : `x.ts`, `x.tsx` ou `x/index.ts`. */
function resolveFile(path) {
  for (const candidate of [path, `${path}.ts`, `${path}.tsx`, join(path, "index.ts")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    const parent = context.parentURL?.startsWith("file:") ? fileURLToPath(context.parentURL) : null;
    if (parent && parent.startsWith(mobileSrc)) {
      const target = specifier.startsWith("@/")
        ? join(mobileSrc, specifier.slice(2))
        : specifier.startsWith("./") || specifier.startsWith("../")
          ? join(dirname(parent), specifier)
          : null;
      const file = target ? resolveFile(target) : null;
      if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
