// Écritures du catalogue et des productions de la Société (phase Mobile, 2026-12-19) : mêmes chemins,
// contrôles et messages que le Web (src/lib/actions/products.ts et productions.ts), sans photo (G4).
// Les politiques company_products_manage et productions_manage et les déclencheurs 032 restent les seuls
// juges ; ces tests prouvent que le mobile envoie les mêmes écritures, limitées à sa société, et qu'il
// refuse avant d'écrire comme le Web. Double du client (helpers/fakeSupabase.mjs) : aucun réseau.
// Valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const mod = await import("../src/services/supabase/companyCatalog.ts");
const gate = await import("../src/services/supabase/writeGate.ts");

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const CP = "00000000-0000-4000-b000-0000000000c1";
const PRODUCT = "00000000-0000-4000-b000-0000000000a1";
const PROD = "00000000-0000-4000-b000-0000000000f1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const member = { data: { company_id: COMPANY }, error: null };
const nobody = { data: null, error: null };
const ok = (data, extra = {}) => ({ data, error: null, ...extra });
const err = (code, message = "erreur d'essai") => ({ data: null, error: { code, message } });
const inDays = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const opsOf = (f, key, i = 0) => f.calls.filter((c) => c.key === key)[i].ops;
const writeOps = (f) => f.calls.flatMap((c) => c.ops.filter((o) => ["insert", "update", "upsert", "delete"].includes(o[0])).map((o) => `${c.key}.${o[0]}`));
const products = (responses) => {
  const f = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], ...responses } });
  return { f, svc: mod.createSupabaseCompanyProductService(f.client) };
};
const productions = (responses) => {
  const f = fakeDb({ auth: { getSession: session }, responses: { company_members: [member], ...responses } });
  return { f, svc: mod.createSupabaseCompanyProductionService(f.client) };
};

// ─── Catalogue ──────────────────────────────────────────────────────────────

test("association : nouvelle ligne de la société, sans photo choisie ; produit archivé réactivé ; produit déjà actif refusé", async () => {
  const input = { productId: PRODUCT, customName: "Maïs blanc", description: null, unit: "sac" };
  const neuf = products({ company_products: [nobody, ok({ id: CP })] });
  assert.equal((await neuf.svc.associate(input)).data.message, "Produit configuré et associé avec succès à votre exploitation.");
  const insert = opsOf(neuf.f, "company_products", 1).find((o) => o[0] === "insert")[1];
  assert.deepEqual(insert, { company_id: COMPANY, product_id: PRODUCT, custom_name: "Maïs blanc", description: null, unit: "sac", image_url: null, is_active: true });
  assert.deepEqual(opsOf(neuf.f, "company_products", 0).filter((o) => o[0] === "eq"), [["eq", "company_id", COMPANY], ["eq", "product_id", PRODUCT]]);

  const archive = products({ company_products: [ok({ id: CP, is_active: false, image_url: "https://essai.invalid/photo.jpg" }), ok(null)] });
  assert.equal((await archive.svc.associate(input)).data.message, "Produit réactivé avec succès dans votre exploitation.");
  const update = opsOf(archive.f, "company_products", 1).find((o) => o[0] === "update")[1];
  assert.equal(update.is_active, true);
  // Comme le Web (customImageUrl || existing.image_url) : sans nouvelle photo, la photo propre d'avant.
  assert.equal(update.image_url, "https://essai.invalid/photo.jpg", "la photo propre existante est conservée");

  const actif = products({ company_products: [ok({ id: CP, is_active: true, image_url: null })] });
  assert.deepEqual((await actif.svc.associate(input)).error, { code: "CONFLICT", message: "Ce produit est déjà actif dans votre exploitation." });
  assert.deepEqual(writeOps(actif.f), []);
  const vide = products({});
  assert.equal((await vide.svc.associate({ ...input, productId: "" })).error.message, "Veuillez sélectionner un produit dans le catalogue.");
  assert.equal(vide.f.calls.length, 0);
});

test("produit personnalisé : fonction atomique de la société, sans photo ; contrôles du Web avant l'appel", async () => {
  const { f, svc } = products({ "rpc:create_custom_product_and_associate": [ok("id-nouveau")] });
  const input = { name: " Sorgho rouge ", category: "Céréales", defaultUnit: "", productDescription: null, customName: null, companyDescription: "Note" };
  assert.equal((await svc.createCustom(input)).data.message, 'Produit personnalisé "Sorgho rouge" enregistré pour votre exploitation (non partagé dans le catalogue global).');
  assert.deepEqual(opsOf(f, "rpc:create_custom_product_and_associate")[0][2], {
    p_company_id: COMPANY, p_name: "Sorgho rouge", p_category: "Céréales", p_default_unit: "tonne", p_product_description: null,
    p_image_url: null, p_custom_name: null, p_company_description: "Note",
  });
  const court = products({});
  assert.equal((await court.svc.createCustom({ ...input, name: "S" })).error.message, "Le nom du produit doit comporter au moins 2 caractères.");
  assert.equal((await court.svc.createCustom({ ...input, category: " " })).error.message, "Veuillez spécifier la catégorie agronomique du produit.");
  assert.equal(court.f.calls.length, 0);
});

