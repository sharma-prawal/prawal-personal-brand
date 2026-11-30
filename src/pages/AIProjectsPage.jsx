import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarCheck, ClipboardList, Landmark, Layers, Tags, Truck } from "lucide-react";
import { PageFrame, ProofImage, ProofIndex, Reveal } from "../components/shared.jsx";
import { imageAlt, imageCaption, imageSrc } from "../data/imageMetadata.js";
import { aiProjectsWithSlugs, professionalCasesWithSlugs } from "../data/derived.js";
import SystemFlowPreview from "../components/SystemFlowPreview.jsx";
import { profile } from "../data/profile.js";

// Domains are counted from the case data so the numbers always add up.
const domainGroups = [
  { label: "Media advertising", domains: ["Media advertising"], text: "Data Refinery's connectors and data serving, and campaign taxonomy." },
  { label: "Banking and payments", domains: ["Fintech / banking", "Banking"], text: "ACH payments, fraud and settlements, and promotional-link tooling for a bank." },
  { label: "Transportation", domains: ["Transportation"], text: "Fleet tracking, bookings and driver records for a US carrier." },
  { label: "Operations and internal tools", domains: ["Operations / services", "Internal automation"], text: "Services operations admin, meeting-room booking and HR letters." }
];

const caseDimensions = [
  { title: "Context", text: "What problem mattered, who was affected, and what risk or opportunity shaped the work." },
  { title: "Role and team", text: "The decisions I owned, the team shape and the delivery pressure." },
  { title: "System design", text: "Architecture, data flow, integration boundaries, reliability trade-offs and where AI helped." },
  { title: "Outcome", text: "The measurable result, operational improvement or effect on client trust." }
];

function TextLink({ href, to, children }) {
  if (to) {
    return (
      <Link className="projects-link" to={to}>
        <span>{children}</span>
        <ArrowRight size={15} aria-hidden="true" />
      </Link>
    );
  }
  if (!href) return null;
  const internal = href.startsWith("/");
  return (
    <a className="projects-link" href={href} target={internal ? undefined : "_blank"} rel={internal ? undefined : "noopener noreferrer"}>
      <span>{children}</span>
      <ArrowUpRight size={15} aria-hidden="true" />
    </a>
  );
}

function BuildLinks({ project, caseLabel = "Read the case study" }) {
  return (
    <div className="projects-links">
      <TextLink to={`/ai-projects/${project.slug}`}>{caseLabel}</TextLink>
      {project.link ? <TextLink href={project.link}>{project.linkLabel || "Open"}</TextLink> : null}
      {project.repo ? <TextLink href={project.repo}>Code</TextLink> : null}
    </div>
  );
}

function FlagshipCase({ project }) {
  return (
    <li className="projects-case projects-case--flagship">
      <div className="projects-case__meta">
        <span className="projects-case__no">{project.domain}</span>
        {project.role ? <span>{project.role}</span> : null}
        {project.tenure ? <span>{project.tenure}</span> : null}
        {project.team ? <span>{project.team}</span> : null}
      </div>
      <div className="projects-case__body">
        <h3>{project.name}</h3>
        <p className="projects-case__headline">{project.preview?.result || project.headline}</p>
        <div className="projects-case__proof">
          {project.preview && <SystemFlowPreview diagram={project.preview.diagram} />}
          <div className="projects-case__outcome-wrap">
            {project.outcome ? <p className="projects-case__outcome">{project.outcome}</p> : null}
            <TextLink to={`/ai-projects/professional/${project.slug}`}>Read the case study</TextLink>
          </div>
        </div>
      </div>
    </li>
  );
}

// These client systems are under NDA, so there are no screenshots. Each card
// draws a small system sketch instead, in the same style as the featured
// Data Refinery and ACH diagrams: the system in the middle, wired to each of
// its modules (from the case data).
const domainIcons = {
  "Media advertising": Tags,
  Transportation: Truck,
  Banking: Landmark,
  "Operations / services": ClipboardList,
  "Internal automation": CalendarCheck
};

// Short labels for the centre box, where the full project name will not fit.
const coreLabels = {
  "ACL URL Shortener": "URL Shortener",
  "Meeting Booking & HR Letter App": "HR & Booking"
};

// The last bullet of each earlier case is its stack, e.g. "React, Redux, Node.js and MongoDB."
function stackOf(project) {
  const last = project.points?.at(-1) || "";
  return last.replace(/\.$/, "").split(/, | and /).join(" · ");
}

