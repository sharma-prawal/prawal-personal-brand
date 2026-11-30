// Writes a static HTML file for every known route, so a direct visit shows the
// page before JavaScript loads and Vercel can 404 everything else.
//
// Runs after `vite build` (client, into dist/) and `vite build --ssr`
// (src/entry-server.jsx, into dist-ssr/). dist/404.html is left as the empty
// app shell: it is served for unknown URLs, where the app renders its own
// "Page not found" screen.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const ssrDir = join(root, "dist-ssr");
const template = readFileSync(join(distDir, "index.html"), "utf8");

// The CSP in vercel.json allows inline scripts by hash. Editing one (the
// colour-scheme bootstrap in index.html) changes its hash, and browsers would
// then refuse it once the policy is enforced. Fail the build instead.
const csp = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"))
  .headers.flatMap(({ headers }) => headers)
  .filter(({ key }) => /^content-security-policy/i.test(key))
  .map(({ value }) => value)
  .join(" ");
for (const [, attrs, body] of template.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (/\bsrc=/.test(attrs) || /application\/ld\+json/.test(attrs)) continue;
  const hash = `'sha256-${createHash("sha256").update(body).digest("base64")}'`;
  if (!csp.includes(hash)) {
    throw new Error(`prerender: an inline script in index.html changed. Put ${hash} in script-src in vercel.json (and remove the old hash).`);
  }
}
const { render, prerenderRoutes, homeStructuredData, SITE_URL: siteUrl } = await import(
  pathToFileURL(join(ssrDir, "entry-server.js")).href
);

const escapeHtml = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function replaceOnce(html, pattern, replacement, label) {
  const found = typeof pattern === "string" ? html.includes(pattern) : pattern.test(html);
  if (!found) throw new Error(`prerender: index.html has no ${label}`);
  return html.replace(pattern, replacement);
}

const routes = prerenderRoutes();
const seen = new Set();

// JSON-LD can't be HTML-escaped; escaping "<" keeps a value from closing the tag.
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

// Preload the two fonts every page's first screen uses (body text and the
// serif headline), so text does not wait for the stylesheet to be parsed.
// Vite fingerprints their file names, so find them in the build.
const assetFiles = readdirSync(join(distDir, "assets"));
const fontPreloads = [/^newsreader-latin-opsz-normal-[\w-]+\.woff2$/, /^ibm-plex-sans-latin-400-normal-[\w-]+\.woff2$/].map((pattern) => {
  const file = assetFiles.find((name) => pattern.test(name));
  if (!file) throw new Error(`prerender: no font file in dist/assets matches ${pattern}`);
  return `<link rel="preload" as="font" type="font/woff2" href="/assets/${file}" crossorigin />`;
});

// The homepage portrait is its largest first-screen element. Preload the same
// WebP copy the <img> will choose (sizes as in HERO_PORTRAIT_SIZES,
// src/pages/ExecutivePage.jsx); other pages do not show it.
const heroPreload = [
  '<link rel="preload" as="image" type="image/webp" fetchpriority="high"',
  '  href="/thumbs/media/profile/portrait-1400.jpg.webp"',
  '  imagesrcset="/thumbs/media/profile/portrait-1400.jpg.webp 480w, /thumbs/media/profile/portrait-1400.jpg.1200.webp 1200w"',
  '  imagesizes="(max-width: 760px) 100vw, 36vw" />'
].join("\n    ");

const pageUrl = (path) => (path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`);

for (const { path, title, description } of routes) {
  if (seen.has(path)) throw new Error(`prerender: duplicate route ${path}`);
  seen.add(path);

  const appHtml = await render(path);
  const url = pageUrl(path);
  const structuredData = path === "/" ? `\n    ${jsonLd(homeStructuredData())}` : "";
  let html = template;
  html = replaceOnce(
    html,
    /<title>[^<]*<\/title>/,
    () => `<title>${escapeHtml(title)}</title>\n    <link rel="canonical" href="${url}" />${structuredData}`,
    "<title>"
  );
  html = replaceOnce(html, /(<meta\s+name="description"\s+content=")[^"]*"/, (_, start) => `${start}${escapeHtml(description)}"`, "meta description");
  html = replaceOnce(html, /(<meta property="og:url" content=")[^"]*"/, (_, start) => `${start}${url}"`, "og:url");
  // Link previews (LinkedIn, Slack, X) read these, not <title>: without them a
  // case study previews as the homepage. The homepage keeps the social copy
  // written for it in index.html.
  for (const [attr, name, value] of path === "/" ? [] : [
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["name", "twitter:title", title],
    ["name", "twitter:description", description]
  ]) {
    html = replaceOnce(html, new RegExp(`(<meta ${attr}="${name}" content=")[^"]*"`), (_, start) => `${start}${escapeHtml(value)}"`, name);
  }
  const preloads = [...fontPreloads, ...(path === "/" ? [heroPreload] : [])];
  html = replaceOnce(html, "</head>", () => `  ${preloads.join("\n    ")}\n  </head>`, "</head>");
  html = replaceOnce(html, '<div id="root"></div>', () => `<div id="root">${appHtml}</div>`, "empty #root");

  const file = path === "/" ? join(distDir, "index.html") : join(distDir, path.slice(1), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// Every pre-rendered page is a canonical URL, so the sitemap is the same list,
// plus the standalone framework page in public/ (it has its own canonical).
const standalonePages = ["/ai-engineering-leadership-framework.html"];
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...routes.map(({ path }) => path), ...standalonePages].map((path) => `  <url><loc>${escapeHtml(pageUrl(path))}</loc></url>`),
  "</urlset>",
  ""
].join("\n");
writeFileSync(join(distDir, "sitemap.xml"), sitemap);

rmSync(ssrDir, { recursive: true, force: true });
console.log(`prerender: wrote ${routes.length} pages and sitemap.xml`);
