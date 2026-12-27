/**
 * Calendrier de saisie (ADR-110) : grille des mois, bornes, saisie guidée JJ/MM/AAAA, et maintien du format
 * AAAA-MM-JJ envoyé au serveur. Aucun calcul ne dépend du fuseau du téléphone.
 */
import "./helpers/aliases.mjs";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const c = await import("../src/domain/calendar.ts");
const { parseDateInput, toDateInput } = await import("../src/domain/validation/demand.ts");

test("grille : semaines du lundi au dimanche, 7 cases, tous les jours du mois une seule fois", () => {
  // 1er décembre 2026 : un mardi. Février 2027 commence un lundi et compte 28 jours : 4 semaines pleines.
  const december = c.monthWeeks({ year: 2026, month: 12 });
  assert.equal(december[0][0], null);
  assert.equal(december[0][1], "2026-12-01");
  assert.equal(c.monthWeeks({ year: 2027, month: 2 }).length, 4);
  for (let month = 1; month <= 12; month++) {
    for (const year of [2024, 2026, 2027, 2100]) {
      const weeks = c.monthWeeks({ year, month });
      assert.ok(weeks.every((week) => week.length === 7));
      const days = weeks.flat().filter(Boolean);
      assert.equal(days.length, new Date(Date.UTC(year, month, 0)).getUTCDate());
      assert.deepEqual(days, [...new Set(days)].sort());
    }
  }
});

test("dates réelles seulement : années bissextiles, 30 février, 31 avril", () => {
  assert.deepEqual(c.parseIsoDate("2028-02-29"), { year: 2028, month: 2, day: 29 });
  for (const wrong of ["2027-02-29", "2026-02-30", "2026-04-31", "2026-13-01", "2026-00-10", "2026-1-2", "", null, undefined, "31/12/2026"]) {
    assert.equal(c.parseIsoDate(wrong), null, String(wrong));
  }
});

test("bornes : jours, mois et années hors des limites refusés ; ouverture sur un mois permis", () => {
  assert.equal(c.isDateAllowed("2026-12-26", "2026-12-27"), false);
  assert.equal(c.isDateAllowed("2026-12-27", "2026-12-27", "2026-12-27"), true);
  assert.equal(c.isMonthAllowed({ year: 2026, month: 11 }, "2026-12-27"), false);
  assert.equal(c.isMonthAllowed({ year: 2026, month: 12 }, "2026-12-27"), true);
  assert.equal(c.isMonthAllowed({ year: 2027, month: 2 }, null, "2027-01-31"), false);
  assert.equal(c.isYearAllowed(2025, "2026-12-27"), false);
  assert.equal(c.isYearAllowed(2026, "2026-12-27"), true);
  assert.deepEqual(c.initialMonth(null, "2026-12-27"), { year: 2026, month: 12 });
  assert.deepEqual(c.initialMonth("2027-03-04", "2026-12-27"), { year: 2027, month: 3 });
  // Date choisie avant la borne (campagne ancienne) : le calendrier s'ouvre là où un choix est possible.
  assert.deepEqual(c.initialMonth("2026-01-15", "2026-12-27", "2026-12-28"), { year: 2026, month: 12 });
  assert.deepEqual(c.initialMonth(null, "2026-12-27", null, "2026-10-05"), { year: 2026, month: 10 });
});

test("déplacements et lendemain : passages de mois et d'année", () => {
  assert.deepEqual(c.addMonths({ year: 2026, month: 12 }, 1), { year: 2027, month: 1 });
  assert.deepEqual(c.addMonths({ year: 2026, month: 1 }, -1), { year: 2025, month: 12 });
  assert.equal(c.nextDay("2026-12-31"), "2027-01-01");
  assert.equal(c.nextDay("2028-02-28"), "2028-02-29");
  assert.equal(c.nextDay("2027-02-28"), "2027-03-01");
  assert.equal(c.latestDate("2026-12-01", null, "2026-12-09", undefined), "2026-12-09");
  assert.equal(c.latestDate(null, undefined), null);
});