test("modification, archivage et retrait d'un produit : filtrés sur la société ; notes internes jamais touchées", async () => {
  const m = products({ company_products: [ok([{ id: CP }])] });
  assert.equal((await m.svc.update({ companyProductId: CP, customName: null, description: "Desc", unit: "tonne" })).data.message, "Configuration du produit mise à jour avec succès.");
  assert.deepEqual(opsOf(m.f, "company_products").filter((o) => o[0] === "eq"), [["eq", "id", CP], ["eq", "company_id", COMPANY]]);
  assert.equal(m.f.calls.some((c) => c.key === "company_product_private_notes"), false, "le mobile ne lit ni n'écrit les notes internes");
  const autre = products({ company_products: [ok([])] });
  assert.equal((await autre.svc.update({ companyProductId: CP, customName: null, description: null, unit: "tonne" })).error.code, "NOT_FOUND");

  const a = products({ company_members: [member, member], company_products: [ok([{ id: CP }]), ok([{ id: CP }])] });
  assert.equal((await a.svc.setActive(CP, false)).data.message, "Produit archivé (désactivé).");
  assert.equal((await a.svc.setActive(CP, true)).data.message, "Produit réactivé dans votre exploitation.");

  const lie = products({ company_products: [ok({ id: CP })], productions: [ok(null, { count: 2 })] });
  assert.equal(
    (await lie.svc.remove(CP)).error.message,
    "Impossible de supprimer ce produit : 2 production(s) historique(s) y sont rattachées dans votre exploitation. Pour préserver votre historique agronomique, vous pouvez désactiver ce produit au lieu de le supprimer."
  );
  assert.deepEqual(writeOps(lie.f), []);
  const libre = products({ company_products: [ok({ id: CP }), ok(null)], productions: [ok(null, { count: 0 })] });
  assert.equal((await libre.svc.remove(CP)).data.message, "Produit retiré de votre exploitation avec succès.");
  assert.deepEqual(opsOf(libre.f, "company_products", 1).filter((o) => o[0] === "delete" || o[0] === "eq"), [["delete"], ["eq", "id", CP], ["eq", "company_id", COMPANY]]);
  assert.equal(libre.f.calls.some((c) => c.key === "products"), false, "le référentiel national n'est jamais touché");
  const illisible = products({ company_products: [ok({ id: CP })], productions: [err("XX000")] });
  assert.equal((await illisible.svc.remove(CP)).ok, false);
  assert.deepEqual(writeOps(illisible.f), [], "une vérification illisible n'autorise jamais le retrait");
});

// ─── Productions ────────────────────────────────────────────────────────────

const productionInput = (over = {}) => ({
  companyProductId: CP, title: "Récolte d'essai", description: null, expectedQuantity: 40, unit: "tonne",
  plantingStartMonth: 3, plantingEndMonth: 13, harvestStartMonth: null, harvestEndMonth: 8,
  locationName: "Site d'essai", status: "planned", isPublic: true, ...over,
});
const changeRow = (over = {}) => ok({
  id: PROD, main_image_url: "https://essai.invalid/prod.jpg", status: "harvested", product_id: PRODUCT, company_product_id: CP, unit: "tonne", is_public: true,
  campaigns: [], orders: [], demand_responses: [], ...over,
});
const engagedCampaign = { id: "c1", status: "active", title: "Campagne", end_date: inDays(20), orders: [], campaign_destinations: [{ order_deadline_date: inDays(5) }] };

