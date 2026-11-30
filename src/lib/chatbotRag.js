// ─── CHATBOT RAG ENGINE ───────────────────────────────────────────────────────
// Lightweight client-side retrieval for the personal brand chatbot.
// No embeddings API needed — uses keyword scoring, synonym expansion,
// and intent classification for accurate, grounded retrieval.
//
// Key exports:
//   classifyIntent(query)         → string[]  detected intent categories
//   retrievalQuery(userTexts)     → string    last question, plus the one before for short follow-ups
//   retrieveChunks(query, topK)   → { results, intents, debug }
//   buildContext(results, maxLen) → string    context block for the LLM prompt
//   debugLog(...)                 → void      console-group debug output
// ─────────────────────────────────────────────────────────────────────────────

import { knowledgeBase } from '../data/knowledgeBase.js';

// ── Synonym / alias expansion table ─────────────────────────────────────────
// Each key maps to tokens that should boost the same chunks.
// Add synonyms here when the bot misses a rephrased question.
const SYNONYMS = {
  // Identity
  prawal: ['sharma', 'prawal sharma', 'ps', 'him', 'his'],
  'who is': ['about', 'bio', 'profile', 'background', 'introduce', 'tell me about'],
  leader: ['manager', 'director', 'head', 'vp', 'executive'],

  // Experience
  experience: ['career', 'job', 'role', 'work history', 'employment', 'tenure', 'worked'],
  successive: ['successive digital', 'company', 'employer', 'organization', 'organisation', 'current employer', 'where he works', 'last company', 'last organisation', 'last organization'],

  // Tech / skills
  skills: ['tech stack', 'technologies', 'expertise', 'proficiency', 'programming', 'frameworks', 'tools'],
  node: ['nodejs', 'node.js', 'backend', 'server side'],
  react: ['reactjs', 'react.js', 'frontend', 'ui', 'user interface'],
  aws: ['amazon web services', 'amazon cloud', 'aws certified', 'amazon'],
  azure: ['microsoft azure', 'microsoft cloud', 'az 900', 'az900'],
  gcp: ['google cloud', 'google cloud platform', 'google certified', 'cloud digital leader'],
  graphql: ['graph ql', 'apollo', 'query language'],
  docker: ['container', 'containerization'],
  ai: ['artificial intelligence', 'machine learning', 'llm', 'gpt', 'intelligent', 'automation'],
  serverless: ['lambda', 'functions', 'faas'],
  microservices: ['distributed', 'service oriented', 'soa'],

  // Projects
  projects: ['project', 'case study', 'portfolio', 'built', 'delivered', 'poc', 'application', 'system'],
  connectors: ['connectors platform', 'data integration', 'source integration', '90 sources', 'facebook ads'],
  banking: ['fintech', 'ach', 'payment', 'transaction', 'bim', 'enrollment', 'fraud'],
  'data platform': ['data serve', 'data refinery', 'pipeline', 'ingestion', 'snowflake'],
  proof: ['proof of work', 'evidence', 'github', 'repo', 'repos', 'repository', 'source code', 'case study', 'demo', 'hands on', 'hands-on', 'side project', 'personal project'],
  agent: ['agents', 'agentic', 'langgraph', 'tool calling', 'mcp', 'mcp server', 'assistant'],
  rag: ['retrieval', 'pgvector', 'vector search', 'embeddings', 'hybrid search', 'runbooks'],
  media: ['dentsu', 'advertising', 'media domain', 'campaign'],

  // Certifications
  certifications: ['cert', 'certified', 'credential', 'badge', 'exam', 'qualification'],
  'aws certified': ['aws certified developer', 'aws solutions architect', 'aws ai practitioner'],
  safe: ['safe agilist', 'scrum alliance', 'cal-e', 'agile leadership', 'agile cert'],

  // Awards
  awards: ['recognition', 'achievement', 'trophy', 'honor', 'esop', 'employee of the year', 'star performer', 'awarded', 'prizes'],

  // Recommendations
  recommendations: ['testimonials', 'endorsements', 'references', 'what people say', 'peer review', 'linkedin reviews', 'what colleagues think'],

  // Education
  education: ['degree', 'btech', 'b.tech', 'computer science', 'university', 'mdu', 'college', 'studied', 'graduation', 'academic'],

  // Conferences
  conferences: ['conference', 'event', 'summit', 'symposium', 'expo', 'forum', 'attended', 'meetup'],

  // Contact
  contact: ['email', 'phone', 'reach', 'message', 'linkedin', 'talk', 'hire', 'engage', 'connect', 'get in touch'],

  // Highlights
  'usa visit': ['us client', 'onsite', 'b1 b2', 'visa', 'travel', 'client visit', 'delaware', 'washington', 'american'],
  book: ['publication', 'author', 'subtle art', 'communication book', 'contributor', 'published book'],

  // Leadership
  leadership: ['management', 'how he leads', 'philosophy', 'operating model', 'mentorship', 'lead people'],
  framework: ['ai engineering framework', 'leadership framework', 'model', 'system', 'approach'],

  // Resume
  resume: ['cv', 'pdf', 'download', 'ats resume', 'executive profile', 'curriculum vitae'],
};