test("date du téléphone, et non date UTC", () => {
  const lateEvening = new Date(2026, 11, 27, 23, 45, 0);
  assert.equal(c.localToday(lateEvening), "2026-12-27");
  assert.equal(c.localToday(new Date(2026, 0, 1, 0, 5, 0)), "2026-01-01");
});

test("dates lisibles en français", () => {
  assert.equal(c.longDate("2026-12-01"), "1er décembre 2026");
  assert.equal(c.fullDate("2026-12-27"), "dimanche 27 décembre 2026");
  assert.equal(c.monthTitle({ year: 2027, month: 2 }), "février 2027");
  assert.equal(c.longDate("2026-02-30"), "");
});

/** Frappe d'un texte, touche par touche, comme sur un clavier. */
function type(text, start = "") {
  let value = start;
  for (const key of text) value = c.maskDateInput(value + key, value);
  return value;
}

test("saisie guidée : les barres se placent seules et la date reste bien formée à chaque touche", () => {
  assert.equal(type("23112026"), "23/11/2026");
  assert.equal(type("23/11/2026"), "23/11/2026");
  assert.equal(type("5/1/2027"), "05/01/2027");
  assert.equal(type("23.11.2026"), "23/11/2026");
  assert.equal(type("231120269999"), "23/11/2026", "jamais plus de huit chiffres");
  let value = "";
  for (const key of "23112026") {
    value = c.maskDateInput(value + key, value);
    assert.match(value, /^\d{1,2}$|^\d{2}\/\d{0,2}$|^\d{2}\/\d{2}\/\d{0,4}$/, value);
  }
});

test("saisie guidée : effacer revient en arrière sans blocage, jusqu'au champ vide", () => {
  let value = "23/11/2026";
  const steps = [];
  for (let i = 0; i < 12 && value; i++) {
    value = c.maskDateInput(value.slice(0, -1), value);
    steps.push(value);
  }
  assert.equal(value, "", steps.join(" | "));
  assert.ok(steps.every((step, i) => i === 0 || step.length < steps[i - 1].length), "chaque appui efface quelque chose");
  assert.equal(c.maskDateInput("2026-11-23", ""), "23/11/2026", "date collée au format du serveur");
});

test("format du serveur inchangé : la saisie guidée est lue par les contrôles de saisie existants", () => {
  assert.deepEqual(parseDateInput(type("23112026")), { ok: true, value: "2026-11-23" });
  assert.deepEqual(parseDateInput(type("30022026")), { ok: false }, "30 février refusé, comme avant");
  assert.equal(toDateInput("2026-11-23"), "23/11/2026");
  // Une date choisie dans le calendrier passe par le même chemin, sans changer d'un jour.
  for (const day of c.monthWeeks({ year: 2027, month: 3 }).flat().filter(Boolean)) {
    assert.deepEqual(parseDateInput(toDateInput(day)), { ok: true, value: day });
  }
});

test("champs de date : DateField partout, aucun ancien champ libre", () => {
  const files = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = new URL(encodeURIComponent(entry.name) + (entry.isDirectory() ? "/" : ""), dir);
      if (entry.isDirectory()) walk(full);
      else if (/\.tsx$/.test(entry.name)) files.push(full);
    }
  };
  walk(new URL("../app/", import.meta.url));
  walk(new URL("../src/components/", import.meta.url));
  const free = files.filter((f) => !/src\/components\/ui\/CalendarSheet\.tsx$/.test(f.href) && /placeholder="(JJ|jj)\/(MM|mm)\/(AAAA|aaaa)"/.test(readFileSync(f, "utf8")));
  assert.deepEqual(free.map((f) => fileURLToPath(f)), []);
  const users = files.filter((f) => /<DateField/.test(readFileSync(f, "utf8")));
  assert.ok(users.length >= 7, `écrans avec DateField : ${users.length}`);
});
