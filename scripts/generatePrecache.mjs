import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const NEXT_STATIC_DIR = path.join(ROOT_DIR, '.next', 'static');
const PUBLIC_ICONS_DIR = path.join(ROOT_DIR, 'public', 'icons');
const PUBLIC_PACKS_DIR = path.join(ROOT_DIR, 'public', 'packs');
const PUBLIC_AI_WASM_DIR = path.join(ROOT_DIR, 'public', 'ai', 'wasm');
const PUBLIC_AI_MODELS_DIR = path.join(ROOT_DIR, 'public', 'ai', 'models');
const OUTPUT_FILE = path.join(ROOT_DIR, 'public', 'sw-precache.json');

const CORE_URLS = [
  '/',
  '/manifest.webmanifest',
  '/models/anatomy.glb',
  '/models/mannequin-female.glb',
  '/draco/draco_decoder.js',
  '/draco/draco_decoder.wasm',
  '/draco/draco_wasm_wrapper.js',
];

const OPTIONAL_MODEL_URLS = [
  '/models/mannequin-2.glb',
  '/models/mannequin-3.glb',
  '/models/skeleton-rig.glb',
  '/models/z-anatomy-unified.glb',
];

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

if (!fs.existsSync(NEXT_STATIC_DIR)) {
  throw new Error(
    `.next/static directory not found at ${NEXT_STATIC_DIR}. Run next build first.`
  );
}

const urlSet = new Set(CORE_URLS);
const hash = crypto.createHash('sha256');

const iconFiles = walkFiles(PUBLIC_ICONS_DIR).filter((file) =>
  file.endsWith('.png')
);
for (const absPath of iconFiles) {
  const rel = path.relative(path.join(ROOT_DIR, 'public'), absPath);
  const url = '/' + rel.split(path.sep).join('/');
  urlSet.add(url);
}

const codexCarnisChunkUrls = new Set();
const nextStaticFiles = walkFiles(NEXT_STATIC_DIR).filter(
  (file) => !file.endsWith('.map')
);
for (const absPath of nextStaticFiles) {
  const rel = path.relative(NEXT_STATIC_DIR, absPath);
  const posixRel = rel.split(path.sep).join('/');
  const url = '/_next/static/' + rel.split(path.sep).map(encodeURIComponent).join('/');
  if (posixRel.startsWith('chunks/app/codex-carnis/')) {
    codexCarnisChunkUrls.add(url);
    continue;
  }
  if (
    posixRel.startsWith('chunks/app/poses/') ||
    posixRel.startsWith('chunks/app/hands/') ||
    posixRel.startsWith('chunks/app/gesture-timer/') ||
    posixRel.startsWith('chunks/app/anatomy-school/')
  ) {
    continue;
  }
  urlSet.add(url);
}

const urls = Array.from(urlSet).sort();
const optionalModelUrls = OPTIONAL_MODEL_URLS.filter((url) =>
  fs.existsSync(path.join(ROOT_DIR, 'public', url.replace(/^\//, '')))
);

const optionalPackUrlSet = new Set(['/codex-carnis', ...codexCarnisChunkUrls]);
for (const absPath of walkFiles(PUBLIC_PACKS_DIR).filter((file) =>
  /\.(json|webp|png|svg|jpg|jpeg)$/i.test(file)
)) {
  const rel = path.relative(path.join(ROOT_DIR, 'public'), absPath);
  const url = '/' + rel.split(path.sep).join('/');
  optionalPackUrlSet.add(url);
  const stat = fs.statSync(absPath);
  hash.update(`${url}:${stat.size}:`);
  hash.update(fs.readFileSync(absPath));
  hash.update('\n');
}
const optionalPackUrls = Array.from(optionalPackUrlSet).sort();

const aiAssetUrlSet = new Set();
for (const absPath of [
  ...walkFiles(PUBLIC_AI_WASM_DIR),
  ...walkFiles(PUBLIC_AI_MODELS_DIR),
]) {
  const rel = path.relative(path.join(ROOT_DIR, 'public'), absPath);
  const url = '/' + rel.split(path.sep).join('/');
  aiAssetUrlSet.add(url);
}
const aiAssetUrls = Array.from(aiAssetUrlSet).sort();

for (const url of urls) {
  hash.update(url);
  hash.update('\n');
}
for (const url of optionalPackUrls) {
  hash.update(url);
  hash.update('\n');
}

const allModelUrls = Array.from(
  new Set([
    '/models/anatomy.glb',
    '/models/mannequin-female.glb',
    ...optionalModelUrls,
  ])
);
for (const modelUrl of allModelUrls) {
  const modelFile = path.join(ROOT_DIR, 'public', modelUrl.replace(/^\//, ''));
  if (fs.existsSync(modelFile)) {
    const stat = fs.statSync(modelFile);
    hash.update(`${modelUrl}:${stat.size}:`);
    hash.update(fs.readFileSync(modelFile));
    hash.update('\n');
  }
}

const buildIdPath = path.join(ROOT_DIR, '.next', 'BUILD_ID');
if (fs.existsSync(buildIdPath)) {
  hash.update(fs.readFileSync(buildIdPath, 'utf8'));
}

const version = hash.digest('hex').slice(0, 12);
const manifest = {
  version,
  generatedAt: new Date().toISOString(),
  urls,
  optionalModelUrls,
  optionalPackUrls,
  aiAssetUrls,
};

fs.writeFileSync(OUTPUT_FILE, JSON.stringify(manifest, null, 2) + '\n');
console.log(
  `Generated public/sw-precache.json (version=${version}, ${urls.length} core URLs, ${optionalModelUrls.length} optional models, ${optionalPackUrls.length} optional pack URLs, ${aiAssetUrls.length} lazy AI assets)`
);