// Words that carry no retrieval signal. Without this list "what", "has" and
// "his" matched synonym phrases such as "what people say", so every "what …"
// question pulled in the recommendations chunk.
const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'was', 'were', 'has', 'have', 'had', 'did', 'does', 'his', 'him', 'her',
  'its', 'any', 'can', 'you', 'your', 'what', 'which', 'who', 'whom', 'how', 'why', 'when', 'where',
  'this', 'that', 'these', 'those', 'with', 'from', 'into', 'about', 'tell', 'show', 'give', 'list',
  'some', 'all', 'there', 'their', 'them', 'they', 'out', 'more', 'most', 'just', 'also', 'like',
  'please', 'would', 'could', 'should', 'will', 'been', 'being', 'than', 'then', 'only', 'very',
  'prawal', 'sharma', 'he', 'me', 'him', 'i', 'my', 'our', 'get', 'got', 'done', 'doing', 'made'
]);

// ── Intent → category mapping ─────────────────────────────────────────────
// Patterns match whole words or phrases (see matchesPhrase), so "app" no longer
// matches "approach" and "work" no longer turns "proof of work" into a career
// question.
const INTENT_PATTERNS = [
  { category: 'identity',        patterns: ['who is', 'about prawal', 'tell me about him', 'prawal sharma', 'profile', 'bio', 'introduce', 'background', 'summary', 'summarize', 'overview', 'headline', 'why hire', 'why should', 'hire him', 'pitch', 'elevator pitch', 'different', 'unique', 'stand out', 'stands out', 'strengths', 'strength', 'what he brings', 'fit'] },
  { category: 'experience',      patterns: ['experience', 'work experience', 'career', 'job', 'role', 'roles', 'successive', 'tenure', 'years working', 'employment', 'work history', 'career history', 'current role', 'what does he do', 'what does prawal do', 'past role', 'previous role', 'organisation', 'organization', 'last org', 'last company', 'current company', 'current employer', 'employer', 'where he works', 'where does he work', 'works at', 'worked at', 'last job', 'current job', 'which company', 'company', 'companies', 'promoted', 'promotion', 'team size', 'how big', 'how many people', 'direct reports', 'client', 'clients', 'customers', 'girnarsoft', 'cardekho', 'niit', 'aptech', 'intern', 'internship', 'years of experience', 'how many years', 'technology lead', 'tech lead', 'technology manager', 'software engineer', 'trainee', 'first job'] },
  { category: 'project',         patterns: ['project', 'projects', 'built', 'build', 'builds', 'portfolio', 'case study', 'case studies', 'connectors', 'banking', 'ach', 'payment', 'payments', 'data platform', 'data serve', 'data refinery', 'poc', 'pocs', 'app', 'apps', 'fintech', 'transaction', 'truckboard', 'taxonomy', 'stormsmart', 'lovebook', 'rpg', 'notes app', 'school website', 'datastream', 'branding site', 'ai project', 'ai projects', 'what did he build', 'delivered', 'ai world', 'done in ai', 'ai work', 'ai contributions', 'ai adoption', 'ai engineering', 'ai experience', 'xgboost', 'llm integration', 'ai career',
    // proof-of-work and hands-on AI questions
    'proof of work', 'proof', 'evidence', 'client', 'clients', 'client work', 'hands on', 'hands-on', 'github', 'repo', 'repos', 'repository', 'source code', 'code', 'side project', 'side projects', 'personal project', 'personal projects', 'agent', 'agents', 'agentic', 'mcp', 'mcp server', 'langgraph', 'rag', 'llm', 'llms', 'ollama', 'pgvector', 'vector', 'embeddings', 'machine learning', 'ml', 'model', 'models', 'automation', 'game', 'games', 'website', 'demo', 'demos', 'shipped', 'prototype'] },
  { category: 'skill',           patterns: ['skill', 'skills', 'tech stack', 'stack', 'technology', 'technologies', 'programming', 'node', 'react', 'graphql', 'aws', 'azure', 'gcp', 'docker', 'mongodb', 'sql', 'backend', 'frontend', 'cloud', 'frameworks', 'expertise', 'proficiency', 'javascript', 'typescript', 'microservices', 'serverless', 'nestjs', 'python', 'good at', 'proficient', 'familiar', 'database', 'databases', 'programming language', 'programming languages', 'java', 'php', 'laravel', 'redux', 'postgres', 'postgresql', 'mysql', 'snowflake', 'kubernetes', 'k8s', 'terraform', 'devops', 'testing', 'jest', 'git'] },
  { category: 'certification',   patterns: ['certification', 'certifications', 'certified', 'certificate', 'certificates', 'cert', 'certs', 'credential', 'credentials', 'badge', 'badges', 'exam', 'aws certified', 'azure certified', 'gcp certified', 'safe', 'agilist', 'hackerrank', 'scrum', 'qualified', 'how many cert', 'proctored', 'course', 'courses', 'linkedin learning', 'udemy', 'pluralsight', 'training', 'credly', 'claude certified', 'mongodb university'] },
  { category: 'award',           patterns: ['award', 'awards', 'recognition', 'esop', 'employee of the year', 'outstanding contribution', 'star performer', 'longevity', 'exceptional performer', 'client happiness', 'trophy', 'honor', 'awarded', 'achievements'] },
  { category: 'recommendation',  patterns: ['recommendation', 'recommendations', 'testimonial', 'testimonials', 'endorsement', 'endorsements', 'reference', 'references', 'what people say', 'what colleagues say', 'colleagues', 'coworkers', 'co-workers', 'peers', 'people say', 'others say', 'say about him', 'think of him', 'linkedin review', 'feedback', 'what others think', 'peer feedback', 'say', 'said', 'says', 'recommended', 'recommend', 'vouch', 'quote', 'quotes'] },
  { category: 'education',       patterns: ['education', 'degree', 'btech', 'b.tech', 'university', 'college', 'mdu', 'maharshi', 'studied', 'where did he study', 'what did he study', 'academic', 'graduation', 'graduate', 'gpa', 'marks', 'grade', 'qualification', 'qualifications'] },
  { category: 'conference',      patterns: ['conference', 'conferences', 'event', 'events', 'summit', 'symposium', 'expo', 'ai impact summit', 'aws symposium', 'mongodb.local', 'deloitte', 'iamai', 'convergence', 'unicommerce', 'attended', 'forum', 'meetup'] },
  { category: 'contact',         patterns: ['contact', 'email', 'phone', 'reach', 'reach out', 'message', 'linkedin', 'talk to', 'hire', 'connect', 'get in touch', 'how to reach', 'available for', 'open to', 'engage with', 'based', 'location', 'located', 'where is he', 'relocate', 'relocation', 'remote', 'new roles', 'new role', 'opportunities', 'opportunity', 'availability', 'notice period', 'github profile', 'hackerrank profile'] },
  { category: 'highlight',       patterns: ['usa', 'us visit', 'onsite', 'b1 b2', 'b1/b2', 'visa', 'travel', 'client visit', 'book', 'publication', 'author', 'subtle art', 'international', 'countries', 'phuket', 'nepal', 'vietnam', 'dubai', 'writing', 'writes', 'article', 'articles', 'post', 'posts', 'blog', 'linkedin posts', 'wrote', 'written', 'published'] },
  { category: 'leadership',      patterns: ['leadership', 'how he leads', 'philosophy', 'management style', 'principles', 'framework', 'operating model', 'team', 'teams', 'mentoring', 'approach', 'leadership os', 'pressure', 'crisis', 'calm', 'mentor', 'mentors', 'mentorship', 'coach', 'coaching', 'conflict', 'stakeholder', 'stakeholders', 'culture', 'how does he lead', 'how does he manage', 'management', 'manage', 'delegate', 'hiring'] },
  { category: 'resume',          patterns: ['resume', 'cv', 'pdf', 'download', 'ats'] },
  { category: 'personal',        patterns: ['languages', 'language', 'speak', 'speaks', 'hindi', 'punjabi', 'english', 'hobbies', 'hobby', 'interests', 'interested in', 'personal', 'free time', 'outside work', 'followers'] },
];

