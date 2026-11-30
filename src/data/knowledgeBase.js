// ─── WEBSITE KNOWLEDGE BASE ──────────────────────────────────────────────────
// Single source of truth for the AI chatbot. Every chunk here is retrievable.
//
// To ADD content: append a chunk object to the relevant section.
// To UPDATE content: edit the rawText / summary / keywords of the matching chunk.
// Chunk schema: { id, title, category, rawText, summary, keywords[], aliases?[], sourceSection, sourceUrl, priority }
// Priority: 1 = highest importance, 5 = lowest
// aliases: names a visitor might use for the chunk's subject ("opspilot",
// "jarvis"). A question that names one gets that chunk first.
// listing: true on overview chunks, which the sandbox never answers as one named thing.
// ─────────────────────────────────────────────────────────────────────────────

import { profile } from './profile.js';
import { awardAssets, conferenceAssets, professionalHighlights, internationalExposure } from './mediaAssets.js';
import { aiProjectsWithSlugs, professionalCasesWithSlugs } from './derived.js';
import { projectCasePath, professionalCasePath } from './routes.js';
import { certificationAssets, featuredCertificationAssets } from './certificationAssets.js';

let _id = 0;
const uid = (prefix) => `${prefix}-${String(++_id).padStart(3, '0')}`;

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 1 — IDENTITY & OVERVIEW
// ─────────────────────────────────────────────────────────────────────────────

