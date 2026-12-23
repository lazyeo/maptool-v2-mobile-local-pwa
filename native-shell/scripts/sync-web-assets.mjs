import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const shellRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(shellRoot, '..');
const wwwDir = path.join(shellRoot, 'www');

const FILES_TO_COPY = [
  'index.html',
  'app.js',
  'native-bridge.js',
  'style.css',
  'manifest.json',
  'sw.js',
  'default-zones.json',
  'rolleston-addresses.json'
];

const DIRECTORIES_TO_COPY = [
  'assets'
];

async function rimraf(target) {
  await fs.rm(target, { recursive: true, force: true });
}

async function copyFileRelative(relativePath) {
  const source = path.join(repoRoot, relativePath);
  const destination = path.join(wwwDir, relativePath);
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.copyFile(source, destination);
}

async function copyDirectoryRelative(relativePath) {
  const source = path.join(repoRoot, relativePath);
  const destination = path.join(wwwDir, relativePath);
  await fs.cp(source, destination, { recursive: true });
}

async function main() {
  await rimraf(wwwDir);
  await fs.mkdir(wwwDir, { recursive: true });

  for (const relativePath of FILES_TO_COPY) {
    await copyFileRelative(relativePath);
  }

  for (const relativePath of DIRECTORIES_TO_COPY) {
    await copyDirectoryRelative(relativePath);
  }

  console.log(`Synced web assets into ${wwwDir}`);
}

main().catch((error) => {
  console.error('Failed to sync web assets:', error);
  process.exit(1);
});