// ── Text helpers ─────────────────────────────────────────────────────────────
// Patterns go through the same normalization, so "b1/b2" matches "B1 B2" and
// "node.js" matches "Node.js?".
const normalize = (text) => ` ${String(text).toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim()} `;

// Whole-word / whole-phrase match against a normalized string.
function matchesPhrase(normalizedText, phrase) {
  return normalizedText.includes(normalize(phrase));
}

// Two-letter words that carry meaning here. Dropping every word under three
// letters meant "AI" was never a search term.
const SHORT_TERMS = new Set(['ai', 'ml', 'ui', 'ux', 'qa', 'hr', 'us', 'uk', 'sa', 'cv', 'js']);

function tokenize(text) {
  return String(text).toLowerCase().split(/\W+/).filter(w => w.length > 2 || SHORT_TERMS.has(w));
}

function contentTokens(text) {
  return tokenize(text).filter(w => !STOPWORDS.has(w));
}

// ── Expand query tokens with synonyms ────────────────────────────────────────
// A group fires only when its key or one of its variants appears in the query
// as a whole phrase; then the key and all variants are added.
function expandTokens(query, tokens) {
  const q = normalize(query);
  const expanded = new Set(tokens);
  Object.entries(SYNONYMS).forEach(([key, variants]) => {
    if ([key, ...variants].some(v => matchesPhrase(q, v))) {
      [key, ...variants].forEach(v => tokenize(v).forEach(w => {
        if (!STOPWORDS.has(w)) expanded.add(w);
      }));
    }
  });
  return [...expanded];
}

