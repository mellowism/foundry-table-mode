import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'));
const manifest = JSON.parse(readFileSync('./module.json', 'utf8'));

// Must match the zip name in scripts/build-zip.ps1 and the asset in scripts/release.mjs.
export const ZIP_NAME = 'foundry-table-mode.zip';
const REPO = 'https://github.com/mellowism/foundry-table-mode';

manifest.version = pkg.version;
manifest.esmodules = [`dist/table-mode-v${pkg.version}.js`];
// `manifest` always points at the newest release's module.json (uploaded by the
// release script); `download` is the zip of exactly this version.
manifest.manifest = `${REPO}/releases/latest/download/module.json`;
manifest.download = `${REPO}/releases/download/v${pkg.version}/${ZIP_NAME}`;

writeFileSync('./module.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`✓ module.json synced — version=${pkg.version}, esmodules=${manifest.esmodules[0]}, download=${manifest.download}`);
