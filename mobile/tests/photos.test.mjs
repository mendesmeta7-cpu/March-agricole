// Photos de la Société sur le mobile (lot photos du 2026-12-19, ADR-107) : contrôle des images
// (validateImageUpload du Web), chemin de rangement MP-7a exigé par la 052, envoi dans public-assets,
// verrou des écritures (G2 refuse l'envoi), et emploi par le catalogue, les productions et le logo,
// avec les messages du Web. Double du client (helpers/fakeSupabase.mjs) : aucun réseau.
// Valeurs d'essai seulement (Règle 2).
import "./helpers/aliases.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fakeDb } from "./helpers/fakeSupabase.mjs";

const photo = await import("../src/domain/photo.ts");
const upload = await import("../src/services/supabase/photoUpload.ts");
const gate = await import("../src/services/supabase/writeGate.ts");
const catalog = await import("../src/services/supabase/companyCatalog.ts");
const profile = await import("../src/services/supabase/profile.ts");
const { READ_ONLY_CODE } = await import("../src/services/supabase/errors.ts");

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const readWeb = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8").replace(/\r/g, "");

const USER = "00000000-0000-4000-8000-0000000000a1";
const COMPANY = "00000000-0000-4000-9000-0000000000a1";
const CP = "00000000-0000-4000-b000-0000000000c1";
const PRODUCT = "00000000-0000-4000-b000-0000000000a1";
const PROD = "00000000-0000-4000-b000-0000000000f1";
const session = { data: { session: { user: { id: USER, email: "compte@essai.invalid" } } }, error: null };
const member = { data: { company_id: COMPANY }, error: null };
const nobody = { data: null, error: null };
const ok = (data) => ({ data, error: null });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 2, 3]);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50]);
const GIF = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0, 0, 0, 0, 0]);
const jpeg = (over = {}) => ({ uri: "file:///essai/photo.jpg", bytes: JPEG, mimeType: "image/jpeg", ...over });
const uploadsOf = (f) => f.calls.filter((c) => c.key.startsWith("storage:")).map((c) => ({ bucket: c.key.slice(8), op: c.ops[0] }));

// ─── Contrôle des images ────────────────────────────────────────────────────