// ── Classify intent ──────────────────────────────────────────────────────────
// The categories the question explicitly points at; empty when none match.
function detectIntents(query) {
  const q = normalize(query);
  const intents = new Set();
  INTENT_PATTERNS.forEach(({ category, patterns }) => {
    if (patterns.some(p => matchesPhrase(q, p))) intents.add(category);
  });
  // Naming a project, person, role, award or event ("tell me about OpsPilot",
  // "what did Amit Bora say") is a question about that chunk's category.
  // Certification providers are left out: naming AWS or Microsoft is as
  // likely a skills question; "certified" or "courses" marks a cert question.
  knowledgeBase.forEach(chunk => {
    if (chunk.category !== 'certification' && chunk.aliases?.some(a => matchesPhrase(q, a))) intents.add(chunk.category);
  });
  return [...intents];
}

// Chunks the question names by alias, longest alias first, each only when
// the question's own words point at that chunk's topic ("Is he AWS
// certified?" names the AWS certifications; "Has he used AWS?" does not).
// Used by the sandbox answers to reply about the one thing asked.
export function namedChunks(query) {
  const q = normalize(query);
  const topics = new Set(INTENT_PATTERNS.filter(({ patterns }) => patterns.some(p => matchesPhrase(q, p))).map(({ category }) => category));
  return knowledgeBase
    .map(chunk => ({ chunk, alias: (chunk.aliases || []).filter(a => matchesPhrase(q, a)).sort((a, b) => b.length - a.length)[0] }))
    .filter(({ chunk, alias }) => alias && !chunk.listing && (topics.has(chunk.category) || chunk.category === 'project' || chunk.category === 'recommendation'))
    .sort((a, b) => b.alias.length - a.alias.length)
    .map(({ chunk }) => chunk);
}

