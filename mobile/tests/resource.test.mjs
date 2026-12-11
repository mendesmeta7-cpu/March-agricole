// État des lectures (lot M2) : une panne n'est jamais présentée comme une liste vide.
// Exécution : npm test.
import { test } from "node:test";
import assert from "node:assert/strict";

import { initialResourceState, resourceReducer } from "../src/lib/resource.ts";

const failure = (code = "NETWORK") => ({ ok: false, error: { code, message: "Lecture impossible" } });
const success = (data) => ({ ok: true, data });
const run = (state, ...actions) => actions.reduce(resourceReducer, state);

test("première lecture : chargement, puis données", () => {
  const start = initialResourceState();
  assert.deepEqual(start, { status: "loading" });
  const state = run(start, { type: "resolved", result: success(["a"]) });
  assert.deepEqual(state, { status: "success", data: ["a"], refreshing: false, refreshError: null });
});

test("liste réellement vide : succès avec une liste vide (état vide)", () => {
  const state = run(initialResourceState(), { type: "resolved", result: success([]) });
  assert.equal(state.status, "success");
  assert.deepEqual(state.data, []);
});

test("première lecture en échec : panne, aucune donnée inventée", () => {
  const state = run(initialResourceState(), { type: "resolved", result: failure() });
  assert.equal(state.status, "error");
  assert.equal(state.error.code, "NETWORK");
  assert.equal("data" in state, false);
});

test("service non branché : NOT_CONNECTED conservé pour l'avis dédié", () => {
  const state = run(initialResourceState(), { type: "resolved", result: failure("NOT_CONNECTED") });
  assert.equal(state.status, "error");
  assert.equal(state.error.code, "NOT_CONNECTED");
});

test("« Réessayer » après une panne : retour au chargement", () => {
  const state = run(initialResourceState(), { type: "resolved", result: failure() }, { type: "start" });
  assert.deepEqual(state, { status: "loading" });
});

test("actualisation : les données restent affichées pendant la lecture", () => {
  const state = run(initialResourceState(), { type: "resolved", result: success(["a"]) }, { type: "start" });
  assert.deepEqual(state, { status: "success", data: ["a"], refreshing: true, refreshError: null });
});

test("actualisation en échec : données conservées et échec signalé, jamais une liste vide", () => {
  const state = run(
    initialResourceState(),
    { type: "resolved", result: success(["a", "b"]) },
    { type: "start" },
    { type: "resolved", result: failure() }
  );
  assert.equal(state.status, "success");
  assert.deepEqual(state.data, ["a", "b"]);
  assert.equal(state.refreshing, false);
  assert.equal(state.refreshError.code, "NETWORK");
});

test("actualisation réussie après un échec : l'avis disparaît", () => {
  const state = run(
    initialResourceState(),
    { type: "resolved", result: success(["a"]) },
    { type: "start" },
    { type: "resolved", result: failure() },
    { type: "start" },
    { type: "resolved", result: success(["a", "c"]) }
  );
  assert.deepEqual(state, { status: "success", data: ["a", "c"], refreshing: false, refreshError: null });
});
