#!/usr/bin/env node
/**
 * Downloads remote images referenced in the data file into /public and rewrites the
 * URLs, so they are served from your own domain (no third-party host that can vanish,
 * rate-limit or hotlink-block you).
 *
 *   node scripts/localize-images.mjs --dry-run         # just list what would change
 *   node scripts/localize-images.mjs                    # download + rewrite (postimg.cc)
 *   node scripts/localize-images.mjs --hosts=i.postimg.cc,images.unsplash.com
 *
 * Options: --hosts=a,b   hosts to localize        (default: i.postimg.cc)
 *          --file=PATH   data file to rewrite     (default: src/data/profiles.js)
 *          --out=DIR     destination inside public (default: public/images/projects)
 *
 * Needs Node 18+ (built-in fetch). Review `git diff` before committing.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  })
);

const file   = args.file  || 'src/data/profiles.js';
const outDir = args.out   || 'public/images/projects';
const hosts  = String(args.hosts || 'i.postimg.cc').split(',').map((h) => h.trim()).filter(Boolean);
const dryRun = Boolean(args['dry-run']);

const rel = path.relative('public', outDir);
if (rel.startsWith('..') || path.isAbsolute(rel)) {
  console.error('--out must be inside ./public so the files are served by the site.');
  process.exit(2);
}
const publicPrefix = '/' + rel.split(path.sep).join('/');

const EXT = {
  'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp',
  'image/gif': 'gif', 'image/avif': 'avif', 'image/svg+xml': 'svg',
};

// Don't trust the Content-Type alone: check the file's first bytes too
function looksLikeImage(buf) {
  const head = buf.subarray(0, 16);
  const ascii = (a, b) => head.subarray(a, b).toString('latin1');
  return (
    (head[0] === 0x89 && ascii(1, 4) === 'PNG') ||            // PNG
    (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) || // JPEG
    ascii(0, 4) === 'GIF8' ||                                   // GIF
    (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') ||      // WebP
    ascii(4, 8) === 'ftyp' ||                                   // AVIF / HEIF
    /^\s*(<\?xml|<svg)/i.test(buf.subarray(0, 256).toString('utf8')) // SVG
  );
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const urlRe = new RegExp(`https?://(?:${hosts.map(escapeRe).join('|')})/[^\\s"'\`)<>]+`, 'g');

let source = await readFile(file, 'utf8');
const urls = [...new Set(source.match(urlRe) ?? [])];

if (urls.length === 0) {
  console.log(`No images from ${hosts.join(', ')} found in ${file}. Nothing to do.`);
  process.exit(0);
}

console.log(`${urls.length} image(s) from ${hosts.join(', ')} in ${file}:`);
urls.forEach((u) => console.log('  ' + u));
if (dryRun) {
  console.log('\n(dry run: nothing downloaded or changed)');
  process.exit(0);
}

await mkdir(outDir, { recursive: true });
let failed = 0;

for (const url of urls) {
  try {
    const res = await fetch(url, { redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const ext = EXT[type];
    if (!ext) throw new Error(`not an image (content-type: ${type || 'none'})`);

    const bytes = Buffer.from(await res.arrayBuffer());
    if (!looksLikeImage(bytes)) throw new Error('response body is not an image');

    let base = path.basename(new URL(url).pathname);
    try { base = decodeURIComponent(base); } catch { /* keep as is */ }
    base = base.replace(/\.[a-z0-9]+$/i, '');
    const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'image';
    const hash = createHash('sha1').update(url).digest('hex').slice(0, 8);
    const name = `${slug}-${hash}.${ext}`;

    await writeFile(path.join(outDir, name), bytes);
    source = source.split(url).join(`${publicPrefix}/${name}`);
    console.log(`  ok   ${url}\n       -> ${publicPrefix}/${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL ${url}\n       ${err.message} (left unchanged)`);
  }
}

await writeFile(file, source);
console.log(`\nDone: ${urls.length - failed} localized, ${failed} failed. Review with: git diff ${file}`);
process.exit(failed ? 1 : 0);