// Same, but falls back to 'identity' (used by the sandbox answers).
export function classifyIntent(query) {
  const intents = detectIntents(query);
  return intents.length ? intents : ['identity'];
}

// ── Score a single chunk ─────────────────────────────────────────────────────
function scoreChunk(chunk, normalizedQuery, queryTokens, expandedTokens, intents) {
  let score = 0;
  const intentMatch = intents.includes(chunk.category);

  // 1. Category match with detected intent
  if (intentMatch) score += 8;

  // 2. The query names this chunk's subject (project name, alias, person…)
  const named = chunk.aliases?.some(a => matchesPhrase(normalizedQuery, a));
  if (named) score += 30;

  // 3. Keyword overlap (most reliable signal)
  const chunkKwSet = new Set(tokenize(chunk.keywords.join(' ')));
  expandedTokens.forEach(token => {
    if (chunkKwSet.has(token)) score += 3;
  });

  // 4. rawText and summary token overlap
  const rawSet = new Set(tokenize(chunk.rawText));
  const summarySet = new Set(tokenize(chunk.summary));
  expandedTokens.forEach(token => {
    if (rawSet.has(token)) score += 1.5;
    if (summarySet.has(token)) score += 2;
  });

  // 5. Exact phrase in rawText (strong grounding signal)
  const phrase = queryTokens.join(' ');
  if (phrase.length > 4 && chunk.rawText.toLowerCase().includes(phrase)) score += 12;

  // 6. Title token match
  const titleSet = new Set(tokenize(chunk.title));
  expandedTokens.forEach(token => {
    if (titleSet.has(token)) score += 4;
  });

  // 7. Priority boost (priority 1 = +7.5, priority 5 = +1.5). Only for chunks
  // in a category the question is about: before, the priority-1 headline
  // chunks (160K transactions, 20–30% lift) won a place in every answer.
  if (intentMatch) score += (6 - chunk.priority) * 1.5;

  // 8. Shared words alone shouldn't let an off-topic chunk outrank on-topic
  // ones ("where did he study" vs every "case study").
  if (intents.length && !intentMatch && !named) score *= 0.6;

  return score;
}

// Short follow-ups ("tell me more", "which one has a repo?") carry little
// signal of their own; borrow the previous question's words for retrieval.
const FOLLOW_UP = /\b(it|that|this|those|them|these|more|first|second|third|last|one|ones|the same|else|other|another)\b/i;

export function retrievalQuery(userTexts) {
  const [last = '', prev = ''] = [...userTexts].reverse();
  if (!prev) return last;
  const q = normalize(last);
  if (knowledgeBase.some(c => c.aliases?.some(a => matchesPhrase(q, a)))) return last;
  const ownSignal = contentTokens(last).length;
  const hasOwnIntent = INTENT_PATTERNS.some(({ patterns }) => patterns.some(p => matchesPhrase(q, p)));
  const isFollowUp = (FOLLOW_UP.test(last) && ownSignal <= 5) || (!hasOwnIntent && ownSignal <= 2);
  return isFollowUp ? `${last} ${prev}` : last;
}