test("déclaration : image du produit de la société, sinon du référentiel ; sans image refusée comme le Web", async () => {
  const { f, svc } = productions({
    company_products: [ok({ id: CP, product_id: PRODUCT, is_active: true, image_url: null, products: { id: PRODUCT, name: "Maïs", image_url: "https://essai.invalid/ref.jpg" } })],
    productions: [ok({ id: PROD })],
  });
  const r = await svc.create(productionInput());
  assert.deepEqual(r, { ok: true, data: { id: PROD, message: "Production planifiée enregistrée avec succès." } });
  const row = opsOf(f, "productions").find((o) => o[0] === "insert")[1];
  assert.equal(row.company_id, COMPANY);
  assert.equal(row.product_id, PRODUCT);
  assert.equal(row.main_image_url, "https://essai.invalid/ref.jpg");
  assert.equal(row.planting_end_month, null, "mois invalide ignoré, comme parseMonth du Web");
  assert.equal(row.status, "planned");
  assert.equal(row.period_start, new Date().toISOString().split("T")[0]);

  const sansImage = productions({ company_products: [ok({ id: CP, product_id: PRODUCT, is_active: true, image_url: null, products: { image_url: null } })] });
  assert.equal((await sansImage.svc.create(productionInput())).error.message, mod.PRODUCTION_PHOTO_REQUIRED_MESSAGE);
  const inactif = productions({ company_products: [ok({ id: CP, product_id: PRODUCT, is_active: false, image_url: "x" })] });
  assert.equal((await inactif.svc.create(productionInput())).error.message, "Ce produit est actuellement désactivé dans votre catalogue d'exploitation.");
  const etranger = productions({ company_products: [nobody] });
  assert.equal((await etranger.svc.create(productionInput())).error.message, "Le produit sélectionné n'est pas associé à votre exploitation.");
  for (const x of [sansImage, inactif, etranger]) assert.deepEqual(writeOps(x.f), []);
  const vide = productions({});
  assert.equal((await vide.svc.create(productionInput({ title: "ab" }))).error.message, "Le titre de la production doit comporter au moins 3 caractères.");
  assert.equal((await vide.svc.create(productionInput({ expectedQuantity: 0 }))).error.message, "La quantité planifiée doit être un nombre strictement positif.");
  assert.equal((await vide.svc.create(productionInput({ locationName: "x" }))).error.message, "Veuillez renseigner la localisation ou le site de l'exploitation.");
  assert.equal(vide.f.calls.length, 0);
});

test("modification : photo conservée, produit jamais changé ; verrous A4/D1/D3/C-4 avant toute écriture", async () => {
  const { f, svc } = productions({ productions: [changeRow({ status: "planned" }), ok([{ id: PROD }])] });
  assert.equal((await svc.update(PROD, productionInput({ status: "growing", unit: "tonne" }))).data.message, "Production mise à jour avec succès.");
  const values = opsOf(f, "productions", 1).find((o) => o[0] === "update")[1];
  assert.equal(values.main_image_url, "https://essai.invalid/prod.jpg");
  assert.equal(values.status, "growing");
  assert.equal("product_id" in values || "company_product_id" in values, false);
  assert.deepEqual(opsOf(f, "productions", 1).filter((o) => o[0] === "eq"), [["eq", "id", PROD], ["eq", "company_id", COMPANY]]);

  const engagee = productions({ productions: [changeRow({ campaigns: [engagedCampaign] })] });
  assert.equal((await engagee.svc.update(PROD, productionInput({ status: "cancelled" }))).error.message, mod.PRODUCTION_LOCK_MESSAGES.status);
  const unite = productions({ productions: [changeRow({ status: "planned", demand_responses: [{ status: "proposed" }] })] });
  assert.equal((await unite.svc.update(PROD, productionInput({ status: "planned", unit: "sac" }))).error.message, mod.PRODUCTION_LOCK_MESSAGES.unit);
  const privee = productions({ productions: [changeRow({ campaigns: [engagedCampaign] })] });
  assert.equal((await privee.svc.setVisibility(PROD, false)).error.message, mod.PRODUCTION_LOCK_MESSAGES.visibility);
  const archivage = productions({ productions: [changeRow({ campaigns: [engagedCampaign] })] });
  assert.equal((await archivage.svc.archive(PROD)).error.message, mod.PRODUCTION_LOCK_MESSAGES.status);
  for (const x of [engagee, unite, privee, archivage]) assert.deepEqual(writeOps(x.f), []);
  // Campagne close (date limite passée) : la production n'est plus engagée.
  const close = productions({ productions: [changeRow({ campaigns: [{ ...engagedCampaign, campaign_destinations: [{ order_deadline_date: inDays(-2) }] }] }), ok([{ id: PROD }])] });
  assert.equal((await close.svc.setVisibility(PROD, false)).data.message, "Production passée en mode privé (invisible publiquement).");
});

