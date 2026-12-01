import { aiProjectsWithSlugs, professionalCasesWithSlugs } from "./derived.js";

export const SITE_URL = "https://prawalsharma.in";
export const SITE_TITLE_SUFFIX = " | Prawal Sharma";
export const NOT_FOUND_TITLE = `Page not found${SITE_TITLE_SUFFIX}`;

export const pageTitles = {
  "/": "Prawal Sharma | Engineering Leader",
  "/journey": "Career | Prawal Sharma",
  "/awards": "Awards | Prawal Sharma",
  "/certifications": "Certifications | Prawal Sharma",
  "/ai-projects": "Projects | Prawal Sharma",
  "/conferences": "Conferences | Prawal Sharma",
  "/highlights": "Highlights | Prawal Sharma",
  "/recommendations": "Recommendations | Prawal Sharma"
};

// <meta name="description"> for each page. scripts/prerender.mjs writes it
// into the page's static HTML, so search results show a snippet that matches.
export const DEFAULT_DESCRIPTION =
  "Prawal Sharma is a Technology Manager and engineering leader focused on AI-assisted delivery, cloud architecture, and global payment and data platforms.";

export const pageDescriptions = {
  "/": DEFAULT_DESCRIPTION,
  "/journey": "Prawal Sharma's career from engineer to technology manager at Successive Digital: roles, client engagements and the leadership principles behind them.",
  "/awards": "Awards Prawal Sharma earned at Successive Digital since 2018, for delivery, client happiness, ownership and long-term contribution.",
  "/certifications": "AWS, Azure and GCP certifications, plus a searchable list of the courses Prawal Sharma has completed in cloud, AI and engineering leadership.",
  "/ai-projects": "AI and engineering projects by Prawal Sharma: agentic tools, MCP servers, data platforms and personal builds, each with a case study.",
  "/conferences": "Conferences and industry events Prawal Sharma has attended, including AWS, MongoDB and AI summits, with photos.",
  "/highlights": "Highlights from Prawal Sharma's work: onsite client visits, team moments and milestones across global engineering delivery.",
  "/recommendations": "LinkedIn recommendations for Prawal Sharma from managers, peers and engineers who have worked with Prawal."
};

/** Collapses whitespace and cuts at a word boundary, for meta descriptions. */
function clip(text, max = 160) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/[\s,.;:]+\S*$/, "")}…`;
}

export const projectCasePath = (slug) => `/ai-projects/${slug}`;
export const professionalCasePath = (slug) => `/ai-projects/professional/${slug}`;

// Record significant page edits here when the date is known. A shared code
// change or a rebuild alone does not change a page's last-modified date.
export const pageLastModified = {
  "/": "2026-12-01", // Homepage profile graph and search description
  "/journey": "2026-11-27", // Role, team and client scope
  "/certifications": "2026-11-27", // Professional certification selection
  "/ai-projects": "2026-11-27", // Project collection and earlier client work
  "/highlights": "2026-11-27", // Book chapter summary
  [projectCasePath("opspilot-ai")]: "2026-11-26", // v0.12 workbench
  [projectCasePath("sunrise-public-school-website")]: "2026-11-27", // School name correction
  "/ai-engineering-leadership-framework.html": "2026-11-25", // Framework publication
  "/prawal-sharma-executive-profile.html": "2026-12-01" // Page metadata and canonical
};

/**
 * Every URL that ships as its own static HTML file at build time, with the
 * <title> and description it should carry before JavaScript runs. Case studies
 * come from the data, so adding a project adds its page (and its sitemap entry)
 * without touching this file.
 */
// The first raster/SVG image of a project, as a path, for its structured data.
function caseImage(project) {
  const first = project.images?.[0];
  const src = typeof first === "string" ? first : first?.src;
  return typeof src === "string" && src.startsWith("/") ? src : undefined;
}

export function prerenderRoutes() {
  return [
    ...Object.entries(pageTitles).map(([path, title]) => ({ path, title, description: pageDescriptions[path] || DEFAULT_DESCRIPTION })),
    ...aiProjectsWithSlugs.map((project) => ({
      path: projectCasePath(project.slug),
      title: `${project.name}${SITE_TITLE_SUFFIX}`,
      description: clip(project.summary || DEFAULT_DESCRIPTION),
      caseStudy: { name: project.name, image: caseImage(project) }
    })),
    ...professionalCasesWithSlugs.map((project) => ({
      path: professionalCasePath(project.slug),
      title: `${project.name}${SITE_TITLE_SUFFIX}`,
      description: clip(
        project.headline || project.outcome
          ? `${project.name} (${project.domain}), ${project.role || "case study"}: ${project.headline || project.outcome}`
          : DEFAULT_DESCRIPTION
      ),
      caseStudy: { name: project.name, image: caseImage(project) }
    }))
  ];
}