// ── Main retrieval ───────────────────────────────────────────────────────────
// Below this, a word-only match is too thin to answer from.
const WEAK_MATCH = 12;

export function retrieveChunks(query, topK = 8) {
  const normalizedQuery = normalize(query);
  const queryTokens = contentTokens(query);
  const expandedTokens = expandTokens(query, queryTokens);
  // With no recognised topic, rank on the words alone first: defaulting to
  // 'identity' buried a chunk that did match ("what did he do at GirnarSoft?"
  // got the bio). Only when the words find nothing solid does the bio answer.
  let intents = detectIntents(query);
  const rank = () => knowledgeBase.map(chunk => ({
    chunk,
    score: scoreChunk(chunk, normalizedQuery, queryTokens, expandedTokens, intents)
  })).sort((a, b) => b.score - a.score);

  let scored = rank();
  if (!intents.length && (scored[0]?.score ?? 0) < WEAK_MATCH) {
    intents = ['identity'];
    scored = rank();
  }

  // Keep at most two chunks per off-intent category so one noisy category
  // (twenty recommendation quotes, forty course certificates) can't fill the
  // context on its own.
  const perCategory = {};
  const results = [];
  for (const entry of scored) {
    if (results.length >= topK || entry.score <= 2) break;
    const cat = entry.chunk.category;
    const cap = intents.includes(cat) ? topK : 2;
    if ((perCategory[cat] = (perCategory[cat] || 0) + 1) > cap) continue;
    results.push(entry);
  }

  return { results, intents, queryTokens, expandedTokens, topScore: scored[0]?.score ?? 0 };
}

// ── Build context string for LLM prompt ─────────────────────────────────────
// The best few chunks go in full; the rest as summaries, so a question about
// projects sees all of them instead of the first three long ones. maxChars
// keeps the request inside the free Groq tier's per-minute token budget.
export function buildContext(results, maxChars = 6000, fullCount = 4) {
  let context = '';
  let remaining = maxChars;

  results.forEach(({ chunk }, index) => {
    if (remaining < 200) return;
    const header = `\n[${chunk.title} | ${chunk.sourceSection} | page: ${chunk.sourceUrl}]\n`;
    const full = `${header}${chunk.rawText}\n`;
    const short = `${header}${chunk.summary}\n`;
    const preferFull = index < fullCount;
    const block = preferFull && full.length <= remaining ? full : (short.length <= remaining ? short : '');
    if (block) {
      context += block;
      remaining -= block.length;
    }
  });

  return context.trim();
}

// ── Debug logger (enabled via ?debug=1 in the URL) ───────────────────────────
export function debugLog(query, retrievalResult, context, answer) {
  if (typeof console.group !== 'function') return;
  console.group(`🤖 Chatbot RAG — "${query}"`);
  console.log('📋 Intents:', retrievalResult.intents.join(', '));
  console.log('🔍 Tokens:', retrievalResult.queryTokens.join(', '));
  console.log('🔎 Expanded (+', retrievalResult.expandedTokens.length - retrievalResult.queryTokens.length, 'synonyms):', retrievalResult.expandedTokens.slice(0, 25).join(', '));
  console.log('📊 Scored chunks:');
  retrievalResult.results.forEach(({ chunk, score }) => {
    console.log(`  ${score.toFixed(1).padStart(5)}  [${chunk.category}] ${chunk.title}`);
  });
  if (retrievalResult.results.length === 0) {
    console.warn('  ⚠️  No chunks scored above threshold — fallback will fire.');
  }
  console.log('📝 Context passed to LLM (%d chars):', context.length, '\n' + context);
  if (answer) console.log('💬 Answer:', answer);
  console.groupEnd();
}
