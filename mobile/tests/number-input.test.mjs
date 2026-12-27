/**
 * Saisie des quantités et des prix (ADR-110) : le texte est nettoyé sans changer le nombre que lisent les
 * contrôles de saisie existants.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const { cleanNumberInput, numberPreview } = await import("../src/lib/numberInput.ts");

/** Lecture des contrôles de saisie du projet : espaces ignorés, virgule acceptée. */
const read = (text) => Number(text.replace(/\s/g, "").replace(",", "."));

test("nettoyage : chiffres, un seul séparateur, deux décimales au plus", () => {
  assert.equal(cleanNumberInput("12,5"), "12,5");
  assert.equal(cleanNumberInput("12.567"), "12.56");
  assert.equal(cleanNumberInput("1,2,3"), "1,23");
  assert.equal(cleanNumberInput("1 250 000 CDF"), "1 250 000 ");
  assert.equal(cleanNumberInput("1\u00A0250\u202F000"), "1 250 000");
  assert.equal(cleanNumberInput("abc"), "");
  assert.equal(cleanNumberInput("-5"), "5", "aucune quantité négative");
  assert.equal(cleanNumberInput(","), ",");
});

test("nettoyage : le nombre lu ensuite ne change pas", () => {
  for (const text of ["0", "7", "12,5", "12.5", "1 250", "1 250 000,75", "0,05"]) {
    assert.equal(read(cleanNumberInput(text)), read(text), text);
  }
});

test("relecture : milliers séparés dès 1 000, avec l'unité ou la devise ; rien si illisible", () => {
  assert.equal(numberPreview("999"), null);
  assert.equal(numberPreview(""), null);
  assert.equal(numberPreview("abc"), null);
  assert.match(numberPreview("1250000", "CDF"), /^1\s250\s000 CDF$/);
  assert.match(numberPreview("1500,5", "kg"), /^1\s500,5 kg$/);
});

test("champs de quantité et de prix : clavier numérique, par NumberField", () => {
  const field = readFileSync(new URL("../src/components/ui/NumberField.tsx", import.meta.url), "utf8");
  assert.match(field, /decimal-pad|numeric/);
  for (const path of [
    "../src/components/reseller/DemandForm.tsx",
    "../src/components/company/ProductionFormView.tsx",
    "../src/components/company/CampaignWizard.tsx",
    "../app/company/demands/propose/[id].tsx",
    "../app/reseller/orders/new/[campaignId].tsx",
  ]) {
    assert.match(readFileSync(new URL(path, import.meta.url), "utf8"), /<NumberField/, path);
  }
});