function ModuleSketch({ project, wide }) {
  const Icon = domainIcons[project.domain] || Layers;
  const modules = project.systems;
  const W = wide ? 520 : 360;
  const H = 168;
  const pad = 14;
  const hub = { x: pad, w: wide ? 150 : 118, h: 80, cy: 98 };
  hub.y = hub.cy - hub.h / 2;
  const boxW = wide ? 196 : 142;
  const boxX = W - pad - boxW;
  const slot = Math.min(26, 124 / modules.length);
  const boxH = Math.min(20, slot - 5);
  const top = hub.cy - (modules.length * slot) / 2;
  const x0 = hub.x + hub.w;
  const gap = boxX - x0;

  return (
    <svg className={`projects-earlier__sketch projects-earlier__sketch--${wide ? "wide" : "compact"}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${project.name} modules: ${modules.join(", ")}`}>
      <g fill="var(--diagram-label)" fontSize="9.5" fontWeight="700" letterSpacing="0.6">
        <text x={pad} y="20">SYSTEM</text>
        <text x={W - pad} y="20" textAnchor="end">{modules.length} MODULES</text>
      </g>
      <g fill="none" stroke="var(--diagram-line)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
        {modules.map((m, i) => {
          const y = top + i * slot + slot / 2;
          return (
            <g key={m}>
              <path d={`M${x0} ${hub.cy} C${x0 + gap * 0.55} ${hub.cy} ${boxX - gap * 0.55} ${y} ${boxX - 2} ${y}`} />
              <path d={`M${boxX - 6} ${y - 3}l4 3-4 3`} />
            </g>
          );
        })}
      </g>
      <circle cx={x0} cy={hub.cy} r="2.5" fill="var(--diagram-line)" />
      <g fill="var(--diagram-node)" stroke="var(--diagram-node-stroke)">
        <rect x={hub.x} y={hub.y} width={hub.w} height={hub.h} rx="5" />
        {modules.map((m, i) => (
          <rect key={m} x={boxX} y={top + i * slot + (slot - boxH) / 2} width={boxW} height={boxH} rx="4" />
        ))}
      </g>
      <Icon x={hub.x + hub.w / 2 - 10} y={hub.y + 14} width={20} height={20} strokeWidth={1.6} color="var(--diagram-line)" />
      <text x={hub.x + hub.w / 2} y={hub.y + 58} textAnchor="middle" fill="var(--diagram-text)" fontSize="11.5" fontWeight="600">
        {coreLabels[project.name] || project.name}
      </text>
      <g fill="var(--diagram-text)" fontSize="10" fontWeight="600">
        {modules.map((m, i) => (
          <text key={m} x={boxX + 9} y={top + i * slot + slot / 2 + 3.5}>{m}</text>
        ))}
      </g>
    </svg>
  );
}

function EarlierCase({ project, wide }) {
  return (
    <li>
      <Link to={`/ai-projects/professional/${project.slug}`}>
        <span className="projects-earlier__panel">
          {/* Wide cards get a wider sketch on desktop; below that every card
              is narrow, so the compact sketch keeps the labels readable. */}
          {wide ? <ModuleSketch project={project} wide /> : null}
          <ModuleSketch project={project} wide={false} />
        </span>
        <span className="projects-earlier__meta">{project.domain} · {project.role}</span>
        <span className="projects-earlier__name">
          {project.name}
          <ArrowRight size={15} aria-hidden="true" />
        </span>
        <span className="projects-earlier__outcome">{project.outcome}</span>
        <span className="projects-earlier__stack">{stackOf(project)}</span>
      </Link>
    </li>
  );
}

// Every photo here sits below the "Client systems" diagrams, so none is the
// page's largest first paint: they all load lazily, as 480px or 1200px WebP
// copies picked by slot width (see the grid breakpoints in redesign.css).
const SLOT_SIZES = {
  featured: "(max-width: 960px) 100vw, 660px",
  card: "(max-width: 640px) 100vw, (max-width: 960px) 50vw, 380px",
  pair: "(max-width: 640px) 100vw, (max-width: 960px) 50vw, 580px",
  // Android cards show three phone screens side by side.
  phone: "(max-width: 640px) 33vw, (max-width: 960px) 17vw, 190px"
};

function Media({ project, sizes }) {
  const image = project.images[0];
  return (
    <ProofImage
      src={imageSrc(image)}
      alt={imageAlt(image, `${project.name} screenshot`)}
      caption={imageCaption(image, project.summary)}
      sizes={sizes}
    />
  );
}

function FeaturedBuild({ project }) {
  return (
    <article className="projects-featured">
      <div className="projects-featured__media">
        <Media project={project} sizes={SLOT_SIZES.featured} />
      </div>
      <div className="projects-featured__copy">
        <p className="projects-kicker">{project.type} · {project.stage}</p>
        <h3>{project.name}</h3>
        <p>{project.summary}</p>
        <p className="projects-featured__why">{project.problem}</p>
        <p className="projects-featured__stack">{project.stack.join(" · ")}</p>
        <BuildLinks project={project} caseLabel="Read the case study" />
      </div>
    </article>
  );
}

