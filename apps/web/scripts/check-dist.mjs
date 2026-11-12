// Checks the built site in dist/. Run after `npm run build -w @beanstalk/web`:
//   node apps/web/scripts/check-dist.mjs
// Exits 1 and lists every problem if any rule is broken.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const JS_BUDGET = 30 * 1024;
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 155;
const AGE_PAGES = 38;
const FORBIDDEN = ['grow taller fast', 'increase your height', 'height growth pills'];
// Numbers that exist only in the Khamis-Roche table. They must never ship to the browser.
const KR_FINGERPRINTS = ['10.2567', '0.087235', '1.23812', '5.13583'];

const problems = [];
const fail = (page, message) => problems.push(`${page}: ${message}`);

if (!existsSync(dist)) {
  console.error('dist/ not found. Build first.');
  process.exit(1);
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : null;
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];

/** dist file for a site path, or null. */
function resolve(urlPath) {
  const clean = decodeURIComponent(urlPath.split('#')[0].split('?')[0]);
  const base = join(dist, clean.split('/').join(sep));
  for (const candidate of [base, join(base, 'index.html'), `${base}.html`]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

const files = walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const titles = new Map();
const pageName = (f) => '/' + relative(dist, f).split(sep).join('/');

for (const file of htmlFiles) {
  const page = pageName(file);
  const html = readFileSync(file, 'utf8');

  // One H1.
  const h1 = (html.match(/<h1\b/gi) ?? []).length;
  if (h1 !== 1) fail(page, `has ${h1} <h1> elements, wants exactly 1`);

  // Title: present, short, unique.
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/gi) ?? [];
  if (titleMatch.length !== 1) fail(page, `has ${titleMatch.length} <title> elements`);
  const title = decode((titleMatch[0] ?? '').replace(/<\/?title>/gi, '').trim());
  if (!title) fail(page, 'empty <title>');
  if ([...title].length > TITLE_MAX) fail(page, `title is ${[...title].length} chars (max ${TITLE_MAX}): "${title}"`);
  if (titles.has(title)) fail(page, `title repeats ${titles.get(title)}: "${title}"`);
  titles.set(title, page);

  // Meta description.
  const descTags = tags(html, 'meta').filter((t) => attr(t, 'name') === 'description');
  const description = descTags[0] ? (attr(descTags[0], 'content') ?? '') : '';
  if (descTags.length !== 1) fail(page, `has ${descTags.length} meta descriptions`);
  else if (!description.trim()) fail(page, 'empty meta description');
  else if ([...description].length > DESCRIPTION_MAX) fail(page, `description is ${[...description].length} chars (max ${DESCRIPTION_MAX})`);

  // Canonical and Open Graph.
  const canon = tags(html, 'link').filter((t) => attr(t, 'rel') === 'canonical');
  if (canon.length !== 1 || !/^https?:\/\//.test(attr(canon[0] ?? '', 'href') ?? '')) fail(page, 'needs exactly one absolute canonical link');
  for (const prop of ['og:title', 'og:description', 'og:url', 'og:type', 'og:image']) {
    if (!tags(html, 'meta').some((t) => attr(t, 'property') === prop && attr(t, 'content'))) fail(page, `missing ${prop}`);
  }

  // JSON-LD parses; Organization and BreadcrumbList everywhere; no ratings or reviews.
  const types = [];
  const ldTexts = [];
  for (const m of html.matchAll(/<script\b[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      types.push(data['@type']);
      ldTexts.push(JSON.stringify(data));
      if (/aggregateRating|"review"|ratingValue|reviewCount/i.test(m[1])) fail(page, 'JSON-LD contains a rating or review');
      if (data['@type'] === 'Person' || /"reviewedBy"/.test(m[1])) fail(page, 'JSON-LD names a person or reviewer');
    } catch (e) {
      fail(page, `JSON-LD does not parse: ${e.message}`);
    }
  }
  for (const need of ['Organization', 'BreadcrumbList']) if (!types.includes(need)) fail(page, `missing ${need} JSON-LD`);
  if (html.includes('data-calc=') && !types.includes('WebApplication')) fail(page, 'calculator page without WebApplication JSON-LD');

  // Wording. Text = visible text, JSON-LD text, title and description.
  const visible = decode(html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '));
  const text = [visible, ...ldTexts, title, description].join(' \n ').replace(/\s+/g, ' ').toLowerCase();
  for (const phrase of FORBIDDEN) if (text.includes(phrase)) fail(page, `forbidden phrase "${phrase}"`);
  for (const m of text.matchAll(/grow taller/g)) {
    const before = text.slice(Math.max(0, m.index - 60), m.index);
    if (!/not|n't|n’t|no |never/.test(before)) fail(page, `"grow taller" without a negation: "...${text.slice(Math.max(0, m.index - 60), m.index + 11)}"`);
  }
  if (/medically reviewed/i.test(visible) && !/class="reviewer"/.test(html)) fail(page, '"medically reviewed" outside the reviewer block');

  // Smart App Banner only with a real app id.
  for (const t of tags(html, 'meta').filter((t) => attr(t, 'name') === 'apple-itunes-app')) {
    if (!/app-id=\d+/.test(attr(t, 'content') ?? '')) fail(page, 'Smart App Banner without an app id');
  }

  // Nothing loaded from other hosts.
  for (const t of [...tags(html, 'script'), ...tags(html, 'img'), ...tags(html, 'iframe')]) {
    const src = attr(t, 'src');
    if (src && /^(https?:)?\/\//.test(src)) fail(page, `loads ${src} from another host`);
  }
  for (const t of tags(html, 'link')) {
    const rel = attr(t, 'rel') ?? '';
    const href = attr(t, 'href') ?? '';
    if (/stylesheet|preload|preconnect|dns-prefetch|modulepreload/.test(rel) && /^(https?:)?\/\//.test(href)) fail(page, `link rel=${rel} to another host: ${href}`);
  }

  // Internal links and assets resolve.
  const refs = [...tags(html, 'a'), ...tags(html, 'link')].map((t) => ({ t, url: attr(t, 'href') }))
    .concat([...tags(html, 'script'), ...tags(html, 'img')].map((t) => ({ t, url: attr(t, 'src') })));
  for (const { t, url } of refs) {
    if (!url || url.startsWith('#') || /^(https?:|mailto:|tel:|data:)/.test(url)) continue;
    if (!url.startsWith('/')) { fail(page, `relative link "${url}" (use a path from the root)`); continue; }
    if (!resolve(url)) fail(page, `broken link ${url}`);
    else if (/^<a\b/i.test(t) && !/\.[a-z0-9]+$/i.test(url.split('#')[0]) && !url.split('#')[0].endsWith('/')) fail(page, `link without trailing slash: ${url}`);
  }
}

// 38 average-height pages.
const agePages = htmlFiles.map(pageName).filter((p) => /^\/average-height\/\d{1,2}-year-old-(boy|girl)\/index\.html$/.test(p));
if (agePages.length !== AGE_PAGES) fail('/average-height/', `found ${agePages.length} age pages, wants ${AGE_PAGES}`);
for (const sexWord of ['boy', 'girl']) {
  for (let age = 2; age <= 20; age++) {
    if (!agePages.includes(`/average-height/${age}-year-old-${sexWord}/index.html`)) fail('/average-height/', `missing ${age}-year-old-${sexWord}`);
  }
}

// Required files.
for (const f of ['robots.txt', 'sitemap-index.xml', '_headers', '404.html', 'favicon.svg', 'og.png', '.well-known/apple-app-site-association', '.well-known/assetlinks.json']) {
  if (!existsSync(join(dist, f))) fail(`/${f}`, 'missing');
}
for (const f of ['.well-known/apple-app-site-association', '.well-known/assetlinks.json']) {
  try { JSON.parse(readFileSync(join(dist, f), 'utf8')); } catch { fail(`/${f}`, 'is not valid JSON'); }
}
const robots = existsSync(join(dist, 'robots.txt')) ? readFileSync(join(dist, 'robots.txt'), 'utf8') : '';
for (const bot of ['OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot']) if (!robots.includes(`User-agent: ${bot}`)) fail('/robots.txt', `does not name ${bot}`);
if (/^Disallow:\s*\S/m.test(robots)) fail('/robots.txt', 'disallows something');
if (!/^Sitemap: https?:\/\/\S+\/sitemap-index\.xml$/m.test(robots)) fail('/robots.txt', 'does not link the sitemap');

// Sitemap lists every indexable page.
const sitemapXml = files.filter((f) => /sitemap-\d+\.xml$/.test(f)).map((f) => readFileSync(f, 'utf8')).join('');
const sitemapCount = (sitemapXml.match(/<loc>/g) ?? []).length;
if (sitemapCount !== htmlFiles.length - 1) fail('/sitemap', `lists ${sitemapCount} URLs, wants ${htmlFiles.length - 1} (every page but 404)`);

// JavaScript: budget for the main calculator page, and nothing that must not ship.
function scriptsFor(pageFile) {
  const html = readFileSync(pageFile, 'utf8');
  const seen = new Set();
  let inline = '';
  const queue = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/application\/ld\+json/i.test(m[1])) continue;
    const src = attr(`<script ${m[1]}>`, 'src');
    if (src) queue.push(src);
    else inline += m[2];
  }
  for (const t of tags(html, 'link')) if (attr(t, 'rel') === 'modulepreload') queue.push(attr(t, 'href'));
  const scan = (code, from) => {
    for (const m of code.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+\.js)["']/g)) {
      queue.push(m[1].startsWith('/') ? m[1] : posix.join(posix.dirname(from), m[1]));
    }
  };
  scan(inline, '/');
  let bytes = inline ? gzipSync(inline).length : 0;
  let code = inline;
  while (queue.length) {
    const url = queue.pop();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const file = resolve(url);
    if (!file) { fail(pageName(pageFile), `script ${url} not found`); continue; }
    const body = readFileSync(file, 'utf8');
    bytes += gzipSync(body).length;
    code += body;
    scan(body, url);
  }
  return { bytes, code, files: [...seen] };
}

const predictor = join(dist, 'height-predictor', 'index.html');
let predictorJs = null;
if (!existsSync(predictor)) fail('/height-predictor/', 'page missing');
else {
  predictorJs = scriptsFor(predictor);
  if (predictorJs.bytes === 0) fail('/height-predictor/', 'has no JavaScript: the calculator cannot work');
  if (predictorJs.bytes >= JS_BUDGET) fail('/height-predictor/', `JavaScript is ${predictorJs.bytes} bytes gzipped (budget ${JS_BUDGET})`);
}
const allJs = files.filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n')
  + htmlFiles.map((f) => scriptsFor(f).code).join('\n');
for (const n of KR_FINGERPRINTS) if (allJs.includes(n)) fail('JavaScript', `contains Khamis-Roche coefficient ${n}: the paid method must not ship to the browser`);
if (/document\.cookie/.test(allJs)) fail('JavaScript', 'touches document.cookie');

if (problems.length) {
  console.error(`check-dist: ${problems.length} problem(s)\n` + problems.map((p) => `  - ${p}`).join('\n'));
  process.exit(1);
}
console.log(`check-dist: OK
  pages: ${htmlFiles.length} (${agePages.length} average-height age pages)
  unique titles: ${titles.size}, longest ${Math.max(...[...titles.keys()].map((t) => [...t].length))} chars
  sitemap URLs: ${sitemapCount}
  /height-predictor/ JavaScript: ${predictorJs.bytes} bytes gzipped (${(predictorJs.bytes / 1024).toFixed(1)} KB of ${JS_BUDGET / 1024} KB) in ${predictorJs.files.length} file(s)`);
