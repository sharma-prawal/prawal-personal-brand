// Writes a static HTML file for every known route, so a direct visit shows the
// page before JavaScript loads and Vercel can 404 everything else.
//
// Runs after `vite build` (client, into dist/) and `vite build --ssr`
// (src/entry-server.jsx, into dist-ssr/). For unknown URLs Vercel serves
// dist/404.html with a 404 status and the app renders the recovery screen.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { responsiveSrcSet } from "../src/data/imageMetadata.js";
import {
  desktopPortraitMedia, desktopPortraitSizes, mobilePortraitMedia, mobilePortraitSizes, mobilePortraitSrcSet, profilePortrait
} from "../src/data/mediaAssets.js";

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
const { render, prerenderRoutes, homeStructuredData, pageStructuredData, pageLastModified, NOT_FOUND_TITLE, SITE_URL: siteUrl } = await import(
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

const pageUrl = (path) => (path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`);

const portraitPreloads = [
  [mobilePortraitMedia, mobilePortraitSizes, mobilePortraitSrcSet],
  [desktopPortraitMedia, desktopPortraitSizes, responsiveSrcSet(profilePortrait.src)]
].map(([media, sizes, srcset]) =>
  `<link rel="preload" as="image" type="image/webp" media="${escapeHtml(media)}" imagesrcset="${escapeHtml(srcset)}" imagesizes="${sizes}" fetchpriority="high" />`
);

const notFound = replaceOnce(
  template.replace(/\s*<meta\s+name="description"[^>]*>/, "")
    .replace(/\s*<meta (?:property="og:|name="twitter:)[^>]*>/g, ""),
  /<title>[^<]*<\/title>/,
  () => `<title>${escapeHtml(NOT_FOUND_TITLE)}</title>\n    <meta name="robots" content="noindex" />`,
  "<title>"
);
writeFileSync(join(distDir, "404.html"), replaceOnce(
  notFound,
  '<div id="root"></div>',
  '<div id="root"></div>\n    <noscript><main><h1>Page not found</h1><p><a href="/">Back to Home</a></p></main></noscript>',
  "empty #root"
));

for (const route of routes) {
  const { path, title, description } = route;
  if (seen.has(path)) throw new Error(`prerender: duplicate route ${path}`);
  seen.add(path);

  const appHtml = await render(path);
  const url = pageUrl(path);
  const structuredData = `\n    ${jsonLd(path === "/" ? homeStructuredData() : pageStructuredData(route))}`;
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
  if (path === "/") {
    // React doesn't add a preload for <picture>. Discover the matching crop
    // in the head while the browser is still reading the initial response.
    html = replaceOnce(html, /<script type="module"[^>]*><\/script>/,
      (entry) => `${portraitPreloads.join("\n    ")}\n    ${entry}`, "client entry");
  }
  html = replaceOnce(html, "</head>", () => `  ${fontPreloads.join("\n    ")}\n  </head>`, "</head>");
  html = replaceOnce(html, '<div id="root"></div>', () => `<div id="root">${appHtml}</div>`, "empty #root");

  const file = path === "/" ? join(distDir, "index.html") : join(distDir, path.slice(1), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// The standalone HTML documents carry their own canonicals in public/.
const standalonePages = ["/ai-engineering-leadership-framework.html", "/prawal-sharma-executive-profile.html"];
const indexablePaths = [...routes.map(({ path }) => path), ...standalonePages];
for (const [path, date] of Object.entries(pageLastModified)) {
  if (!indexablePaths.includes(path) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error(`prerender: invalid sitemap lastmod entry for ${path}: ${date}`);
  }
}
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...indexablePaths.map((path) => {
    const lastmod = pageLastModified[path];
    return `  <url><loc>${escapeHtml(pageUrl(path))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`;
  }),
  "</urlset>",
  ""
].join("\n");
writeFileSync(join(distDir, "sitemap.xml"), sitemap);

rmSync(ssrDir, { recursive: true, force: true });
console.log(`prerender: wrote ${routes.length} pages and sitemap.xml`);