function BuildCard({ project, pair = false }) {
  const isMobileApp = project.type === "Android app";
  return (
    <li className={["projects-build", isMobileApp ? "projects-build--mobile" : "", project.thumbFit ? `projects-build--${project.thumbFit}` : ""].filter(Boolean).join(" ")}>
      <div className="projects-build__media">
        {isMobileApp ? (
          // Phone screens are tall: three side by side fill the landscape card.
          project.images.slice(0, 3).map((image, index) => (
            <ProofImage
              key={imageSrc(image)}
              src={imageSrc(image)}
              alt={imageAlt(image, `${project.name} screen ${index + 1}`)}
              caption={imageCaption(image, project.summary)}
              sizes={SLOT_SIZES.phone}
            />
          ))
        ) : (
          <Media project={project} sizes={pair ? SLOT_SIZES.pair : SLOT_SIZES.card} />
        )}
      </div>
      <p className="projects-kicker">{project.type} · {project.stage}</p>
      <h3>{project.name}</h3>
      <p>{project.summary}</p>
      <BuildLinks project={project} />
    </li>
  );
}

export default function AIProjectsPage() {
  const flagship = professionalCasesWithSlugs.filter((p) => p.featured);
  const earlier = professionalCasesWithSlugs.filter((p) => !p.featured);
  const byGroup = (group) => aiProjectsWithSlugs.filter((p) => p.group === group);
  const aiBuilds = byGroup("ai");
  const featuredBuild = aiBuilds.find((p) => p.name === "OpsPilot AI") || aiBuilds[0];
  const otherAiBuilds = aiBuilds.filter((p) => p !== featuredBuild);
  const productBuilds = byGroup("product");

  const domains = domainGroups.map((group) => ({
    ...group,
    count: professionalCasesWithSlugs.filter((p) => group.domains.includes(p.domain)).length
  }));

  return (
    <div data-theme="projects">
      <PageFrame
        className="projects-index-hero"
        eyebrow="Projects"
        title="Client systems first, then the AI I build on my own time."
        intro="Client systems across payments, media, banking and operations, alongside independent AI and product builds."
      >
        <ProofIndex
          label="On this page"
          items={[
            { id: "professional-systems", label: "Client systems" },
            { id: "ai-builds", label: "AI builds" },
            { id: "product-builds", label: "Product builds" },
            { id: "case-study-model", label: "How cases are written" }
          ]}
        />

        <div className="projects">
          <Reveal as={motion.section} className="home-section projects-section" id="professional-systems" aria-labelledby="projects-pro-title">
            <header className="home-section__head">
              <h2 id="projects-pro-title">Client systems</h2>
            </header>

            <ol className="projects-cases">
              {flagship.map((project) => <FlagshipCase project={project} key={project.name} />)}
            </ol>

            <h3 className="projects-subhead">Earlier client work</h3>
            <ul className="projects-earlier">
              {earlier.map((project, index) => <EarlierCase project={project} wide={index < 2} key={project.name} />)}
            </ul>

            <ul className="projects-domains" aria-label="Domains covered">
              {domains.map((domain) => (
                <li key={domain.label}>
                  <strong>{domain.label}</strong>
                  <span className="projects-domains__count">{domain.count} {domain.count === 1 ? "system" : "systems"}</span>
                  <p>{domain.text}</p>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal as={motion.section} className="home-section projects-section" id="ai-builds" aria-labelledby="projects-ai-title">
            <header className="home-section__head">
              <h2 id="projects-ai-title">AI builds</h2>
              <p>Agents, retrieval and MCP, built hands-on to stay close to the tools my teams use.</p>
            </header>
            <FeaturedBuild project={featuredBuild} />
            <ul className="projects-builds">
              {otherAiBuilds.map((project) => <BuildCard project={project} key={project.name} />)}
            </ul>
          </Reveal>

          <Reveal as={motion.section} className="home-section projects-section" id="product-builds" aria-labelledby="projects-product-title">
            <header className="home-section__head">
              <h2 id="projects-product-title">Product builds</h2>
              <p>Shipped sites and apps outside my day job, built AI-assisted from idea to release.</p>
            </header>
            <ul className="projects-builds projects-builds--pairs">
              {productBuilds.map((project) => <BuildCard project={project} pair key={project.name} />)}
            </ul>

            <aside className="projects-github" aria-labelledby="projects-github-title">
              <div>
                <h3 id="projects-github-title">The complete project portfolio</h3>
                <p>Every repository is on GitHub, including the experiments, games and side projects that aren't written up here.</p>
              </div>
              <TextLink href={profile.contact.github}>github.com/sharma-prawal</TextLink>
            </aside>
          </Reveal>

          <Reveal as={motion.section} className="home-section home-section--split projects-section" id="case-study-model" aria-labelledby="projects-model-title">
            <header className="home-section__head">
              <h2 id="projects-model-title">How each case is written</h2>
              <p>Every case study, client or independent, covers the same four things.</p>
            </header>
            <ol className="home-rules home-rules--numbered">
              {caseDimensions.map((item, index) => (
                <li key={item.title}>
                  <span className="home-rules__num">{String(index + 1).padStart(2, "0")}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </PageFrame>
    </div>
  );
}