const identityChunks = [
  {
    id: uid('identity'),
    title: 'Who is Prawal Sharma',
    category: 'identity',
    rawText: `${profile.name}. ${profile.headline}. ${profile.summary} ${profile.atsSummary} ${profile.focus}`,
    summary: `Prawal Sharma is a Technology Manager and AI-Driven Engineering Leader based in Delhi, India. ${profile.summary}`,
    keywords: ['prawal', 'sharma', 'who is', 'about', 'profile', 'bio', 'background', 'engineer', 'technology manager', 'engineering leader', 'headline', 'introduce', 'summary', 'delhi', 'india', 'successive digital', '10 years', 'global', 'overview'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 1
  },
  {
    id: uid('identity'),
    title: 'Executive Snapshot — Key Metrics',
    category: 'identity',
    rawText: profile.executiveSnapshot.map(s => `${s.value} ${s.label}: ${s.detail}`).join('. '),
    summary: `Key metrics: ${profile.executiveSnapshot.map(s => `${s.value} ${s.label}`).join(' · ')}.`,
    keywords: ['metrics', 'numbers', 'stats', 'snapshot', '10 years', '160k', 'banking transactions', '20 30 percent', 'productivity lift', 'aws azure gcp', 'cloud certified', 'global delivery', 'us uk south africa', '10 awards', 'achievements'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 1
  },
  {
    id: uid('identity'),
    title: 'Impact Highlights & Proof Points',
    category: 'identity',
    rawText: profile.impactHighlights.map(h => `${h.label}: ${h.metric} — ${h.title}. ${h.detail}`).join(' | '),
    summary: `Key achievements: 20–30% AI productivity lift (Successive Digital 2023–2025), 90+ data sources unified, multi-year client engagements across US/UK/SA, white-labeled fintech payment systems.`,
    keywords: ['achievements', 'impact', 'results', 'productivity lift', '20 30', 'ai assisted', 'data platform', '90 sources', 'zero escalation', 'fintech', 'payment', 'banking', 'impact highlights', 'proof'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 1
  },
  {
    id: uid('identity'),
    title: 'Social Proof & Current Focus',
    category: 'identity',
    rawText: `${profile.socialProof.join('. ')}. Current focus: ${profile.currentFocus.join('. ')}. LinkedIn: 5K+ followers. ${profile.recommendations.length} recommendations.`,
    summary: `Currently focused on LLM workflows, intelligent automation, and AI-assisted engineering. B1/B2 visa, US onsite experience, global delivery across US/UK/SA.`,
    keywords: ['linkedin followers', '5k', 'followers', 'b1 b2', 'visa', 'current focus', 'llm', 'intelligent automation', 'ai engineering', 'global delivery', 'what he does now', 'current work', 'recommendations received'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 2
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 2 — EXPERIENCE
// ─────────────────────────────────────────────────────────────────────────────

const currentEmployerChunk = {
  id: uid('experience'),
  title: 'Current Employer — Successive Digital',
  category: 'experience',
  rawText: `Prawal Sharma currently works at Successive Digital, a technology services company. He joined in August 2017 and has been there for nine years, progressing through five roles from Software Engineer Trainee to Technology Manager. His current role is Technology Manager (since November 2024). Before Successive Digital he was a software trainee at GirnarSoft (2016) and a summer intern at NIIT Technologies (2015) and Aptech (2014). In total he has 10 years in engineering.`,
  summary: `Prawal's current employer is Successive Digital, where he has worked since August 2017 across five roles, currently as Technology Manager since November 2024. Earlier he was a trainee at GirnarSoft and an intern at NIIT Technologies and Aptech.`,
  keywords: ['current employer', 'current company', 'current organisation', 'where he works', 'successive digital', 'organisation', 'organization', 'last company', 'last organisation', 'employer', 'company', 'works at', 'nine years', '10 years', 'technology manager', 'current job', 'which company'],
  sourceSection: 'Journey',
  sourceUrl: '/journey',
  priority: 1
};

const experienceChunks = [currentEmployerChunk, ...profile.experience.flatMap((company) =>
  company.roles.map((role) => ({
    id: uid('experience'),
    title: `${role.title} at ${company.company}`,
    category: 'experience',
    rawText: `${role.title} at ${company.company}, ${company.location}. Period: ${role.period}${company.roles.length === 1 && company.duration ? ` (${company.duration})` : ''}. ${role.details.join(' ')}`,
    summary: `${role.title} at ${company.company} (${role.period}). ${role.details[0]}`,
    keywords: [
      role.title.toLowerCase(),
      company.company.toLowerCase(),
      ...role.details.join(' ').toLowerCase().split(/\W+/).filter(w => w.length > 4).slice(0, 18)
    ],
    // A role title names the role; an earlier employer's name names its only role.
    aliases: [role.title.toLowerCase(), ...(company.company === 'Successive Digital' ? [] : [company.company.toLowerCase(), company.company.split(' ')[0].toLowerCase()])],
    sourceSection: 'Journey',
    sourceUrl: '/journey',
    priority: company.company === 'Successive Digital' ? 1 : 3
  }))
)];

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 3 — PROJECTS (client case studies, AI builds, personal builds)
// ─────────────────────────────────────────────────────────────────────────────

// Other names visitors use for a project. The project's own name is always an alias.
const projectAliases = {
  'OpsPilot AI': ['opspilot', 'ops pilot', 'incident investigation agent', 'rca agent'],
  'J.A.R.V.I.S. Personal Assistant': ['jarvis', 'j a r v i s', 'daily briefing', 'briefing dashboard'],
  'Data Refinery Connectors MCP Server': ['data refinery mcp', 'connectors mcp', 'databricks app', 'hackathon'],
  'The Series': ['prawal the series', 'streaming portfolio', 'netflix style portfolio'],
  'Sun Rise Model Public School Website': ['sun rise', 'sunrise', 'school website'],
  'Interactive Lovebook Experience': ['lovebook', 'love book'],
  'Anniversary RPG Web Game': ['rpg', 'anniversary game', 'web game'],
  'Published Visual Novel Game': ['visual novel', 'itch io', 'itch.io'],
  'Android Notes App': ['notes app', 'android app'],
  'Personal Branding Site': ['this site', 'this website', 'branding site', 'personal brand site', 'portfolio site'],
  'AI-Driven Datastream Intelligence POC': ['datastream intelligence', 'datastream poc', 'xgboost'],
  'Data Refinery': ['data refinery', 'connectors platform', 'data serve', '90 sources'],
  'ACH Payments Platform': ['ach', 'ach payments', 'payments platform', 'banking platform', 'bim'],
  'Taxonomy': ['taxonomy'],
  'TruckBoard': ['truckboard', 'truck board'],
  'ACL URL Shortener': ['url shortener', 'acl'],
  'StormSmart': ['stormsmart', 'storm smart'],
  'Meeting Booking & HR Letter App': ['meeting booking', 'hr letter', 'hr letters']
};
const aliasesFor = (name) => [name.toLowerCase(), ...(projectAliases[name] || [])];

const words = (text, min = 4, max = 15) => text.toLowerCase().split(/\W+/).filter(w => w.length > min).slice(0, max);

const professionalProjectChunks = professionalCasesWithSlugs.map((project) => ({
  id: uid('project'),
  title: `${project.name} (client case study)`,
  category: 'project',
  rawText: `${project.name} — client case study (${project.domain}). ${project.meta}. Role: ${project.role}.${project.tenure ? ` Tenure: ${project.tenure}.` : ''}${project.team ? ` Team: ${project.team}.` : ''}${project.headline ? ` ${project.headline}` : ''}${project.context ? ` Context: ${project.context}` : ''} Systems: ${project.systems.join(', ')}. ${project.points.join(' ')} Outcome: ${project.outcome} Case study: ${professionalCasePath(project.slug)}`,
  summary: `${project.name} (${project.domain}, ${project.role}): ${project.headline || project.points[0]} Outcome: ${project.outcome} Case study: ${professionalCasePath(project.slug)}`,
  keywords: [
    project.name.toLowerCase(), project.domain.toLowerCase(),
    project.meta.toLowerCase(), project.role.toLowerCase(),
    'client project', 'case study', 'enterprise', 'professional',
    ...project.systems.map(s => s.toLowerCase()),
    ...words(project.points.join(' '))
  ],
  aliases: aliasesFor(project.name),
  sourceSection: 'Portfolio — client case studies',
  sourceUrl: professionalCasePath(project.slug),
  priority: project.featured ? 2 : 3
}));

const groupLabel = { ai: 'AI build', product: 'Product build', fun: 'Personal build' };

// Links a visitor can open to check the work: case study, repository, live site.
const proofLinks = (project) => [
  `Case study: ${projectCasePath(project.slug)}`,
  project.repo ? `GitHub repo: ${project.repo}` : project.group === 'ai' && 'No public repo listed',
  project.link && project.link !== '/' && `${project.linkLabel || 'Live link'}: ${project.link}`
].filter(Boolean).join('. ');

const aiProjectChunks = aiProjectsWithSlugs.map((project) => ({
  id: uid('project'),
  title: `${project.name} (${groupLabel[project.group] || 'Project'})`,
  category: 'project',
  rawText: `${project.name} — ${groupLabel[project.group] || 'project'} by Prawal (${project.type}, status: ${project.stage}). ${project.summary} Problem: ${project.problem} Solution: ${project.solution} AI usage: ${project.aiUsage} Outcome: ${project.outcome} Stack: ${project.stack.join(', ')}. ${proofLinks(project)}.`,
  summary: `${project.name} (${project.type}, ${project.stage}): ${project.summary} Stack: ${project.stack.join(', ')}. ${proofLinks(project)}.`,
  keywords: [
    project.name.toLowerCase(), project.type.toLowerCase(), project.stage.toLowerCase(),
    ...project.stack.map(s => s.toLowerCase()),
    'project', 'portfolio', 'proof', 'case study', 'built',
    ...(project.group === 'ai' ? ['ai project', 'ai build', 'hands on', 'proof of work', 'agent', 'llm'] : []),
    ...(project.repo ? ['github', 'repo', 'source code'] : []),
    ...(project.link ? ['live', 'demo'] : []),
    ...words(`${project.summary} ${project.solution}`, 4, 20)
  ],
  aliases: aliasesFor(project.name),
  sourceSection: 'Portfolio — projects',
  sourceUrl: projectCasePath(project.slug),
  priority: project.group === 'ai' ? 1 : project.group === 'product' ? 2 : 3
}));

// One chunk that lists every build with its proof links, so "show me his AI
// proof of work" gets the whole portfolio even when the per-project chunks
// don't all fit in the context.
const portfolioLine = (project) => `- ${project.name} (${project.type}, ${project.stage}): ${project.summary} Stack: ${project.stack.slice(0, 5).join(', ')}. ${proofLinks(project)}.`;
const portfolioGroups = ['ai', 'product', 'fun'].map((group) => aiProjectsWithSlugs.filter((p) => p.group === group));

const aiPortfolioChunk = {
  id: uid('project'),
  title: 'Hands-on AI Proof of Work — Project Portfolio',
  category: 'project',
  rawText: `Prawal builds hands-on, not just manages. All projects are on /ai-projects, each with its own case study.\nAI builds:\n${portfolioGroups[0].map(portfolioLine).join('\n')}\nProduct builds (AI-assisted):\n${portfolioGroups[1].map(p => `- ${p.name} (${p.type}, ${p.stage}). ${proofLinks(p)}.`).join('\n')}\nPersonal builds (AI-assisted):\n${portfolioGroups[2].map(p => `- ${p.name} (${p.type}, ${p.stage}). ${proofLinks(p)}.`).join('\n')}`,
  summary: `AI builds: ${portfolioGroups[0].map(p => `${p.name} (${p.type}, ${projectCasePath(p.slug)}${p.repo ? `, repo ${p.repo}` : ''})`).join('; ')}. Also product builds (${portfolioGroups[1].map(p => p.name).join(', ')}) and personal builds (${portfolioGroups[2].map(p => p.name).join(', ')}).`,
  keywords: ['proof of work', 'proof', 'evidence', 'hands on', 'hands-on', 'ai projects', 'ai project', 'ai build', 'ai builds', 'portfolio', 'projects', 'built', 'github', 'repo', 'repos', 'source code', 'agent', 'agents', 'agentic', 'mcp', 'langgraph', 'rag', 'llm', 'xgboost', 'side projects', 'personal projects', 'what has he built', 'ai work', 'done in ai', 'ai experience'],
  aliases: ['proof of work', 'ai projects', 'ai portfolio'],
  listing: true, // an overview, not one named thing (see namedChunks)
  sourceSection: 'Portfolio',
  sourceUrl: '/ai-projects',
  priority: 1
};

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 4 — SKILLS
// ─────────────────────────────────────────────────────────────────────────────

const skillChunks = profile.skillGroups.map((group) => ({
  id: uid('skill'),
  title: `Skills: ${group.label}`,
  category: 'skill',
  rawText: `${group.label}: ${group.skills.join(', ')}`,
  summary: `${group.label} skills: ${group.skills.join(', ')}`,
  keywords: [
    group.label.toLowerCase(), 'skills', 'tech stack', 'technologies', 'expertise', 'proficiency',
    ...group.skills.map(s => s.toLowerCase())
  ],
  sourceSection: 'Executive',
  sourceUrl: '/',
  priority: 2
}));

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 5 — CERTIFICATIONS
// ─────────────────────────────────────────────────────────────────────────────

// Other names visitors use for a certification provider.
const providerAliases = {
  Anthropic: ['claude', 'claude certified', 'claude certified architect'],
  Microsoft: ['azure', 'microsoft certified'],
  'Google Cloud': ['gcp', 'google', 'cloud digital leader'],
  AWS: ['amazon', 'aws certified'],
  'LinkedIn Learning': ['linkedin learning', 'linkedin courses'],
  'Scrum Alliance': ['scrum', 'cal e', 'agile leadership'],
  'MongoDB University': ['mongodb university', 'mongodb courses']
};

const certChunks = (() => {
  const chunks = [];

  // Featured proctored certs — most important
  chunks.push({
    id: uid('certification'),
    title: 'Official Proctored Cloud Certifications',
    category: 'certification',
    rawText: `${featuredCertificationAssets.length} official proctored certifications: ${featuredCertificationAssets.map(c => `${c.title} from ${c.provider}`).join('. ')}. Verify them on Credly: ${profile.contact.credly}`,
    summary: `Official proctored certifications: ${featuredCertificationAssets.map(c => c.title).join(', ')}.`,
    keywords: ['certification', 'certified', 'cert', 'aws', 'azure', 'gcp', 'google cloud', 'microsoft', 'scrum alliance', 'ictrd', 'proctored', 'official', 'cloud certification', 'ai practitioner', 'developer associate', 'solutions architect', 'azure fundamentals', 'digital leader', 'agile leadership', 'safe', 'cal-e', 'credentials', 'badges'],
    sourceSection: 'Certifications',
    sourceUrl: '/certifications',
    priority: 1
  });

  // Total count summary
  chunks.push({
    id: uid('certification'),
    title: `Certifications Overview — ${certificationAssets.length} total`,
    category: 'certification',
    rawText: `Total certifications: ${certificationAssets.length}. Proctored official certs: ${featuredCertificationAssets.length}. By provider: ${Object.entries(certificationAssets.reduce((acc, c) => ({ ...acc, [c.provider]: (acc[c.provider] || 0) + 1 }), {})).map(([p, n]) => `${p} ${n}`).join(', ')}. Verify on Credly (${profile.contact.credly}) and HackerRank (${profile.contact.hackerrank}).`,
    summary: `${certificationAssets.length} credentials across Anthropic (Claude Certified Architect), AWS, Azure, GCP, HackerRank, Apollo GraphQL, LinkedIn Learning, Scrum Alliance, MongoDB, and ICTRD.`,
    keywords: ['how many', 'count', 'total certs', String(certificationAssets.length), 'credentials', 'all certifications', 'providers', 'anthropic', 'claude certified architect', 'hackerrank', 'apollo', 'linkedin learning', 'pluralsight', 'mongodb', 'certifications list'],
    sourceSection: 'Certifications',
    sourceUrl: '/certifications',
    priority: 2
  });

  // Group by provider for specific lookups
  const providerGroups = {};
  certificationAssets.forEach(c => {
    if (!providerGroups[c.provider]) providerGroups[c.provider] = [];
    providerGroups[c.provider].push(c.title);
  });
  Object.entries(providerGroups).forEach(([provider, titles]) => {
    chunks.push({
      id: uid('certification'),
      title: `${provider} Certifications (${titles.length})`,
      category: 'certification',
      rawText: `${provider} credentials (${titles.length}): ${titles.join(', ')}`,
      summary: `${provider}: ${titles.slice(0, 6).join(', ')}${titles.length > 6 ? ` and ${titles.length - 6} more` : ''}.`,
      keywords: [
        provider.toLowerCase(), 'certification', 'cert',
        ...titles.flatMap(t => t.toLowerCase().split(/\W+/).filter(w => w.length > 3)).slice(0, 15)
      ],
      aliases: [provider.toLowerCase(), ...(providerAliases[provider] || [])],
      sourceSection: 'Certifications',
      sourceUrl: '/certifications',
      priority: 3
    });
  });

  return chunks;
})();

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 6 — AWARDS
// ─────────────────────────────────────────────────────────────────────────────

const awardYearList = profile.awards.map(a => Number(a.date.match(/\d{4}/)?.[0])).filter(Boolean);
const awardYears = `${Math.min(...awardYearList)}–${Math.max(...awardYearList)}`;

const awardChunks = (() => {
  const chunks = [];

  // Overview
  chunks.push({
    id: uid('award'),
    title: 'Awards & Recognition — Overview',
    category: 'award',
    rawText: `${profile.awards.length} awards from Successive Digital, ${awardYears}. ${profile.awards.map(a => `${a.title} (${a.date}): ${a.description}`).join('. ')}`,
    summary: `${profile.awards.length} awards from Successive Digital, ${awardYears}: ${profile.awards.map(a => `${a.title} (${a.date})`).join(', ')}.`,
    keywords: ['awards', 'recognition', 'achievements', `${profile.awards.length} awards`, 'esop', 'employee of the year', 'outstanding contribution', 'key contributor', 'longevity', 'exceptional performer', 'client happiness', 'star performer', 'honor', 'trophy', 'successive digital', 'awarded'],
    sourceSection: 'Awards',
    sourceUrl: '/awards',
    priority: 1
  });

  // Individual award chunks for specific lookups
  profile.awards.forEach((award) => {
    chunks.push({
      id: uid('award'),
      title: award.title,
      category: 'award',
      rawText: `${award.title} from ${award.issuer}, ${award.date}. ${award.description}`,
      summary: `${award.title} (${award.issuer}, ${award.date}): ${award.description}`,
      keywords: [
        ...award.title.toLowerCase().split(/\W+/),
        'award', award.issuer.toLowerCase(), award.date.toLowerCase(), award.date.toLowerCase().replace(/\s+/g, '-')
      ],
      aliases: [award.title.toLowerCase().replace(/\s*\(\d{4}\)$/, '')],
      sourceSection: 'Awards',
      sourceUrl: '/awards',
      priority: 2
    });
  });

  return chunks;
})();

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 7 — RECOMMENDATIONS
// ─────────────────────────────────────────────────────────────────────────────

const recommendationChunks = (() => {
  const chunks = [];

  // Overview
  chunks.push({
    id: uid('recommendation'),
    title: 'LinkedIn Recommendations — Overview',
    category: 'recommendation',
    rawText: `${profile.recommendations.length} LinkedIn recommendations from managers, leads, peers, and engineers. Recurring themes: ownership, calm under pressure, technical depth, delivery reliability, leadership, multi-project handling. Names: ${profile.recommendations.map(r => r.name).join(', ')}.`,
    summary: `${profile.recommendations.length} LinkedIn recommendations. Themes: ownership, calm under pressure, technical leadership, delivery excellence. Given by VP Engineering, Technology Managers, Sr Engineers, and peers.`,
    keywords: ['recommendations', 'testimonials', 'linkedin', 'endorsements', 'what people say', 'what colleagues say', 'peer review', 'feedback', 'references', `${profile.recommendations.length} recommendations`, 'reviews', 'working with prawal'],
    sourceSection: 'Recommendations',
    sourceUrl: '/recommendations',
    priority: 1
  });

  // Individual recommendations for specific lookups
  profile.recommendations.forEach((rec) => {
    chunks.push({
      id: uid('recommendation'),
      title: `Recommendation from ${rec.name} (${rec.role})`,
      category: 'recommendation',
      // The role is the recommender's own job title, not how they worked with
      // Prawal; the site doesn't say who managed whom.
      rawText: `${rec.name} (their own job title: ${rec.role}; the site does not say how they worked with Prawal), ${rec.date}: "${rec.quote}"`,
      summary: `${rec.name} (job title: ${rec.role}): "${rec.quote}"`,
      keywords: [
        rec.name.toLowerCase(), rec.role.toLowerCase(),
        ...rec.quote.toLowerCase().split(/\W+/).filter(w => w.length > 4).slice(0, 12)
      ],
      aliases: [rec.name.toLowerCase()],
      sourceSection: 'Recommendations',
      sourceUrl: '/recommendations',
      priority: 3
    });
  });

  return chunks;
})();

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 8 — EDUCATION
// ─────────────────────────────────────────────────────────────────────────────

const educationChunks = [
  {
    id: uid('education'),
    title: 'Education — B.Tech Computer Science',
    category: 'education',
    rawText: `${profile.education.school}. Degree: ${profile.education.degree}. Period: ${profile.education.period}. Score: ${profile.education.score}.`,
    summary: `BTech in Computer Science from Maharshi Dayanand University (MDU), 2012–2016. Graduated with 78%.`,
    keywords: ['education', 'degree', 'btech', 'computer science', 'maharshi dayanand', 'mdu', 'university', 'college', '78%', '78 percent', '2012', '2016', 'graduation', 'academic', 'study', 'studied', 'gpa', 'score'],
    sourceSection: 'Journey',
    sourceUrl: '/journey',
    priority: 3
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 9 — CONFERENCES
// ─────────────────────────────────────────────────────────────────────────────

const conferenceChunks = (() => {
  const chunks = [];

  // Overview
  chunks.push({
    id: uid('conference'),
    title: 'Conferences Attended — Overview',
    category: 'conference',
    rawText: conferenceAssets.map(c => `${c.title} (${c.year}, ${c.location}, type: ${c.eventType}): ${c.theme} Takeaway: ${c.takeaway}`).join(' | '),
    summary: `Conferences attended: ${conferenceAssets.map(c => `${c.title}${c.title.includes(c.year) ? '' : ` ${c.year}`} (${c.eventType})`).join(', ')}.`,
    keywords: ['conference', 'event', 'summit', 'symposium', 'expo', 'forum', 'ai impact summit', 'aws symposium', 'convergence india', 'deloitte fast 50', 'iamai', 'mongodb', 'mongodb.local', 'unicommerce', 'attended', '2023', '2024', '2025', '2026'],
    sourceSection: 'Conferences',
    sourceUrl: '/conferences',
    priority: 2
  });

  // Individual conference chunks
  conferenceAssets.forEach((conf) => {
    chunks.push({
      id: uid('conference'),
      title: conf.title,
      category: 'conference',
      rawText: `${conf.title} (${conf.year}, ${conf.location}, type: ${conf.eventType}). Theme: ${conf.theme} Takeaway: ${conf.takeaway}`,
      summary: `${conf.title} (${conf.year}): ${conf.theme}`,
      keywords: [
        conf.title.toLowerCase(), conf.year, conf.eventType.toLowerCase(),
        ...conf.theme.toLowerCase().split(/\W+/).filter(w => w.length > 4).slice(0, 10)
      ],
      aliases: [conf.title.toLowerCase().replace(/\s*\d{4}$/, '')],
      sourceSection: 'Conferences',
      sourceUrl: '/conferences',
      priority: 3
    });
  });

  return chunks;
})();

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 10 — HIGHLIGHTS (USA Visit, Book, International)
// ─────────────────────────────────────────────────────────────────────────────

const usaVisit = professionalHighlights.find(h => /usa|united states/i.test(h.title));

const highlightChunks = (() => {
  const chunks = [];

  // International exposure
  chunks.push({
    id: uid('highlight'),
    title: 'USA Client Visit & International Exposure',
    category: 'highlight',
    rawText: `${internationalExposure.title}. ${internationalExposure.summary} ${internationalExposure.note}${usaVisit ? ` ${usaVisit.title}: ${usaVisit.context} ${usaVisit.story}` : ''} Photos on /highlights. Professional countries: ${internationalExposure.professionalCountries.join(', ')}. Personal travel: ${internationalExposure.personalCountries.join(', ')}.`,
    summary: `US onsite client delivery on B1/B2 business visa. Stakeholder delivery across US, UK, and South Africa. Personal travel: Phuket, Nepal, Vietnam, Dubai.`,
    keywords: ['usa', 'united states', 'us client', 'us visit', 'onsite', 'b1 b2', 'b1/b2', 'visa', 'travel', 'uk', 'south africa', 'global', 'international', 'client visit', 'delaware', 'washington', 'stakeholder', 'phuket', 'nepal', 'vietnam', 'dubai', 'photos', 'visit proof'],
    sourceSection: 'Highlights',
    sourceUrl: '/highlights',
    priority: 2
  });

  // Book contribution
  const bookRecord = professionalHighlights.find(h => h.title === 'Book Contributor');
  if (bookRecord) {
    chunks.push({
      id: uid('highlight'),
      title: 'Book Contribution: The Subtle Art of Effective Communication',
      category: 'highlight',
      rawText: `${bookRecord.context} ${bookRecord.story} Available on Amazon (https://amzn.eu/d/fgmVx7H) and Flipkart (https://bit.ly/40XXDR0).`,
      summary: `Contributor to "The Subtle Art of Effective Communication" — published organizational book on communication and listening. Available on Amazon and Flipkart.`,
      keywords: ['book', 'publication', 'author', 'contributor', 'subtle art', 'effective communication', 'listening', 'amazon', 'flipkart', 'published', 'writing', 'organizational book'],
      sourceSection: 'Highlights',
      sourceUrl: '/highlights',
      priority: 2
    });
  }

  // LinkedIn articles listed on the homepage
  chunks.push({
    id: uid('highlight'),
    title: 'Writing — LinkedIn Articles',
    category: 'highlight',
    rawText: `Prawal writes on LinkedIn. Articles on the site: ${profile.writing.map(w => `"${w.title}" (${w.date}): ${w.note} Link: ${w.url}`).join(' ')} All posts: ${profile.linkedinActivity}`,
    summary: `LinkedIn articles: ${profile.writing.map(w => `"${w.title}" (${w.date})`).join(', ')}.`,
    keywords: ['writing', 'writes', 'articles', 'article', 'posts', 'post', 'blog', 'linkedin posts', 'thought leadership', 'published', ...profile.writing.flatMap(w => w.title.toLowerCase().split(/\W+/).filter(x => x.length > 4))],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 2
  });

  return chunks;
})();

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 11 — LEADERSHIP PHILOSOPHY & FRAMEWORK
// ─────────────────────────────────────────────────────────────────────────────

const leadershipChunks = [
  {
    id: uid('leadership'),
    title: 'Leadership Philosophy & Operating Notes',
    category: 'leadership',
    rawText: profile.leadershipNotes.map(n => `On ${n.topic}: ${n.note}`).join(' | '),
    summary: profile.leadershipNotes.map(n => `${n.topic}: "${n.note}"`).join(' '),
    keywords: ['leadership', 'philosophy', 'principles', 'management style', 'how he leads', 'operating notes', 'team', 'mentorship', 'approach', 'ai adoption', 'architecture philosophy', 'delivery', 'clarity', 'scale'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 2
  },
  {
    id: uid('leadership'),
    title: 'AI Engineering Leadership Framework',
    category: 'leadership',
    rawText: `${profile.signatureFramework.title}. ${profile.signatureFramework.subtitle} Pillars: ${profile.signatureFramework.pillars.map(p => `${p.label} ${p.title}: ${p.detail}`).join('. ')}`,
    summary: `AI Engineering Leadership Framework: 4 pillars — ${profile.signatureFramework.pillars.map(p => p.title).join(', ')}. Focus: adopting AI without losing engineering judgment.`,
    keywords: ['framework', 'ai engineering framework', 'leadership framework', 'pillars', 'clarify leverage', 'protect judgment', 'operationalize', 'prove outcomes', 'model', 'methodology', 'signature framework', 'download framework'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 2
  },
  {
    id: uid('leadership'),
    title: 'Executive Principles & Operating System',
    category: 'leadership',
    rawText: 'Crisis & Delivery Calm: Calm ownership across global delivery, high-pressure client milestones, and cross-functional execution. Production Reliability: Architecture decisions designed for scale, maintainable boundaries, and long-term delivery discipline. AI-Assisted Velocity: Engineering workflows built on practical AI leverage to drive measurable speed, quality, and productivity. Full-Stack Depth: Hands-on engineering across cloud platforms, data systems, product code, and technical leadership.',
    summary: `4 executive principles: Crisis & Delivery Calm, Production Reliability, AI-Assisted Velocity, Full-Stack Depth.`,
    keywords: ['executive principles', 'operating system', 'delivery calm', 'production reliability', 'ai assisted velocity', 'full stack depth', 'how he operates', 'operating model', 'leadership os'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 3
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 12 — CONTACT & RESUME
// ─────────────────────────────────────────────────────────────────────────────

const contactChunks = [
  {
    id: uid('contact'),
    title: 'Contact & Availability',
    category: 'contact',
    rawText: `LinkedIn: ${profile.contact.linkedin}. GitHub: ${profile.contact.github}. Credly: ${profile.contact.credly}. HackerRank: ${profile.contact.hackerrank}. Location: ${profile.location}. B1/B2 visa holder with US onsite delivery experience. Open to senior engineering leadership roles, architecture reviews, and AI adoption strategy work. Direct contact available via in-site message form or LinkedIn.`,
    summary: `Connect via LinkedIn at ${profile.contact.linkedin}. Based in Delhi, India. B1/B2 visa, US onsite experience. Open to leadership roles, architecture reviews, and AI adoption work.`,
    keywords: ['contact', 'email', 'linkedin', 'github', 'credly', 'hackerrank', 'profiles', 'based', 'relocate', 'remote', 'phone', 'reach', 'message', 'talk', 'connect', 'hire', 'engage', 'get in touch', 'location', 'delhi', 'india', 'visa', 'b1 b2', 'onsite', 'available', 'open to', 'fractional cto', 'consulting'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 1
  },
  {
    id: uid('contact'),
    title: 'Resume & Download Options',
    category: 'resume',
    rawText: 'Two resume formats available. Executive Profile (design PDF): high-impact leadership summary focused on client trust, delivery record, and architecture ownership. Resume (2-page PDF): the same CV he uses for job applications. Both can be downloaded directly from the chatbot or from the executive page.',
    summary: `Two formats: Executive Profile (design PDF) and Resume (2-page PDF). Both available for download from this chat.`,
    keywords: ['resume', 'cv', 'pdf', 'download', 'ats', 'executive profile', 'ats resume', 'download resume', 'curriculum vitae', 'print', 'save'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 1
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// SECTION 13 — LANGUAGES & PERSONAL
// ─────────────────────────────────────────────────────────────────────────────

const personalChunks = [
  {
    id: uid('personal'),
    title: 'Languages & Personal Details',
    category: 'personal',
    rawText: `Languages: ${profile.languages.join(', ')}. Interests: ${profile.interests.join(', ')}. LinkedIn followers: 5K+. Recommendations: ${profile.recommendations.length}.`,
    summary: `Languages: English, Hindi, Punjabi (bilingual). Interests: AI adoption, cloud, open-source. 5K+ LinkedIn followers, ${profile.recommendations.length} recommendations.`,
    keywords: ['language', 'english', 'hindi', 'punjabi', 'bilingual', 'interests', 'hobbies', 'linkedin followers', 'followers', '5k', 'personal details', 'speaks'],
    sourceSection: 'Executive',
    sourceUrl: '/',
    priority: 4
  }
];

// ─────────────────────────────────────────────────────────────────────────────
// AI ADOPTION AT WORK — the enterprise side of "what has he done in AI".
// The builds themselves are in aiPortfolioChunk and the per-project chunks.
// ─────────────────────────────────────────────────────────────────────────────

const aiAdoptionChunk = {
  id: uid('project'),
  title: 'AI Adoption at Successive Digital (team program)',
  category: 'project',
  rawText: `At Successive Digital (2023–2025) Prawal ran a structured AI adoption program across his engineering teams: AI-assisted code review, debugging workflows and documentation automation. Measured outcome: a 20–30% team productivity lift. He guided schedule-intelligence, LLM and MCP integrations as proofs of concept, two of which are on the site: the Data Refinery Connectors MCP Server (hackathon POC, ${projectCasePath(aiProjectsWithSlugs.find(p => p.name === 'Data Refinery Connectors MCP Server')?.slug)}) and the AI-Driven Datastream Intelligence POC (${projectCasePath(aiProjectsWithSlugs.find(p => p.name === 'AI-Driven Datastream Intelligence POC')?.slug)}). The approach is written up as his AI Engineering Leadership Framework: clarify leverage, protect judgment, operationalize, prove outcomes. Certifications: Claude Certified Architect – Foundations (Aug 2026) and AWS Certified AI Practitioner (May 2025).`,
  summary: `Team AI adoption program at Successive Digital (2023–2025): AI-assisted code review, debugging and documentation; 20–30% productivity lift; LLM and MCP proofs of concept; AI Engineering Leadership Framework.`,
  keywords: ['ai adoption', 'ai program', 'team', 'productivity lift', '20 30', 'enterprise ai', 'ai at work', 'ai tools', 'ai-assisted', 'ai engineering', 'code review', 'debugging', 'documentation', 'ai framework', 'ai practitioner', 'claude certified', 'how ai', 'ai experience'],
  sourceSection: 'Executive',
  sourceUrl: '/',
  priority: 2
};

// ─────────────────────────────────────────────────────────────────────────────
// ASSEMBLE FULL KNOWLEDGE BASE
// ─────────────────────────────────────────────────────────────────────────────

export const knowledgeBase = [
  ...identityChunks,
  ...experienceChunks,
  aiPortfolioChunk,
  ...aiProjectChunks,
  aiAdoptionChunk,
  ...professionalProjectChunks,
  ...skillChunks,
  ...certChunks,
  ...awardChunks,
  ...recommendationChunks,
  ...educationChunks,
  ...conferenceChunks,
  ...highlightChunks,
  ...leadershipChunks,
  ...contactChunks,
  ...personalChunks
];

// Fast lookup helpers
export const kbById = Object.fromEntries(knowledgeBase.map(c => [c.id, c]));
export const kbByCategory = knowledgeBase.reduce((acc, chunk) => {
  if (!acc[chunk.category]) acc[chunk.category] = [];
  acc[chunk.category].push(chunk);
  return acc;
}, {});