test("signatures : JPEG, PNG et WebP reconnus, le reste refusé (copie de detectImageMime du Web)", () => {
  assert.equal(photo.detectImageMime(JPEG), "image/jpeg");
  assert.equal(photo.detectImageMime(PNG), "image/png");
  assert.equal(photo.detectImageMime(WEBP), "image/webp");
  assert.equal(photo.detectImageMime(GIF), null);
  assert.equal(photo.detectImageMime(new Uint8Array([0xff, 0xd8])), null, "trop court");
  assert.equal(photo.MAX_IMAGE_BYTES, 5 * 1024 * 1024);
  assert.deepEqual({ ...photo.IMAGE_MIME_EXTENSIONS }, { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" });
  // Mêmes octets que le Web (detectImageMime de src/lib/actions/products.ts et productions.ts).
  const web = readWeb("src/lib/actions/products.ts");
  assert.match(web, /function detectImageMime/);
  for (const fragment of ["0xff", "0xd8", "0x89", "0x50", "0x4e", "0x47", "0x57", "0x45", "0x42"]) assert.ok(web.toLowerCase().includes(fragment), fragment);
});

test("checkPhoto : taille, type déclaré, signature ; messages du Web, logo compris", () => {
  const M = photo.PHOTO_MESSAGES;
  assert.deepEqual(photo.checkPhoto(jpeg(), M.customPhotoTooLarge), { ok: true, ext: "jpg", contentType: "image/jpeg" });
  assert.deepEqual(photo.checkPhoto(jpeg({ bytes: PNG, mimeType: "image/png" }), "x"), { ok: true, ext: "png", contentType: "image/png" });
  assert.deepEqual(photo.checkPhoto(jpeg({ bytes: WEBP, mimeType: null }), "x"), { ok: true, ext: "webp", contentType: "image/webp" }, "type absent : celui de la signature");
  assert.deepEqual(photo.checkPhoto(jpeg({ mimeType: "IMAGE/JPG" }), "x"), { ok: true, ext: "jpg", contentType: "image/jpeg" }, "« image/jpg » normalisé");
  const big = new Uint8Array(photo.MAX_IMAGE_BYTES + 1);
  big.set(JPEG);
  assert.deepEqual(photo.checkPhoto(jpeg({ bytes: big }), M.productionPhotoTooLarge), { ok: false, error: M.productionPhotoTooLarge });
  assert.deepEqual(photo.checkPhoto(jpeg({ bytes: GIF, mimeType: "image/gif" }), "x"), { ok: false, error: M.unsupported });
  assert.deepEqual(photo.checkPhoto(jpeg({ bytes: GIF, mimeType: "image/gif" }), "x", "logo"), { ok: false, error: M.logoUnsupported });
  assert.deepEqual(photo.checkPhoto(jpeg({ bytes: PNG }), "x"), { ok: false, error: M.invalid }, "type déclaré contredit par la signature");
  assert.deepEqual(photo.checkPhoto(jpeg({ bytes: GIF, mimeType: null }), "x"), { ok: false, error: M.invalid });
});

test("messages des photos : ceux du Web, mot pour mot (hors message propre au mobile)", () => {
  const web = [
    "src/lib/actions/products.ts",
    "src/lib/actions/productions.ts",
    "src/lib/actions/company.ts",
  ]
    .map(readWeb)
    .join("\n");
  for (const [key, value] of Object.entries(photo.PHOTO_MESSAGES)) {
    if (key === "pickFailed") continue;
    assert.ok(web.includes(value), `${key} : ${value}`);
  }
});

test("base64, identifiant aléatoire et chemin de rangement MP-7a", () => {
  assert.deepEqual([...photo.base64ToBytes("/9j/4AAQ")], [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  assert.deepEqual([...photo.base64ToBytes("data:image/png;base64,iVBORw0KGgo=")], [...PNG.subarray(0, 8)]);
  assert.deepEqual([...photo.base64ToBytes("TWE=")], [0x4d, 0x61]);
  for (const bad of ["T", "TW=E", "@@@@", "TWE*"]) assert.equal(photo.base64ToBytes(bad), null, bad);
  const id = photo.uuidV4FromBytes(new Uint8Array(16).fill(0xff));
  assert.match(id, UUID);
  assert.throws(() => photo.uuidV4FromBytes(new Uint8Array(8)));
  assert.equal(photo.photoPath("logos", COMPANY, id, "png"), `logos/${COMPANY}/${id}.png`);
});

// ─── Envoi et verrou ────────────────────────────────────────────────────────

test("envoi : chemin {dossier}/{société}/{uuid}.{ext}, sans écrasement, adresse publique renvoyée", async () => {
  const f = fakeDb({ responses: { "storage:public-assets": [{ data: { path: "x" }, error: null }] } });
  const r = await upload.uploadCompanyPhoto(f.client, {
    folder: "productions",
    companyId: COMPANY,
    photo: jpeg(),
    sizeMessage: photo.PHOTO_MESSAGES.productionPhotoTooLarge,
    failMessage: photo.PHOTO_MESSAGES.productionUploadFailed,
  });
  assert.equal(r.ok, true, JSON.stringify(r));
  const [sent] = uploadsOf(f);
  assert.equal(sent.bucket, "public-assets");
  const [op, path, size, options] = sent.op;
  assert.equal(op, "upload");
  assert.match(path, new RegExp(`^productions/${COMPANY}/[0-9a-f-]{36}\\.jpg$`));
  assert.match(path.split("/")[2].slice(0, 36), UUID);
  assert.equal(size, JPEG.byteLength, "corps exactement dimensionné");
  assert.deepEqual(options, { contentType: "image/jpeg", cacheControl: "3600", upsert: false });
  assert.equal(r.data, `https://essai.invalid/storage/v1/object/public/public-assets/${path}`);
});

test("envoi : photo refusée avant tout réseau ; refus du stockage → message du formulaire", async () => {
  const f = fakeDb({ responses: { "storage:public-assets": [{ data: null, error: { message: "new row violates row-level security policy", statusCode: "403" } }] } });
  const req = (over) => ({ folder: "logos", companyId: COMPANY, photo: jpeg(), sizeMessage: "taille", failMessage: photo.PHOTO_MESSAGES.logoUploadFailed, kind: "logo", ...over });
  assert.deepEqual(await upload.uploadCompanyPhoto(f.client, req({ photo: jpeg({ bytes: GIF, mimeType: "image/gif" }) })), {
    ok: false,
    error: { code: "VALIDATION", message: photo.PHOTO_MESSAGES.logoUnsupported },
  });
  assert.equal(uploadsOf(f).length, 0);
  assert.deepEqual(await upload.uploadCompanyPhoto(f.client, req()), { ok: false, error: { code: "VALIDATION", message: photo.PHOTO_MESSAGES.logoUploadFailed } });
});

test("verrou : G2 refuse l'envoi sans réseau (« non connecté ») ; la recette essai n'ouvre que public-assets", async () => {
  const f = fakeDb({ responses: { "storage:public-assets": [{ data: { path: "x" }, error: null }] } });
  const g2 = gate.createWriteGatedClient(f.client, gate.G2_WRITE_POLICY);
  const r = await upload.uploadCompanyPhoto(g2, { folder: "logos", companyId: COMPANY, photo: jpeg(), sizeMessage: "t", failMessage: "f", kind: "logo" });
  assert.equal(r.ok, false);
  assert.equal(r.error.code, "NOT_CONNECTED");
  assert.equal(uploadsOf(f).length, 0, "rien n'a atteint le stockage");
  // L'adresse publique (calcul local) reste lisible sous G2.
  assert.match(g2.storage.from("public-assets").getPublicUrl("logos/x.png").data.publicUrl, /public-assets\/logos\/x\.png$/);

  assert.deepEqual({ ...gate.RECETTE_ESSAI_WRITE_POLICY.storage }, { "public-assets": ["upload"] });
  assert.equal(gate.G2_WRITE_POLICY.storage, undefined);
  assert.equal(gate.G3_1_WRITE_POLICY.storage, undefined);
  const recette = gate.createWriteGatedClient(f.client, gate.RECETTE_ESSAI_WRITE_POLICY);
  assert.equal((await recette.storage.from("autre-compartiment").upload("a/b.jpg", new ArrayBuffer(1), {})).error.code, READ_ONLY_CODE);
  assert.equal((await recette.storage.from("public-assets").upload("logos/x.jpg", new ArrayBuffer(1), {})).error, null);
  // Seuls les services de la Société envoient des photos, et seulement dans public-assets.
  const services = ["companyCatalog.ts", "profile.ts", "photoUpload.ts"].map((n) => read(`../src/services/supabase/${n}`)).join("\n");
  assert.deepEqual([...services.matchAll(/storage\.from\(([^)]+)\)/g)].map((m) => m[1]), ["PHOTO_BUCKET"]);
  assert.equal(upload.PHOTO_BUCKET, "public-assets");
});

// ─── Catalogue et productions ───────────────────────────────────────────────

const withStorage = (responses) => ({ "storage:public-assets": [{ data: { path: "x" }, error: null }], company_members: [member], ...responses });
const products = (responses) => {
  const f = fakeDb({ auth: { getSession: session }, responses: withStorage(responses) });
  return { f, svc: catalog.createSupabaseCompanyProductService(f.client) };
};
const productions = (responses) => {
  const f = fakeDb({ auth: { getSession: session }, responses: withStorage(responses) });
  return { f, svc: catalog.createSupabaseCompanyProductionService(f.client) };
};
const writeOf = (f, key, op) => f.calls.filter((c) => c.key === key).flatMap((c) => c.ops).find((o) => o[0] === op)?.[1];
const productionInput = (over = {}) => ({
  companyProductId: CP, title: "Récolte d'essai", description: null, expectedQuantity: 40, unit: "tonne",
  plantingStartMonth: 3, plantingEndMonth: 5, harvestStartMonth: 7, harvestEndMonth: 8,
  locationName: "Site d'essai", status: "planned", isPublic: true, ...over,
});

test("association avec photo : envoi dans company-products/{société}, adresse dans image_url ; doublon refusé avant l'envoi", async () => {
  const input = { productId: PRODUCT, customName: null, description: null, unit: "tonne", photo: jpeg() };
  const neuf = products({ company_products: [nobody, ok({ id: CP })] });
  assert.equal((await neuf.svc.associate(input)).ok, true);
  const [sent] = uploadsOf(neuf.f);
  assert.match(sent.op[1], new RegExp(`^company-products/${COMPANY}/`));
  assert.equal(writeOf(neuf.f, "company_products", "insert").image_url, `https://essai.invalid/storage/v1/object/public/public-assets/${sent.op[1]}`);

  const archive = products({ company_products: [ok({ id: CP, is_active: false, image_url: "https://essai.invalid/ancienne.jpg" }), ok(null)] });
  assert.equal((await archive.svc.associate(input)).ok, true);
  assert.match(writeOf(archive.f, "company_products", "update").image_url, /company-products/, "réactivation : la nouvelle photo remplace l'ancienne");

  const actif = products({ company_products: [ok({ id: CP, is_active: true })] });
  assert.equal((await actif.svc.associate(input)).error.code, "CONFLICT");
  assert.equal(uploadsOf(actif.f).length, 0, "aucun fichier orphelin");

  const tropGrande = products({ company_products: [nobody] });
  const big = new Uint8Array(photo.MAX_IMAGE_BYTES + 1);
  big.set(JPEG);
  assert.deepEqual((await tropGrande.svc.associate({ ...input, photo: jpeg({ bytes: big }) })).error, { code: "VALIDATION", message: photo.PHOTO_MESSAGES.customPhotoTooLarge });
  assert.equal(writeOf(tropGrande.f, "company_products", "insert"), undefined);
});

test("produit personnalisé avec image : p_image_url ; échec de l'envoi → produit non enregistré (message du Web)", async () => {
  const input = { name: "Sorgho rouge", category: "Céréales", defaultUnit: "tonne", productDescription: null, customName: null, companyDescription: null };
  const avec = products({ "rpc:create_custom_product_and_associate": [ok("id")] });
  assert.equal((await avec.svc.createCustom({ ...input, photo: jpeg({ bytes: PNG, mimeType: "image/png" }) })).ok, true);
  const args = avec.f.calls.find((c) => c.key === "rpc:create_custom_product_and_associate").ops[0][2];
  assert.match(args.p_image_url, new RegExp(`/public-assets/company-products/${COMPANY}/[0-9a-f-]{36}\\.png$`));

  const echec = products({ "storage:public-assets": [{ data: null, error: { message: "refus d'essai", statusCode: "400" } }] });
  assert.deepEqual((await echec.svc.createCustom({ ...input, photo: jpeg() })).error, { code: "VALIDATION", message: photo.PHOTO_MESSAGES.customProductUploadFailed });
  assert.equal(echec.f.calls.some((c) => c.key === "rpc:create_custom_product_and_associate"), false);
});

test("modification d'un produit : nouvelle photo, retrait (image officielle rétablie) ou photo inchangée", async () => {
  const base = { companyProductId: CP, customName: null, description: null, unit: "tonne" };
  const nouvelle = products({ company_products: [ok([{ id: CP }])] });
  assert.equal((await nouvelle.svc.update({ ...base, photo: jpeg(), removePhoto: true })).ok, true);
  assert.match(writeOf(nouvelle.f, "company_products", "update").image_url, /company-products/, "la nouvelle photo l'emporte");
  const retrait = products({ company_products: [ok([{ id: CP }])] });
  assert.equal((await retrait.svc.update({ ...base, removePhoto: true })).ok, true);
  assert.equal(writeOf(retrait.f, "company_products", "update").image_url, null);
  assert.equal(uploadsOf(retrait.f).length, 0);
  const inchangee = products({ company_products: [ok([{ id: CP }])] });
  assert.equal((await inchangee.svc.update(base)).ok, true);
  assert.equal("image_url" in writeOf(inchangee.f, "company_products", "update"), false);
});

test("productions : la photo choisie l'emporte sur l'image du produit ; modification après les verrous seulement", async () => {
  const cree = productions({
    company_products: [ok({ id: CP, product_id: PRODUCT, is_active: true, image_url: "https://essai.invalid/produit.jpg", products: { image_url: null } })],
    productions: [ok({ id: PROD })],
  });
  assert.equal((await cree.svc.create(productionInput({ photo: jpeg() }))).ok, true);
  assert.match(writeOf(cree.f, "productions", "insert").main_image_url, new RegExp(`/public-assets/productions/${COMPANY}/`));

  // Sans image de produit, la photo choisie suffit (le Web l'exige de même).
  const sansImage = productions({
    company_products: [ok({ id: CP, product_id: PRODUCT, is_active: true, image_url: null, products: { image_url: null } })],
    productions: [ok({ id: PROD })],
  });
  assert.equal((await sansImage.svc.create(productionInput({ photo: jpeg() }))).ok, true);
  const refus = productions({ company_products: [ok({ id: CP, product_id: PRODUCT, is_active: true, image_url: null, products: { image_url: null } })] });
  assert.equal((await refus.svc.create(productionInput())).error.message, catalog.PRODUCTION_PHOTO_REQUIRED_MESSAGE);

  const row = { id: PROD, main_image_url: "https://essai.invalid/prod.jpg", status: "planned", product_id: PRODUCT, company_product_id: CP, unit: "tonne", is_public: true, campaigns: [], orders: [], demand_responses: [] };
  const modif = productions({ productions: [ok(row), ok([{ id: PROD }])] });
  assert.equal((await modif.svc.update(PROD, productionInput({ photo: jpeg() }))).ok, true);
  assert.match(writeOf(modif.f, "productions", "update").main_image_url, /\/productions\//);

  const engaged = { ...row, demand_responses: [{ status: "proposed" }] };
  const verrou = productions({ productions: [ok(engaged)] });
  assert.equal((await verrou.svc.update(PROD, productionInput({ unit: "sac", photo: jpeg() }))).error.code, "CONFLICT");
  assert.equal(uploadsOf(verrou.f).length, 0, "verrou avant l'envoi : aucun fichier orphelin");
});

// ─── Logo de la société ─────────────────────────────────────────────────────

const profileFor = (extra = {}) => {
  const f = fakeDb({
    auth: { getSession: session },
    responses: {
      "storage:public-assets": [{ data: { path: "x" }, error: null }],
      company_members: [{ data: { company_id: COMPANY }, error: null }, { data: { company_id: COMPANY, role: "owner" }, error: null }],
      companies: [{ data: [{ id: COMPANY }], error: null }],
      ...extra,
    },
  });
  return { f, svc: profile.createSupabaseProfileService(f.client, { now: () => new Date("2026-12-19T12:00:00.000Z") }) };
};
const profileInput = { name: "Société d'essai", description: "", phone: "", email: "", city: "", address: "" };

test("logo : envoi dans logos/{société}, adresse dans logo_url ; « Supprimer » l'emporte sans rien envoyer", async () => {
  const nouveau = profileFor();
  assert.equal((await nouveau.svc.updateCompanyProfile({ ...profileInput, logo: jpeg({ bytes: PNG, mimeType: "image/png" }) })).ok, true);
  const [sent] = uploadsOf(nouveau.f);
  assert.match(sent.op[1], new RegExp(`^logos/${COMPANY}/[0-9a-f-]{36}\\.png$`));
  const payload = writeOf(nouveau.f, "companies", "update");
  assert.match(payload.logo_url, /\/public-assets\/logos\//);
  // Colonnes permises par le relevé et par la politique de recette.
  const granted = gate.RECETTE_ESSAI_WRITE_POLICY.updateColumns.companies;
  assert.ok(Object.keys(payload).every((k) => granted.includes(k)), Object.keys(payload).join(","));

  const retrait = profileFor();
  assert.equal((await retrait.svc.updateCompanyProfile({ ...profileInput, logo: jpeg(), removeLogo: true })).ok, true);
  assert.equal(writeOf(retrait.f, "companies", "update").logo_url, null);
  assert.equal(uploadsOf(retrait.f).length, 0);

  const inchange = profileFor();
  assert.equal((await inchange.svc.updateCompanyProfile(profileInput)).ok, true);
  assert.equal("logo_url" in writeOf(inchange.f, "companies", "update"), false);

  const refuse = profileFor();
  assert.deepEqual((await refuse.svc.updateCompanyProfile({ ...profileInput, logo: jpeg({ bytes: GIF, mimeType: "image/gif" }) })).error, {
    code: "VALIDATION",
    message: photo.PHOTO_MESSAGES.logoUnsupported,
  });
  assert.equal(writeOf(refuse.f, "companies", "update"), undefined, "rien d'enregistré");
});

// ─── Écran de choix et configuration ────────────────────────────────────────

test("choix de la photo : galerie ou appareil photo, autorisation demandée au geste, rien envoyé par le champ", () => {
  const src = read("../src/components/company/PhotoPickerField.tsx");
  assert.match(src, /from "expo-image-picker"/);
  assert.match(src, /mediaTypes: \["images"\]/);
  assert.match(src, /base64: true/);
  assert.match(src, /quality: 0\.7/);
  assert.match(src, /exif: false/, "aucune donnée de position transmise");
  assert.match(src, /requestCameraPermissionsAsync\(\)/);
  assert.match(src, /Linking\.openSettings\(\)/);
  assert.match(src, /checkPhoto\(photo, sizeMessage, kind\)/);
  assert.ok(!/useEffect/.test(src), "aucune demande d'autorisation à l'affichage");
  assert.ok(!/storage|upload\(|services\./.test(src), "le champ n'envoie rien");
  // Branché dans les quatre écrans de la Société.
  for (const screen of ["../app/company/products/add.tsx", "../app/company/products/edit/[id].tsx", "../src/components/company/ProductionFormView.tsx", "../app/company/profile/edit.tsx"]) {
    assert.match(read(screen), /<PhotoPickerField/, screen);
  }
});

test("dépendances photo, caméra, QR et aléa : versions du SDK 58 ; plugins et textes d'autorisation en français", () => {
  const pkg = JSON.parse(read("../package.json"));
  const bundled = JSON.parse(read("../node_modules/expo/bundledNativeModules.json"));
  // `npx expo install` suit la liste en ligne du SDK : un correctif plus récent que la liste locale
  // d'expo (même 58.0.x) est attendu. Exigé : même série 58.0 et au moins le correctif local.
  const parts = (v) => v.replace(/^[~^]/, "").split(".").map(Number);
  for (const name of ["expo-camera", "expo-image-picker", "expo-crypto"]) {
    const declared = pkg.dependencies[name];
    assert.match(declared, /^~58\.0\.\d+$/, name);
    const installed = parts(JSON.parse(read(`../node_modules/${name}/package.json`)).version);
    const [maj, min, patch] = parts(bundled[name]);
    assert.deepEqual(installed.slice(0, 2), [maj, min], name);
    assert.ok(installed[2] >= patch, name);
    assert.deepEqual(parts(declared), installed, `${name} : version installée = version déclarée`);
  }
  assert.ok(pkg.dependencies["react-native-qrcode-svg"], "rendu du QR de retrait");
  assert.ok(pkg.dependencies["react-native-svg"], "dépendance du rendu du QR");
  const app = JSON.parse(read("../app.json")).expo;
  const plugin = (name) => app.plugins.find((p) => (Array.isArray(p) ? p[0] : p) === name);
  const camera = plugin("expo-camera");
  assert.ok(Array.isArray(camera), "expo-camera configuré");
  assert.match(camera[1].cameraPermission, /QR/);
  assert.equal(camera[1].microphonePermission, false);
  assert.equal(camera[1].recordAudioAndroid, false);
  const picker = plugin("expo-image-picker");
  assert.ok(Array.isArray(picker), "expo-image-picker configuré");
  assert.match(picker[1].photosPermission, /photo/i);
  assert.match(picker[1].cameraPermission, /photo/i);
  assert.equal(picker[1].microphonePermission, false);
});
