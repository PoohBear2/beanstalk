// Builds the site for a host that serves it under a sub-path (GitHub Pages project site) and copies it
// to its own folder, ready to commit and push.
//   node apps/web/scripts/publish.mjs <origin> <base> <outDir>
//   e.g. node apps/web/scripts/publish.mjs https://poohbear2.github.io /beanstalk-website ~/apps_I_build/beanstalk-website
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [origin, base = '', outArg] = process.argv.slice(2);
if (!origin || !outArg) { console.error('usage: publish.mjs <origin> <base> <outDir>'); process.exit(1); }
const out = outArg.replace(/^~/, homedir());
const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const PLACEHOLDER = 'https://example.com';

execFileSync('npm', ['run', 'build'], { cwd: web, stdio: 'inherit' });

// Empty the folder but keep its git history and anything hand-written at its top level.
mkdirSync(out, { recursive: true });
const KEEP = new Set(['.git', 'README.md', 'CNAME']);
for (const name of readdirSync(out)) if (!KEEP.has(name)) rmSync(join(out, name), { recursive: true, force: true });
cpSync(join(web, 'dist'), out, { recursive: true });
rmSync(join(out, '_headers'), { force: true }); // Cloudflare-only
writeFileSync(join(out, '.nojekyll'), '');       // GitHub Pages must serve the _astro folder

const files = [];
(function walk(dir) { for (const n of readdirSync(dir)) { if (n === '.git') continue; const p = join(dir, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } })(out);
let touched = 0;
for (const f of files) {
  if (!/\.(html|css|js|xml|txt|json|webmanifest)$/.test(f) && !f.endsWith('apple-app-site-association')) continue;
  const before = readFileSync(f, 'utf8');
  let s = before;
  if (base) {
    // root-absolute links in markup and styles gain the sub-path (but never twice, and never protocol-relative ones)
    s = s.replace(/\b(href|src|action|poster)=(["'])\/(?!\/)/g, (m, attr, q) => `${attr}=${q}${base}/`);
    s = s.replace(/url\((["']?)\/(?!\/)/g, (m, q) => `url(${q}${base}/`);
    s = s.replace(/(["'`])\/_astro\//g, (m, q) => `${q}${base}/_astro/`);
    s = s.split(`${base}${base}/`).join(`${base}/`);
  }
  s = s.split(PLACEHOLDER).join(origin + base);
  if (s !== before) { writeFileSync(f, s); touched++; }
}
console.log(`published ${files.length} files to ${out} (${touched} rewritten) for ${origin}${base}/`);
