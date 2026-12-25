/**
 * Configuration Expo des deux applications (P6.2). La partie commune vient d'app.json ; l'identité,
 * les contrôles et les images viennent de config/appVariants.ts, selon `APP_VARIANT`.
 * En JavaScript : Node l'exécute directement, sans types de Node ajoutés au projet mobile.
 */
const { existsSync } = require("node:fs");
const { join } = require("node:path");

const { buildAppConfig } = require("./config/appVariants.ts");

module.exports = ({ config }) => buildAppConfig(config, process.env, (path) => existsSync(join(__dirname, path)));