test("statut, archivage : messages ; aucune ligne modifiée = introuvable ; refus de la base traduits comme le Web", async () => {
  const s = productions({ productions: [changeRow({ status: "growing" }), ok([{ id: PROD }])] });
  assert.equal((await s.svc.setStatus(PROD, "harvested")).data.message, "Statut passé à « Récoltée » avec succès.");
  const a = productions({ productions: [changeRow(), ok([{ id: PROD }])] });
  assert.equal((await a.svc.archive(PROD)).data.message, "Production archivée et retirée du flux public avec succès. L'historique des commandes reste intact.");
  assert.deepEqual(opsOf(a.f, "productions", 1).find((o) => o[0] === "update")[1].status, "cancelled");
  const aucune = productions({ productions: [changeRow({ status: "growing" }), ok([])] });
  assert.equal((await aucune.svc.setStatus(PROD, "harvested")).error.message, "Production introuvable ou vous n'avez pas l'autorisation de la modifier.");
  const absente = productions({ productions: [nobody] });
  assert.equal((await absente.svc.setStatus(PROD, "harvested")).error.code, "NOT_FOUND");
  const garde = productions({ productions: [changeRow({ status: "growing" }), err("P0001", "Refus rédigé par la garde 032.")] });
  assert.equal((await garde.svc.setStatus(PROD, "harvested")).error.message, "Refus rédigé par la garde 032.");
  const invalide = productions({});
  assert.equal((await invalide.svc.setStatus(PROD, "inconnu")).error.message, "Statut de production invalide.");
  assert.equal(invalide.f.calls.length, 0);
});

test("suppression : refusée dès qu'un engagement existe (dans l'ordre du Web), sinon supprimée pour la seule société", async () => {
  const exists = ok({ id: PROD, title: "Récolte" });
  const zero = ok(null, { count: 0 });
  const campagnes = productions({ productions: [exists], campaigns: [ok(null, { count: 1 })] });
  assert.match((await campagnes.svc.remove(PROD)).error.message, /^Impossible de supprimer cette production : 1 offre\(s\) commerciale\(s\)/);
  const reservations = productions({ productions: [exists], campaigns: [zero], orders: [zero], demands: [zero], demand_responses: [zero], stock_reservations: [ok(null, { count: 3 })] });
  assert.equal((await reservations.svc.remove(PROD)).error.message, "Impossible de supprimer cette production : des réservations de stock y sont actives.");
  const illisible = productions({ productions: [exists], campaigns: [zero], orders: [err("XX000")] });
  assert.equal((await illisible.svc.remove(PROD)).ok, false);
  for (const x of [campagnes, reservations, illisible]) assert.deepEqual(writeOps(x.f), []);
  const libre = productions({ productions: [exists, ok(null)], campaigns: [zero], orders: [zero], demands: [zero], demand_responses: [zero], stock_reservations: [zero] });
  assert.equal((await libre.svc.remove(PROD)).data.message, "Production supprimée avec succès.");
  assert.deepEqual(opsOf(libre.f, "productions", 1).filter((o) => o[0] === "delete" || o[0] === "eq"), [["delete"], ["eq", "id", PROD], ["eq", "company_id", COMPANY]]);
  const fk = productions({ productions: [exists, err("23503")], campaigns: [zero], orders: [zero], demands: [zero], demand_responses: [zero], stock_reservations: [zero] });
  assert.equal((await fk.svc.remove(PROD)).error.message, "Cette production est liée à d'autres enregistrements (campagnes, commandes ou propositions) : l'opération est impossible.");
});

test("verrou G2 : sur le téléphone, aucune écriture du catalogue ni des productions ne part", async () => {
  const f = fakeDb({ auth: { getSession: session }, responses: {
    company_members: Array(8).fill(member),
    company_products: [nobody, ok({ id: CP, product_id: PRODUCT, is_active: true, image_url: "x" }), ok({ id: CP })],
    productions: [changeRow({ status: "growing" }), changeRow(), ok({ id: PROD })],
    campaigns: [ok(null, { count: 0 })], orders: [ok(null, { count: 0 })], demands: [ok(null, { count: 0 })], demand_responses: [ok(null, { count: 0 })], stock_reservations: [ok(null, { count: 0 })],
  } });
  const db = gate.createWriteGatedClient(f.client, gate.G2_WRITE_POLICY);
  const prd = mod.createSupabaseCompanyProductService(db);
  const prod = mod.createSupabaseCompanyProductionService(db);
  const results = [
    await prd.associate({ productId: PRODUCT, customName: null, description: null, unit: "tonne" }),
    await prod.create(productionInput()),
    await prd.createCustom({ name: "Sorgho", category: "Céréales", defaultUnit: "tonne", productDescription: null, customName: null, companyDescription: null }),
    await prod.setStatus(PROD, "harvested"),
    await prod.archive(PROD),
    await prod.remove(PROD),
  ];
  for (const r of results) assert.equal(r.error.code, "NOT_CONNECTED", JSON.stringify(r));
  assert.deepEqual(writeOps(f), [], "rien n'est transmis au client réel");
  assert.equal(f.calls.some((c) => c.key === "rpc:create_custom_product_and_associate"), false);
});
