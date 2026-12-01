// Build-time renderer. `npm run build` compiles this with `vite build --ssr`,
// then scripts/prerender.mjs calls render() once per route and writes each
// result into its own static HTML file. It never runs in the browser.
import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App, { preloadAllRoutes } from "./App.jsx";

import { profile } from "./data/profile.js";
import { profilePortrait } from "./data/mediaAssets.js";
import { DEFAULT_DESCRIPTION, SITE_TITLE_SUFFIX, SITE_URL } from "./data/routes.js";

export { NOT_FOUND_TITLE, pageLastModified, prerenderRoutes, SITE_URL } from "./data/routes.js";

/** JSON-LD for the homepage, the person it profiles and the site it belongs to. */
export function homeStructuredData() {
  const url = `${SITE_URL}/`;
  const personId = `${url}#person`;
  const websiteId = `${url}#website`;
  const current = profile.experience[0];
  const person = {
    "@type": "Person",
    "@id": personId,
    name: profile.name,
    url,
    image: `${SITE_URL}${profilePortrait.src}`,
    jobTitle: current?.roles?.[0]?.title,
    worksFor: current?.company ? { "@type": "Organization", name: current.company } : undefined,
    address: { "@type": "PostalAddress", addressLocality: "Delhi", addressCountry: "IN" },
    description: profile.summary,
    sameAs: [profile.contact.linkedin, profile.contact.github, profile.contact.credly, profile.contact.hackerrank].filter(Boolean)
  };
  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    url,
    name: profile.name,
    description: DEFAULT_DESCRIPTION,
    inLanguage: "en",
    author: { "@id": personId }
  };
  const profilePage = {
    "@type": "ProfilePage",
    "@id": `${url}#profile-page`,
    url,
    name: profile.name,
    description: DEFAULT_DESCRIPTION,
    inLanguage: "en",
    isPartOf: { "@id": websiteId },
    mainEntity: { "@id": personId }
  };
  return { "@context": "https://schema.org", "@graph": [profilePage, person, website] };
}

/**
 * JSON-LD for every other page: a breadcrumb trail back to the homepage and,
 * for a case study, the project itself, credited to the site's owner.
 */
export function pageStructuredData({ path, title, description, caseStudy }) {
  const url = `${SITE_URL}${path}`;
  const name = caseStudy?.name || title.replace(SITE_TITLE_SUFFIX, "");
  const trail = [{ name: "Home", url: `${SITE_URL}/` }];
  if (caseStudy) trail.push({ name: "Projects", url: `${SITE_URL}/ai-projects` });
  trail.push({ name, url });
  const breadcrumbs = {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: item.url }))
  };
  if (!caseStudy) return { "@context": "https://schema.org", "@graph": [breadcrumbs] };
  const work = {
    "@type": "CreativeWork",
    "@id": `${url}#project`,
    name,
    description,
    url,
    image: caseStudy.image ? `${SITE_URL}${encodeURI(caseStudy.image)}` : undefined,
    inLanguage: "en",
    author: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: profile.name, url: `${SITE_URL}/` }
  };
  return { "@context": "https://schema.org", "@graph": [breadcrumbs, work] };
}

export async function render(url) {
  // With every page module loaded, nothing suspends, so the HTML holds the
  // full page rather than a Suspense fallback.
  await preloadAllRoutes();
  // Same tree as src/main.jsx (minus the browser-only Analytics, which
  // renders nothing), so hydration matches.
  return renderToString(
    <React.StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </React.StrictMode>
  );
}
