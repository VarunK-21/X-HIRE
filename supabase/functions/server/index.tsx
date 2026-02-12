import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createHash } from "node:crypto";
import * as kv from "./kv_store.tsx";
import { UNIVERSAL_EXTRACTION_PROMPT_V2 } from "./extraction_prompt_v2.ts";
import {
  assessCertificationRelevance,
  calculateCertificationBonus,
  assessExtracurricularRelevance,
  calculateExtracurricularBonus,
  calculateTotalCertExtraBonus,
  type Certification,
  type Extracurricular
} from "./cert_extra_scoring.ts";
import { generateDomainAnalysis } from "./domain_analysis.ts";
import { generateHumanSummary } from "./human_summary.ts";
import { detectOverqualification, extractJDMaxExperience } from "./overqualification_detection.ts";
import type { DomainAnalysis, HumanSummary, OverqualificationWarning } from "./types.ts";

const app = new Hono();

app.use('*', logger(console.log));

app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');

// Helper function to clean JSON response from markdown code blocks
function cleanJsonResponse(content: string): string {
  let cleaned = content.trim();
  
  // Remove markdown code blocks if present
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '');
  }
  
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.replace(/\s*```$/, '');
  }
  
  return cleaned.trim();
}

// Health check endpoint
app.get("/make-server-83c47fea/health", (c) => {
  return c.json({ 
    success: true, 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: 'v3.4.0', // v3.4.0: Grounded per-skill evidence synthesis for all evidence types (including missing/contextual)
    openai_configured: !!OPENAI_API_KEY
  });
});

// Test endpoint to verify OpenAI model availability
app.get("/make-server-83c47fea/test-models", async (c) => {
  if (!OPENAI_API_KEY) {
    return c.json({ success: false, error: 'OpenAI API key not configured' }, 500);
  }

  const testModels = ['gpt-5.2'];
  const results: any = {};

  for (const model of testModels) {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: 'Say "test"' }],
          max_completion_tokens: 5,
        }),
      });

      if (response.ok) {
        results[model] = { available: true, status: response.status };
      } else {
        const error = await response.text();
        results[model] = { available: false, status: response.status, error };
      }
    } catch (error: any) {
      results[model] = { available: false, error: error.message };
    }
  }

  return c.json({ 
    success: true, 
    timestamp: new Date().toISOString(),
    models_tested: testModels,
    results 
  });
});

function cleanResumeText(rawText: string): string {
  let cleaned = rawText;

  // SPECIAL CASE: Preserve GitHub/GitLab/Git links for detection
  const gitLinks: string[] = [];
  cleaned = cleaned.replace(/(https?:\/\/)?(www\.)?(github\.com|gitlab\.com|bitbucket\.org)\/[^\s]+/gi, (match) => {
    gitLinks.push(match);
    return `[GIT_PROFILE_${gitLinks.length - 1}]`;
  });

  // Remove OTHER URLs but preserve the line structure
  cleaned = cleaned.replace(/https?:\/\/[^\s]+/gi, '');
  cleaned = cleaned.replace(/www\.[^\s]+/gi, '');
  
  // Restore Git links
  gitLinks.forEach((link, i) => {
    cleaned = cleaned.replace(`[GIT_PROFILE_${i}]`, link);
  });
  
  // Remove email addresses
  cleaned = cleaned.replace(/[\w.-]+@[\w.-]+\.\w+/gi, '');
  
  // Remove phone numbers (various formats)
  cleaned = cleaned.replace(/(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/g, '');
  
  // Remove common PDF artifacts and page numbers
  cleaned = cleaned.replace(/Page \d+ of \d+/gi, '');
  
  // Normalize bullet points to standard format
  cleaned = cleaned.replace(/^[\s]*[•●○■□▪▫➤➢→]\s*/gm, '• ');
  
  // Remove excessive blank lines (more than 2 consecutive) but preserve section separation
  cleaned = cleaned.replace(/\n{4,}/g, '\n\n\n');
  
  // Remove excessive spaces within lines but preserve indentation
  cleaned = cleaned.split('\n').map(line => {
    // Preserve leading spaces for indentation
    const leadingSpaces = line.match(/^[\s]*/)?.[0] || '';
    const content = line.trimStart();
    // Collapse multiple spaces within content to single space
    const cleanedContent = content.replace(/\s{2,}/g, ' ');
    return leadingSpaces + cleanedContent;
  }).join('\n');
  
  // Remove lines that are ONLY numbers (page numbers) but keep numbered lists
  cleaned = cleaned.split('\n').filter(line => {
    const trimmed = line.trim();
    // Remove if it's ONLY a number (1-3 digits)
    if (/^\d{1,3}$/.test(trimmed)) return false;
    // Keep everything else including "1. Item" or "2023"
    return true;
  }).join('\n');

  return cleaned.trim();
}

async function callOpenAI(messages: any[], temperature = 0.1, responseFormat?: any, modelOverride?: string) {
  const model = modelOverride || 'gpt-5.2'; // Default model
  
  // o1-preview has special requirements: no temperature, no system messages
  const isO1Model = model === 'o1-preview' || model === 'o1-mini';
  
  // For o1 models, convert system messages to user messages
  let processedMessages = messages;
  if (isO1Model) {
    processedMessages = messages.map((msg: any) => {
      if (msg.role === 'system') {
        return { role: 'user', content: msg.content };
      }
      return msg;
    });
  }
  
  const requestBody: any = {
    model,
    messages: processedMessages,
  };

  // Only add temperature for non-o1 models
  if (!isO1Model) {
    requestBody.temperature = temperature;
  }

  // Only add response_format for non-o1 models
  if (responseFormat && !isO1Model) {
    requestBody.response_format = responseFormat;
  }
  
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error: ${errorText}`);
  }

  const data = await response.json();
  return JSON.parse(cleanJsonResponse(data.choices[0].message.content));
}

app.post("/make-server-83c47fea/extract-pdf", async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return c.json({ success: false, error: 'No file provided' }, 400);
    }

    // Use pdfjs in Deno (server-side)
    const pdfjs = await import('npm:pdfjs-dist@4.4.168');
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    
    let fullText = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      
      // Sort items by Y position (top to bottom), then X position (left to right)
      const items = textContent.items.sort((a: any, b: any) => {
        // Y decreases as you go down the page in PDF coordinates
        const yDiff = Math.abs(b.transform[5] - a.transform[5]);
        if (yDiff > 5) { // Same line threshold
          return b.transform[5] - a.transform[5]; // Sort by Y (top to bottom)
        }
        return a.transform[4] - b.transform[4]; // Sort by X (left to right)
      });
      
      let pageText = '';
      let lastY = -1;
      let lastX = -1;
      
      for (const item of items) {
        const text = item.str;
        const x = item.transform[4];
        const y = item.transform[5];
        const height = item.height;
        
        if (text.trim().length === 0) continue;
        
        // Detect line breaks (significant Y position change)
        if (lastY !== -1 && Math.abs(y - lastY) > height * 0.5) {
          pageText += '\n';
          lastX = -1; // Reset X tracking for new line
        }
        // Detect spacing within same line (significant X gap)
        else if (lastX !== -1 && x - lastX > height * 0.5) {
          pageText += ' ';
        }
        
        pageText += text;
        lastY = y;
        lastX = x + item.width;
      }
      
      fullText += pageText + '\n\n';
    }

    return c.json({ success: true, text: fullText.trim() });
  } catch (error: any) {
    console.error('PDF extraction error:', error);
    return c.json({ success: false, error: error.message || 'PDF extraction failed' }, 500);
  }
});

app.post("/make-server-83c47fea/evaluate", async (c) => {
  try {
    const { resume_text, jd_text } = await c.req.json();

    console.log('=== HYBRID EVALUATION SYSTEM START ===');

    // ====================================================
    // PHASE 0: DETERMINISTIC CACHING FOR CONSISTENCY
    // ====================================================
    // SCORING ALGORITHM VERSION - Increment this when logic changes to invalidate old cache
    // v3.4.0: Grounded per-skill evidence synthesis for all evidence types
    const SCORING_VERSION = 'v3.4.0';
    
    // Generate a hash of resume + JD + version to check if we've evaluated this exact combo before
    const contentHash = createHash('sha256')
      .update(resume_text + '|||' + jd_text + '|||' + SCORING_VERSION)
      .digest('hex');
    
    const cacheKey = `eval_cache_${contentHash}`;
    
    console.log(`\n[PHASE 0] Checking evaluation cache (hash: ${contentHash.substring(0, 12)}..., scoring: ${SCORING_VERSION})`);
    
    // Check if we've evaluated this exact resume+JD before WITH SAME SCORING VERSION
    const cachedResult = await kv.get(cacheKey);
    
    if (cachedResult) {
      console.log('✅ CACHE HIT! Returning previously evaluated result for consistency');
      console.log(`   Cached score: ${cachedResult.result.overall_score}/100`);
      console.log(`   Scoring version: ${SCORING_VERSION}`);
      console.log('   This ensures EXACT same score for same resume+JD');
      return c.json({
        ...cachedResult,
        cache_hit: true,
        scoring_version: SCORING_VERSION,
      });
    }
    
    console.log('❌ CACHE MISS - Performing fresh evaluation');
    console.log('   (This result will be cached for future consistency)');

    // ====================================================
    // PHASE 1: LLM FACT EXTRACTION (SEMANTIC ONLY)
    // ====================================================
    console.log('\n[PHASE 1] LLM Fact Extraction (Semantic Understanding Only)');
    
    const extractionPrompt = `You are a SEMANTIC EXTRACTION system with ML/data science domain expertise. Your job is to understand WHAT THE CANDIDATE ACTUALLY DID, not just match keywords.

IMPORTANT: Return your response as valid JSON only.

🧠 CRITICAL SEMANTIC UNDERSTANDING RULES:

**DEMONSTRATED** = Skill is EXPLICITLY MENTIONED with action verbs OR actively used in work
🔥 **STRICT RULE FOR REST API / BACKEND SKILLS**: If resume says "Built RESTful APIs", "Developed REST API", "Integrated APIs", "API development" → THIS IS **DEMONSTRATED**, NOT CONTEXTUAL!

Examples of DEMONSTRATED:
- "Built recommendation system using Python and Pandas" → Python: DEMONSTRATED, Pandas: DEMONSTRATED
- "Built RESTful APIs for web applications" → REST APIs: DEMONSTRATED (explicit action verb!)
- "Developed REST API using Spring Boot" → REST APIs: DEMONSTRATED, Spring Boot: DEMONSTRATED
- "Integrated third-party APIs" → API integration: DEMONSTRATED
- "Developed ML classifier with scikit-learn achieving 94% accuracy" → scikit-learn: DEMONSTRATED
  - 🔥 ALSO INFER: If it's a classifier with scikit-learn, they likely used Logistic Regression, Random Forest, or similar → Mark as CONTEXTUAL with 90%+ confidence
- "Heart disease prediction model with 89% accuracy" + Skills section lists "Logistic Regression, Random Forest"
  - 🔥 This is CONTEXTUAL evidence (high confidence) because heart disease prediction IS a classification task
- "Data analysis using Python" + Skills section lists "Pandas, NumPy"
  - 🔥 This is CONTEXTUAL (90%+ confidence) because Python data analysis always uses Pandas/NumPy
- "Visualized insights" + Skills lists "Matplotlib"
  - 🔥 This is CONTEXTUAL (85%+ confidence)

⚠️ **CRITICAL: DO NOT OVER-INFER REST APIs FROM GENERAL SKILLS**
❌ WRONG INFERENCES:
- "Proficiency in Java, Python, C++" → Does NOT mean REST API skills (general programming languages)
- "Data Structures & Algorithms" → Does NOT mean REST API skills (CS fundamentals)
- "Development Methodology" → Does NOT mean REST API skills (process knowledge)
- "Testing and debugging techniques" → Does NOT mean REST API skills unless they mention "API testing"
- "Database and SQL" → Does NOT mean REST API skills (databases support APIs but aren't APIs themselves)

✅ CORRECT INFERENCES FOR REST APIs:
- "Backend development using Flask" → REST APIs: CONTEXTUAL (Flask is API framework)
- "Web services" + "Spring Boot" → REST APIs: CONTEXTUAL (Spring Boot implies API work)
- "Microservices architecture" → REST APIs: CONTEXTUAL (microservices use APIs)
- "API testing with Postman" → REST APIs: DEMONSTRATED (explicit API work)

**CONTEXTUAL** (HIGH CONFIDENCE 85-95%) = Technology is strongly implied by the project domain
- ML classification project → Logistic Regression, Random Forest, Decision Trees likely used
- Data analysis project → Pandas, NumPy almost certainly used
- Web scraping project → BeautifulSoup/Scrapy likely used
- Data visualization → Matplotlib/Seaborn likely used
- Database project → SQL almost certainly used

**CONTEXTUAL** (MEDIUM CONFIDENCE 60-84%) = Technology might be used based on context
- "Built web app" → HTML/CSS/JS contextual
- "Deployed on cloud" → AWS/GCP contextual

**LISTED_ONLY** = Skill appears in skills section BUT:
- Project descriptions show NO evidence of use
- No contextual clues that this skill was needed
- Completely disconnected from any work/project described

**INFERRED** (LOW CONFIDENCE <60%) = You think they might have it but weak evidence

🔍 EXTRACTION PROCESS FOR EACH JD SKILL:
1. Search project descriptions for DIRECT mentions of the skill (use exact keyword match for skills like "REST API", "RESTful", "API development")
2. If DIRECTLY MENTIONED with action verbs (Built, Developed, Integrated, Created, Implemented) → **DEMONSTRATED**
3. If not found, look for CONTEXTUAL CLUES:
   - Does any project domain require this skill?
   - Example: "Heart disease prediction" requires classification algorithms
   - Example: "Data analysis" requires Pandas/NumPy
   - Example: "Web scraping" requires BeautifulSoup/Scrapy
   - Example: "Backend development with Flask" implies REST APIs
4. Cross-reference with skills section:
   - If skill is listed AND contextually needed → CONTEXTUAL (high confidence)
   - If skill is listed but NO context where it's needed → LISTED_ONLY
5. Assign confidence based on strength of evidence

🎯 DOMAIN-SPECIFIC INFERENCE RULES:
- **ML Classification Projects** (like heart disease prediction, churn prediction):
  - If they mention accuracy/precision/recall → CONTEXTUAL: Logistic Regression, Random Forest, Decision Trees (90% confidence)
  - If they mention scikit-learn → CONTEXTUAL: Common sklearn algorithms (90% confidence)
  
- **Data Analysis Projects**:
  - If they mention "Python data analysis" → CONTEXTUAL: Pandas, NumPy (95% confidence)
  - If they mention "data visualization" → CONTEXTUAL: Matplotlib, Seaborn (90% confidence)
  
- **Web Projects**:
  - If they mention "web scraping" → CONTEXTUAL: BeautifulSoup, Scrapy, Selenium (85% confidence)
  - If they built web apps → CONTEXTUAL: HTML, CSS, JavaScript (90% confidence)
  
- **Backend/API Projects**:
  - If they mention "Backend development using [Flask/Django/Spring Boot/Express]" → CONTEXTUAL: REST APIs (90% confidence)
  - If they mention "Microservices" or "Web services" → CONTEXTUAL: REST APIs (85% confidence)
  - If they explicitly say "Built RESTful APIs" → **DEMONSTRATED**: REST APIs (100% confidence)
  
- **Database Projects**:
  - If they mention "database", "queries", "data storage" → CONTEXTUAL: SQL (90% confidence)
  - Database skills do NOT imply REST API skills (databases support APIs but aren't APIs)

- **Git/GitHub (SPECIAL RULE - NEVER PENALIZE)**:
  - If resume contains GitHub/GitLab/Bitbucket links → CONTEXTUAL (95% confidence)
  - If resume has ANY project → CONTEXTUAL: Git (95% confidence, version control is universally implied)
  - If resume mentions ANY programming work → CONTEXTUAL: Git (90% confidence)
  - Git/GitHub are UNIVERSAL BASELINE skills for any developer - treat as CONTEXTUAL not LISTED_ONLY

- **Data Structures & Algorithms (DSA) RULE**:
  - If candidate is CS/IT student (education in Computer Science/Software Engineering/IT) → CONTEXTUAL: DSA (90% confidence) - CS curriculum includes DSA
  - If resume lists "DSA" or "Data Structures" in skills → CONTEXTUAL (95% confidence)
  - If candidate uses algorithmic libraries (scikit-learn, ML algorithms, sorting/searching in projects) → CONTEXTUAL: DSA (85% confidence)
  - If candidate has Python/Java/C++ programming projects → INFERRED: DSA (75% confidence) - programming requires DSA knowledge
  - DSA is FOUNDATIONAL - CS students and programmers know it even if not explicitly listed

🎯 **CAREER-STAGE CONTEXTUAL CREDIT (CRITICAL FOR FAIRNESS)**:

**SENIOR DEVELOPERS (10+ years OR "senior" in title):**
- Listed skills in skills section = CONTEXTUAL (80-90% confidence) by default
- Rationale: Senior developers don't pad resumes. If they list it, they have it.
- ONLY mark as "listed_only" if skill is completely unrelated to their domain (e.g., mobile dev listing bioinformatics)
- Skills related to their primary stack (backend → SQL/APIs, data → Python/Pandas) = CONTEXTUAL even if not in projects

**MID-LEVEL (5-10 years):**
- Skills related to their work domain = CONTEXTUAL (70-85% confidence)
- Skills in their tech stack = CONTEXTUAL even without explicit project mention

**EARLY CAREER (2-5 years):**
- Some contextual credit for domain-related skills (60-75% confidence)

**FRESHERS (0-2 years):**
- Need explicit project evidence for most skills
- Exception: Universal skills like Git, DSA with programming languages

📝 REQUIRED OUTPUT STRUCTURE:
{
  "candidate_name": string,
  "total_experience_months": number,  // IMPORTANT: Sum of ONLY work_experience durations. DO NOT include education duration. Students with no jobs = 0 months.
  "career_stage": "fresher" | "early_career" | "mid_level" | "senior",
  "skills": [{
    "skill_name": string,
    "mentioned_in_section": "work_experience" | "projects" | "skills_section" | "education",
    "evidence_source": string (WHERE you found it - can be multiple: "projects, skills_section"),
    "evidence_snippet": string (🔥 CRITICAL: MUST be VERBATIM TEXT copied EXACTLY from the resume. Do NOT generate descriptions! If skill is contextual/inferred, explain WHY you inferred it based on project domain. Examples: "Built RESTful APIs using Flask", "Heart disease prediction using Random Forest", "Listed in skills: Data Structures"),
    "evidence_type": "demonstrated" | "contextual" | "listed_only" | "inferred",
    "usage_depth": "core" | "supporting" | "peripheral",
    "inference_confidence": number (0-100, use 90+ for strong contextual, 85+ for medium contextual, 60-84 for weak contextual)
  }],
  "work_experience": [{
    "company": string,
    "role": string,
    "duration_months": number,
    "technologies": string[],
    "achievements": string[],
    "is_internship": boolean,
    "jd_relevance": "high" | "medium" | "low",
    "jd_relevance_reasoning": string (why this relevance level)
  }],
  "projects": [{
    "name": string,
    "technologies": string[],
    "description": string,
    "has_metrics": boolean,
    "jd_relevance": "high" | "medium" | "low",
    "jd_relevance_reasoning": string (why this relevance level)
  }],
  "education": [{ "degree": string, "institution": string, "year": string }],
  "certifications": [{
    "name": string,
    "issuing_org": string,
    "year": string,
    "domain": string (e.g., "cloud", "data_analytics", "programming", "design", "project_management", "other")
  }],
  "extracurriculars": [{
    "title": string,
    "category": "tech" | "sports" | "community" | "arts" | "academic" | "other",
    "level": "international" | "national" | "state" | "district" | "college" | "school" | "general",
    "achievement_type": string (e.g., "winner", "finalist", "participant", "leadership role", "certification"),
    "year": string,
    "description": string
  }]
}

📋 RESUME TO ANALYZE:
${cleanResumeText(resume_text)}

🎯 JOB DESCRIPTION (REQUIRED SKILLS TO FIND):
${jd_text}

⚠️ CRITICAL RULES: 
- Think like a senior recruiter, not an ATS keyword matcher
- Understand project domains and what they require
- Use high confidence (90+%) for contextual skills that are obviously needed
- Don't mark skills as "listed_only" if there's clear contextual evidence they were used
- **total_experience_months** = Sum of ONLY "work_experience" durations. Education time is NOT work experience!
- Students with no jobs listed = 0 total_experience_months (this is correct, not an error)
- If someone is currently a student with no prior jobs, total_experience_months = 0
- 🔥 **evidence_snippet** MUST be VERBATIM quotes from resume, NEVER generic AI-generated descriptions!`;

    const jdPrompt = `Extract JD requirements as structured facts.

Return STRICT JSON:
{
  "role_title": string,
  "required_experience_months": number,
  "required_skills": [{
    "skill_name": string,
    "criticality": "high" | "medium" | "low"
  }],
  "preferred_skills": string[],
  "company": string,
  "industry": string
}

Job Description:
${cleanResumeText(jd_text)}`;

    const [rawResumeData, rawJdData] = await Promise.all([
      callOpenAI([{ role: 'user', content: extractionPrompt }], 0.05, undefined, 'gpt-5.2'),
      callOpenAI([{ role: 'user', content: jdPrompt }], 0.05, undefined, 'gpt-5.2')
    ]);

    // Add safety defaults to prevent undefined errors
    const resumeData = {
      ...rawResumeData,
      skills: rawResumeData.skills || [],
      work_experience: rawResumeData.work_experience || [],
      projects: rawResumeData.projects || [],
      education: rawResumeData.education || [],
      certifications: rawResumeData.certifications || [],
      extracurricular: rawResumeData.extracurricular || [],
      total_experience_months: rawResumeData.total_experience_months || 0,
    };

    const jdData = {
      ...rawJdData,
      required_skills: rawJdData.required_skills || [],
      must_have_skills: rawJdData.must_have_skills || [],
      nice_to_have_skills: rawJdData.nice_to_have_skills || [],
      preferred_skills: rawJdData.preferred_skills || [],
      responsibilities: rawJdData.responsibilities || [],
    };

    console.log('\n📋 EXTRACTED DATA:');
    console.log(`Candidate: ${resumeData.candidate_name || 'Unknown'}`);
    console.log(`Career Stage: ${resumeData.career_stage || 'unknown'} (${resumeData.total_experience_months} months)`);
    console.log(`Skills: ${resumeData.skills.length}`);
    console.log(`Work: ${resumeData.work_experience.length} roles`);
    console.log(`Projects: ${resumeData.projects.length}`);
    
    console.log('\n🔍 SKILL EVIDENCE BREAKDOWN:');
    resumeData.skills.forEach((s: any) => {
      console.log(`  ${s.skill_name}: ${s.evidence_type} (from ${s.evidence_source})`);
    });

    // ====================================================
    // PHASE 1.5: DOMAIN ANALYSIS (NEW v3.0.0)
    // ====================================================
    console.log('\n[PHASE 1.5] Domain Analysis - ChatGPT-Style Area-by-Area Breakdown');
    
    const domainAnalysis = await generateDomainAnalysis(resumeData, jdData, callOpenAI);
    
    if (domainAnalysis && domainAnalysis.length > 0) {
      console.log(`✓ Domain Analysis completed: ${domainAnalysis.length} domains identified`);
      domainAnalysis.forEach((d: DomainAnalysis) => {
        console.log(`  - ${d.domain_name}: ${d.score}/10 (${d.verdict})`);
      });
    } else {
      console.log('⚠️ Domain analysis not available (non-blocking)');
    }

    // ====================================================
    // PHASE 2: DETERMINISTIC SCORING (BACKEND ONLY)
    // ====================================================
    console.log('\n[PHASE 2] Deterministic Scoring Engine');

    // SECTION 6: CORE SKILL FIT (55% of final score)
    console.log('\n--- CORE SKILL FIT CALCULATION ---');
    console.log('\n🔍 DEBUG: Resume extracted skills:');
    resumeData.skills.forEach((s: any) => {
      console.log(`  - "${s.skill_name}" (${s.evidence_type}, confidence: ${s.inference_confidence}%)`);
    });
    
    console.log('\n🔍 DEBUG: JD required skills:');
    jdData.required_skills.forEach((s: any) => {
      console.log(`  - "${s.skill_name}" (${s.criticality})`);
    });
    
    const criticalityWeights: Record<string, number> = {
      'high': 1.0,
      'medium': 0.6,
      'low': 0.3
    };

    const evidenceStrengths: Record<string, number> = {
      'demonstrated': 1.0,
      'contextual': 0.95,  // CONTEXTUAL with strong inference should be near-perfect - HIGH CONFIDENCE CONTEXTUAL = ALMOST FULL CREDIT
      'listed_only': 0.60, // Listed skills show knowledge, shouldn't be heavily penalized
      'inferred': 0.50,    // High-confidence inference is valuable
      'missing': 0.0
    };

    // UNIVERSAL FUZZY MATCHING FUNCTION (Works for ANY domain, no hardcoded variations)
    function fuzzyMatch(jdSkill: string, resumeSkill: string): boolean {
      const normalize = (str: string) => str.toLowerCase().replace(/[^a-z0-9\s]/g, '');
      const jdNorm = normalize(jdSkill);
      const resumeNorm = normalize(resumeSkill);
      
      // 1. Exact match after normalization
      if (jdNorm === resumeNorm) return true;
      
      // 2. Substring match (either direction)
      if (jdNorm.includes(resumeNorm) || resumeNorm.includes(jdNorm)) return true;
      
      // 3. TOKEN-BASED MATCHING (domain-agnostic)
      // Split into words and check significant overlap
      const jdTokens = jdNorm.split(/\s+/).filter(t => t.length > 0);
      const resumeTokens = resumeNorm.split(/\s+/).filter(t => t.length > 0);
      
      // Remove common filler words that don't add meaning
      const fillerWords = new Set(['basic', 'understanding', 'knowledge', 'concepts', 'of', 'the', 'and', 'or', 'with', 'using', 'for', 'in', 'to']);
      const jdSignificant = jdTokens.filter(t => !fillerWords.has(t));
      const resumeSignificant = resumeTokens.filter(t => !fillerWords.has(t));
      
      // If no significant tokens, fall back to all tokens
      const jdFinal = jdSignificant.length > 0 ? jdSignificant : jdTokens;
      const resumeFinal = resumeSignificant.length > 0 ? resumeSignificant : resumeTokens;
      
      // Calculate overlap: how many JD tokens appear in resume tokens?
      const matchingTokens = jdFinal.filter(jdToken => 
        resumeFinal.some(resumeToken => 
          // Exact token match OR one contains the other (handles plurals, variations)
          jdToken === resumeToken || 
          jdToken.includes(resumeToken) || 
          resumeToken.includes(jdToken)
        )
      );
      
      // Match if at least 70% of significant JD tokens are found in resume
      const overlapRatio = matchingTokens.length / jdFinal.length;
      if (overlapRatio >= 0.7) return true;
      
      // 4. ABBREVIATION HANDLING (bidirectional)
      // Check if one is an abbreviation of the other
      // Example: "ML" matches "machine learning", "API" matches "application programming interface"
      if (jdNorm.length <= 5 || resumeNorm.length <= 5) {
        // One might be an abbreviation
        const longer = jdNorm.length > resumeNorm.length ? jdNorm : resumeNorm;
        const shorter = jdNorm.length > resumeNorm.length ? resumeNorm : jdNorm;
        
        // Check if shorter is initials of longer (e.g., "ml" from "machine learning")
        const longerWords = longer.split(/\s+/);
        const initials = longerWords.map(w => w[0]).join('');
        if (initials === shorter) return true;
        
        // Also check if shorter appears as a word in longer
        if (longerWords.some(w => w === shorter)) return true;
      }
      
      return false;
    }

    function escapeRegExp(value: string): string {
      return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function getSkillTokens(value: string): string[] {
      const stopwords = new Set([
        'basic', 'understanding', 'knowledge', 'concepts', 'concept', 'of', 'the', 'and', 'or',
        'with', 'using', 'for', 'in', 'to', 'skill', 'skills', 'experience'
      ]);
      return value
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .map(t => t.trim())
        .filter(t => t.length >= 2 && !stopwords.has(t));
    }

    function clipText(value: string, maxLen = 170): string {
      const cleaned = value.replace(/\s+/g, ' ').trim();
      if (cleaned.length <= maxLen) return cleaned;
      return `${cleaned.slice(0, maxLen - 3)}...`;
    }

    function collectResumeLines(text: string): string[] {
      return (text || '')
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length >= 3);
    }

    function scoreLineForTerms(line: string, phraseTerms: string[], tokenTerms: string[]): number {
      const lineLower = line.toLowerCase();
      let score = 0;

      for (const phrase of phraseTerms) {
        if (!phrase) continue;
        const phraseLower = phrase.toLowerCase();
        if (lineLower.includes(phraseLower)) score += 4;
      }

      for (const token of tokenTerms) {
        if (!token) continue;
        const tokenRegex = new RegExp(`\\b${escapeRegExp(token)}\\b`, 'i');
        if (tokenRegex.test(line)) score += 1;
      }

      return score;
    }

    function findBestEvidenceLine(lines: string[], phraseTerms: string[], tokenTerms: string[]): string | null {
      let bestLine: string | null = null;
      let bestScore = 0;

      for (const line of lines) {
        const score = scoreLineForTerms(line, phraseTerms, tokenTerms);
        if (score > bestScore) {
          bestScore = score;
          bestLine = line;
        }
      }

      return bestScore > 0 ? bestLine : null;
    }

    function collectStructuredContext(data: any): string[] {
      const lines: string[] = [];

      for (const work of (data.work_experience || [])) {
        const role = work.role || '';
        const company = work.company || '';
        const tech = Array.isArray(work.technologies) ? work.technologies.join(', ') : '';
        const achievements = Array.isArray(work.achievements) ? work.achievements.join('; ') : '';
        const merged = [role && `Role: ${role}`, company && `Company: ${company}`, tech && `Tech: ${tech}`, achievements && `Highlights: ${achievements}`]
          .filter(Boolean)
          .join(' | ');
        if (merged) lines.push(merged);
      }

      for (const project of (data.projects || [])) {
        const name = project.name || '';
        const desc = project.description || '';
        const tech = Array.isArray(project.technologies) ? project.technologies.join(', ') : '';
        const merged = [name && `Project: ${name}`, desc && `Details: ${desc}`, tech && `Tech: ${tech}`]
          .filter(Boolean)
          .join(' | ');
        if (merged) lines.push(merged);
      }

      for (const cert of (data.certifications || [])) {
        const certName = cert.name || '';
        const org = cert.issuing_org || '';
        const domain = cert.domain || '';
        const merged = [certName && `Certification: ${certName}`, org && `Org: ${org}`, domain && `Domain: ${domain}`]
          .filter(Boolean)
          .join(' | ');
        if (merged) lines.push(merged);
      }

      return lines;
    }

    function buildEvidenceSnippet(
      breakdown: any,
      matchedSkill: any,
      resumeLines: string[],
      structuredLines: string[],
      roleTitle: string
    ): string {
      const phraseTerms = Array.from(new Set([
        breakdown.skill,
        breakdown.resume_skill_name,
        matchedSkill?.skill_name
      ].filter(Boolean)));

      const tokenTerms = Array.from(new Set(
        phraseTerms.flatMap((term: string) => getSkillTokens(term))
      ));

      const explicitLine = findBestEvidenceLine(resumeLines, phraseTerms, tokenTerms);
      const contextualLine = findBestEvidenceLine(structuredLines, phraseTerms, tokenTerms);
      const strongestLine = explicitLine || contextualLine;
      const matchedLabel = breakdown.resume_skill_name || matchedSkill?.skill_name || breakdown.skill;

      if (breakdown.evidence_type === 'demonstrated') {
        if (strongestLine) return `Explicit resume evidence: "${clipText(strongestLine)}"`;
        return `Marked as demonstrated via extracted project/work evidence for "${matchedLabel}".`;
      }

      if (breakdown.evidence_type === 'contextual') {
        if (strongestLine) {
          return `Contextual match for "${breakdown.skill}": "${clipText(strongestLine)}" (relevant for ${roleTitle || 'this role'} but not explicitly stated as direct usage).`;
        }
        return `Contextual match inferred from related resume evidence (${matchedLabel}) for ${roleTitle || 'the target role'}.`;
      }

      if (breakdown.evidence_type === 'listed_only') {
        if (strongestLine) {
          return `Listed evidence for "${breakdown.skill}": "${clipText(strongestLine)}"; no direct project/work execution line found.`;
        }
        return `Skill appears listed as "${matchedLabel}" but no explicit usage evidence is found in project/work descriptions.`;
      }

      if (breakdown.evidence_type === 'inferred') {
        if (strongestLine) {
          return `Inferred from related resume signal: "${clipText(strongestLine)}" (indirect evidence for "${breakdown.skill}").`;
        }
        return `Inferred from overall profile and adjacent skills; no direct mention of "${breakdown.skill}" found.`;
      }

      return `No resume evidence found for "${breakdown.skill}" (not identified in skills, projects, work, or certifications) while JD marks it ${breakdown.criticality}-criticality.`;
    }

    let totalCriticalityWeight = 0;
    let totalSkillContribution = 0;
    const skillBreakdown = [];

    for (const reqSkill of (jdData.required_skills || [])) {
      const critWeight = criticalityWeights[reqSkill.criticality || 'medium'];
      totalCriticalityWeight += critWeight;

      // Find matching skill with improved fuzzy matching
      const foundSkill = (resumeData.skills || []).find((s: any) => 
        fuzzyMatch(reqSkill.skill_name, s.skill_name)
      );

      console.log(`\n🔍 Matching "${reqSkill.skill_name}":`);
      if (foundSkill) {
        console.log(`  ✅ FOUND: "${foundSkill.skill_name}" (${foundSkill.evidence_type}, confidence: ${foundSkill.inference_confidence}%)`);
      } else {
        console.log(`  ❌ NOT FOUND in extracted skills`);
      }

      let evidenceStrength = 0;
      let evidenceType = 'missing';

      if (foundSkill) {
        evidenceType = foundSkill.evidence_type;
        evidenceStrength = evidenceStrengths[foundSkill.evidence_type] || 0;
      }

      const skillContribution = critWeight * evidenceStrength;
      totalSkillContribution += skillContribution;

      skillBreakdown.push({
        skill: reqSkill.skill_name,
        criticality: reqSkill.criticality,
        criticality_weight: critWeight,
        evidence_type: evidenceType,
        evidence_strength: evidenceStrength,
        contribution: skillContribution,
        found: !!foundSkill,
        evidence_snippet: foundSkill?.evidence_snippet || null, // Store snippet if available
        resume_skill_name: foundSkill?.skill_name || null // Store actual extracted skill name for snippet generation
      });

      console.log(`  ${reqSkill.skill_name} [${reqSkill.criticality}]: ${evidenceType} → ${critWeight} × ${evidenceStrength} = ${skillContribution.toFixed(3)}`);
    }

    const coreSkillFit = (totalSkillContribution / totalCriticalityWeight) * 100;
    console.log(`\n✓ Core Skill Fit: ${totalSkillContribution.toFixed(3)} / ${totalCriticalityWeight.toFixed(3)} = ${coreSkillFit.toFixed(1)}%`);

    // SECTION 7: SKILL PENALTIES
    console.log('\n--- SKILL PENALTIES ---');
    
    const penalties = [];
    let totalPenalties = 0;

    for (const breakdown of skillBreakdown) {
      let penalty = 0;

      if (breakdown.evidence_type === 'missing') {
        if (breakdown.criticality === 'high') penalty = 15;
        else if (breakdown.criticality === 'medium') penalty = 10;
        else penalty = 4;
        
        penalties.push({
          type: 'missing_skill',
          skill: breakdown.skill,
          severity: -penalty,
          reason: `Required ${breakdown.criticality}-criticality skill missing`
        });
        totalPenalties += penalty;
        console.log(`  ❌ ${breakdown.skill}: MISSING (${breakdown.criticality}) → -${penalty}`);
      } 
      else if (breakdown.evidence_type === 'listed_only') {
        // MINIMAL penalties for listed_only since they now contribute 0.60 to base score
        // If skill is listed in resume, candidate knows it - don't over-penalize!
        if (breakdown.criticality === 'high') penalty = 3;   // Reduced from 5 (was 8)
        else if (breakdown.criticality === 'medium') penalty = 2; // Reduced from 3 (was 5)
        else penalty = 0.5; // Reduced from 1 (was 2)
        
        penalties.push({
          type: 'weak_evidence',
          skill: breakdown.skill,
          severity: -penalty,
          reason: `Skill listed but not demonstrated`
        });
        totalPenalties += penalty;
        console.log(`  ⚠️  ${breakdown.skill}: LISTED ONLY (${breakdown.criticality}) → -${penalty}`);
      }
      else if (breakdown.evidence_type === 'inferred') {
        const foundSkill = resumeData.skills.find((s: any) => 
          s.skill_name.toLowerCase().includes(breakdown.skill.toLowerCase())
        );
        const confidence = foundSkill?.inference_confidence || 50;
        
        // MINIMAL penalties for high-confidence inferred skills since they now contribute 0.50 to base score
        let baseReduction = 0;
        if (confidence >= 90) baseReduction = 0.95;  // 90%+ confidence = almost no penalty
        else if (confidence >= 85) baseReduction = 0.90;  // High confidence gets minimal penalty
        else if (confidence >= 75) baseReduction = 0.80;  // Good confidence
        else if (confidence >= 60) baseReduction = 0.65;
        else if (confidence >= 40) baseReduction = 0.45;
        else baseReduction = 0.25;

        if (breakdown.criticality === 'high') penalty = 8 * (1 - baseReduction);  // Reduced from 12
        else if (breakdown.criticality === 'medium') penalty = 5 * (1 - baseReduction); // Reduced from 8
        else penalty = 2 * (1 - baseReduction); // Reduced from 3

        penalties.push({
          type: 'inferred_skill',
          skill: breakdown.skill,
          severity: -penalty,
          reason: `Skill inferred (confidence: ${confidence}%)`
        });
        totalPenalties += penalty;
        console.log(`  🔮 ${breakdown.skill}: INFERRED ${confidence}% → -${penalty.toFixed(1)}`);
      }
      // NO PENALTY for contextual or demonstrated - they already contribute to base score
      else {
        console.log(`  ✅ ${breakdown.skill}: ${breakdown.evidence_type.toUpperCase()} → no penalty`);
      }
    }

    console.log(`\n✓ Total Skill Penalties: -${totalPenalties.toFixed(1)}`);

    // PROJECT & WORK STRENGTH SCORING
    console.log('\n--- PROJECT & WORK STRENGTH SCORING ---');
    
    const strengthPrompt = `Score each project and work experience for this JD on a 0-10 scale.

IMPORTANT: Return your response as valid JSON only.

🎯 SCORING CRITERIA:

**PROJECTS (0-10 scale):**
- 0-3: Basic/tutorial-level project, minimal complexity
- 4-6: Good project with moderate complexity, some relevance to JD
- 7-8: Strong project with high complexity, directly relevant to JD, shows advanced skills
- 9-10: Exceptional project - production-level, highly relevant, demonstrates mastery

Consider:
- Complexity (algorithms used, data size, architecture)
- JD Relevance (skills demonstrated match JD requirements)
- Impact/Metrics (quantified results, real-world application)
- Innovation (unique approach, advanced techniques)

**WORK EXPERIENCE (0-10 scale):**
- 0-3: Not relevant to JD, low seniority
- 4-6: Some relevance, moderate role
- 7-8: Highly relevant to JD, senior responsibilities
- 9-10: Perfect match - exact role type, industry, and skill set required by JD

Consider:
- JD Relevance (role, industry, skills match)
- Seniority (responsibilities, scope, impact)
- Duration (longer tenures = more mastery)
- Achievements (measurable impact)

📋 DATA TO SCORE:

JD: ${jdData.role_title}
Required Skills: ${jdData.required_skills.map((s: any) => s.skill_name).join(', ')}
Industry: ${jdData.industry}

PROJECTS:
${resumeData.projects.map((p: any, i: number) => `${i+1}. ${p.name}
   Description: ${p.description}
   Technologies: ${p.technologies.join(', ')}
   Has Metrics: ${p.has_metrics}
   JD Relevance: ${p.jd_relevance}`).join('\n\n')}

WORK EXPERIENCE:
${resumeData.work_experience.map((w: any, i: number) => `${i+1}. ${w.role} at ${w.company}
   Duration: ${w.duration_months} months
   Technologies: ${w.technologies.join(', ')}
   Achievements: ${w.achievements.join('; ')}
   JD Relevance: ${w.jd_relevance}`).join('\n\n')}

Return JSON:
{
  "project_scores": [{
    "name": string,
    "strength_score": number (0-10),
    "reasoning": string (2-3 sentences explaining the score)
  }],
  "work_scores": [{
    "role": string,
    "strength_score": number (0-10),
    "reasoning": string (2-3 sentences explaining the score)
  }]
}`;

    const strengthScores = await callOpenAI([{ role: 'user', content: strengthPrompt }], 0.0, undefined, 'gpt-5.2'); // Use gpt-5.2 for project/work scoring
    
    console.log('\n📊 PROJECT STRENGTH SCORES:');
    strengthScores.project_scores?.forEach((p: any) => {
      console.log(`  ${p.name}: ${p.strength_score}/10 - ${p.reasoning}`);
    });
    
    console.log('\n📊 WORK EXPERIENCE STRENGTH SCORES:');
    strengthScores.work_scores?.forEach((w: any) => {
      console.log(`  ${w.role}: ${w.strength_score}/10 - ${w.reasoning}`);
    });

    // Add scores to resume data
    resumeData.projects.forEach((p: any, i: number) => {
      if (strengthScores.project_scores && strengthScores.project_scores[i]) {
        p.strength_score = strengthScores.project_scores[i].strength_score;
        p.strength_reasoning = strengthScores.project_scores[i].reasoning;
      }
    });
    
    resumeData.work_experience.forEach((w: any, i: number) => {
      if (strengthScores.work_scores && strengthScores.work_scores[i]) {
        w.strength_score = strengthScores.work_scores[i].strength_score;
        w.strength_reasoning = strengthScores.work_scores[i].reasoning;
      }
    });

    // SECTION 8: DOMAIN FIT SCORE (35% of final score)
    console.log('\n--- DOMAIN FIT CALCULATION ---');
    
    const impactScores: Record<string, number> = {
      'high': 1.0,
      'medium': 0.6,
      'low': 0.3
    };

    let workDomainScore = 0;
    if (resumeData.work_experience.length > 0) {
      const workContributions = resumeData.work_experience.map((work: any) => {
        const score = impactScores[work.jd_relevance] || 0.3;
        console.log(`  Work: ${work.role} at ${work.company} → ${work.jd_relevance} relevance (${score})`);
        console.log(`    Reasoning: ${work.jd_relevance_reasoning}`);
        return score;
      });
      workDomainScore = workContributions.reduce((a: number, b: number) => a + b, 0) / workContributions.length;
    }

    let projectDomainScore = 0;
    if (resumeData.projects.length > 0) {
      const projectContributions = resumeData.projects.map((proj: any) => {
        const score = impactScores[proj.jd_relevance] || 0.3;
        console.log(`  Project: ${proj.name} → ${proj.jd_relevance} relevance (${score})`);
        console.log(`    Reasoning: ${proj.jd_relevance_reasoning}`);
        return score;
      });
      projectDomainScore = projectContributions.reduce((a: number, b: number) => a + b, 0) / projectContributions.length;
    }

    // Weight work vs projects by career stage
    let workWeight = 0.5;
    let projectWeight = 0.5;
    
    if (resumeData.career_stage === 'fresher') {
      workWeight = 0.1;
      projectWeight = 0.9;
    } else if (resumeData.career_stage === 'early_career') {
      workWeight = 0.35;
      projectWeight = 0.65;
    } else if (resumeData.career_stage === 'mid_level') {
      // Mid-level: Work experience is what matters, projects are secondary/irrelevant
      // FIXED v2.0.0: No penalty for missing projects - their work IS their projects
      workWeight = 1.0;
      projectWeight = 0.0;
    } else if (resumeData.career_stage === 'senior') {
      // Senior: Only work experience matters, projects are completely irrelevant
      // FIXED v2.0.0: No penalty for missing projects - their work IS their projects
      workWeight = 1.0;
      projectWeight = 0.0;
    }

    const domainFit = (workDomainScore * workWeight + projectDomainScore * projectWeight) * 100;
    console.log(`\n✓ Domain Fit: (${workDomainScore.toFixed(2)} × ${workWeight} + ${projectDomainScore.toFixed(2)} × ${projectWeight}) × 100 = ${domainFit.toFixed(1)}%`);
    
    if ((resumeData.career_stage === 'mid_level' || resumeData.career_stage === 'senior') && resumeData.projects.length === 0) {
      console.log(`  ℹ️  ${resumeData.career_stage} with no projects: No penalty applied (work experience is sufficient)`);
    }

    // SECTION 10: EXPERIENCE GAP PENALTY
    console.log('\n--- EXPERIENCE GAP PENALTY ---');
    
    let experienceGapPenalty = 0;
    const expGapMonths = Math.max(0, jdData.required_experience_months - resumeData.total_experience_months);
    const expGapYears = expGapMonths / 12;

    // STRICTER PENALTIES v3.1.0: Experience is critical for job readiness
    // Progressive penalties that reflect severity of experience gap
    if (expGapYears > 0) {
      if (expGapYears <= 0.5) {
        experienceGapPenalty = 3;  // Minor gap (0-6 months)
      } else if (expGapYears <= 1) {
        experienceGapPenalty = 5;  // Small gap (6-12 months)
      } else if (expGapYears <= 2) {
        experienceGapPenalty = 8;  // Moderate gap (1-2 years) - concerning
      } else if (expGapYears <= 3) {
        experienceGapPenalty = 12; // Significant gap (2-3 years) - major concern
      } else if (expGapYears <= 5) {
        experienceGapPenalty = 15; // Major gap (3-5 years) - likely unqualified
      } else {
        experienceGapPenalty = 18; // Critical gap (5+ years) - very unlikely to succeed
      }
      
      penalties.push({
        type: 'experience_gap',
        severity: -experienceGapPenalty,
        reason: `${expGapYears.toFixed(1)} year experience gap`
      });
      
      console.log(`  Required: ${jdData.required_experience_months} months, Has: ${resumeData.total_experience_months} months`);
      console.log(`  Gap: ${expGapYears.toFixed(1)} years → -${experienceGapPenalty}`);
    } else {
      console.log(`  Required: ${jdData.required_experience_months} months, Has: ${resumeData.total_experience_months} months`);
      console.log(`  ✅ No experience gap - candidate meets or exceeds requirement`);
    }

    // BONUS: Work experience when JD doesn't require it (v2.0.0)
    let unexpectedWorkExpBonus = 0;
    if (jdData.required_experience_months === 0 && resumeData.total_experience_months > 0 && 
        resumeData.work_experience.length > 0) {
      // JD is for fresher/entry-level, but candidate has real work experience
      const yearsOfExp = resumeData.total_experience_months / 12;
      if (yearsOfExp >= 2) {
        unexpectedWorkExpBonus = 5; // Significant experience advantage
      } else if (yearsOfExp >= 1) {
        unexpectedWorkExpBonus = 3; // Good experience advantage
      } else {
        unexpectedWorkExpBonus = 2; // Some experience advantage
      }
      console.log(`  🎁 BONUS: JD requires 0 experience, but candidate has ${yearsOfExp.toFixed(1)} years → +${unexpectedWorkExpBonus}`);
    }

    // SECTION 9: ATTRITION LOGIC
    console.log('\n--- ATTRITION ANALYSIS ---');
    
    let attritionPenalty = 0;
    const nonInternshipRoles = (resumeData.work_experience || []).filter((w: any) => !w.is_internship);
    
    // Build comprehensive attrition analysis
    const attritionAnalysis: any = {
      total_roles: (resumeData.work_experience || []).length,
      non_internship_roles: nonInternshipRoles.length,
      average_tenure_months: 0,
      average_tenure_years: 0,
      short_stints_count: 0,
      longest_tenure_months: 0,
      risk_level: 'none', // none, low, medium, high
      risk_reasoning: '',
      penalty_applied: 0,
      job_stability_score: 10, // 0-10 scale
      tenure_breakdown: []
    };
    
    if (nonInternshipRoles.length > 0 && resumeData.career_stage !== 'fresher') {
      const avgTenure = nonInternshipRoles.reduce((sum: number, w: any) => sum + (w.duration_months || 0), 0) / nonInternshipRoles.length;
      const shortStints = nonInternshipRoles.filter((w: any) => (w.duration_months || 0) < 12).length;
      const durations = nonInternshipRoles.map((w: any) => w.duration_months || 0).filter(d => d > 0);
      const longestTenure = durations.length > 0 ? Math.max(...durations) : 0;
      
      attritionAnalysis.average_tenure_months = avgTenure;
      attritionAnalysis.average_tenure_years = avgTenure / 12;
      attritionAnalysis.short_stints_count = shortStints;
      attritionAnalysis.longest_tenure_months = longestTenure;
      
      // Tenure breakdown by role
      attritionAnalysis.tenure_breakdown = nonInternshipRoles.map((w: any) => ({
        role: w.role,
        company: w.company,
        duration_months: w.duration_months,
        duration_years: (w.duration_months / 12).toFixed(1),
        is_short_stint: w.duration_months < 12
      }));
      
      // Calculate job stability score (0-10)
      if (avgTenure >= 36) {
        attritionAnalysis.job_stability_score = 10;
      } else if (avgTenure >= 24) {
        attritionAnalysis.job_stability_score = 8;
      } else if (avgTenure >= 18) {
        attritionAnalysis.job_stability_score = 6;
      } else if (avgTenure >= 12) {
        attritionAnalysis.job_stability_score = 4;
      } else {
        attritionAnalysis.job_stability_score = 2;
      }
      
      // Determine risk level and apply penalty
      if (shortStints >= 2 && avgTenure < 18) {
        attritionPenalty = 4;
        attritionAnalysis.risk_level = 'high';
        attritionAnalysis.penalty_applied = attritionPenalty;
        attritionAnalysis.risk_reasoning = `High attrition risk: ${shortStints} short stints (< 1 year) with average tenure of only ${(avgTenure/12).toFixed(1)} years. This pattern suggests potential job-hopping behavior which may concern recruiters about long-term commitment.`;
        
        penalties.push({
          type: 'attrition_risk',
          severity: -attritionPenalty,
          reason: `Multiple short tenures (avg: ${(avgTenure/12).toFixed(1)} years)`
        });
        console.log(`  ⚠️  ${shortStints} short stints, avg tenure ${(avgTenure/12).toFixed(1)} years → -${attritionPenalty}`);
      } else if (shortStints === 1 && avgTenure < 24) {
        attritionAnalysis.risk_level = 'medium';
        attritionAnalysis.risk_reasoning = `Moderate stability: ${shortStints} short stint detected with average tenure of ${(avgTenure/12).toFixed(1)} years. While not penalized, building longer tenure will strengthen your profile.`;
        console.log(`  ⚠️  Medium risk: ${shortStints} short stint, avg tenure ${(avgTenure/12).toFixed(1)} years (no penalty)`);
      } else if (avgTenure >= 24) {
        attritionAnalysis.risk_level = 'low';
        attritionAnalysis.risk_reasoning = `Strong job stability: Average tenure of ${(avgTenure/12).toFixed(1)} years demonstrates commitment and reliability. This is viewed positively by recruiters.`;
        console.log(`  ✓ Low risk: Strong tenure of ${(avgTenure/12).toFixed(1)} years average`);
      } else {
        attritionAnalysis.risk_level = 'none';
        attritionAnalysis.risk_reasoning = `Acceptable job stability: Average tenure of ${(avgTenure/12).toFixed(1)} years with ${shortStints} short stints. No significant concerns.`;
        console.log(`  ✓ No significant attrition risk`);
      }
    } else if (resumeData.career_stage === 'fresher') {
      attritionAnalysis.risk_level = 'none';
      attritionAnalysis.risk_reasoning = 'No attrition analysis applicable - candidate is in fresher stage with limited or no work history.';
      attritionAnalysis.job_stability_score = null; // N/A for freshers
      console.log(`  ✓ Fresher/no work history - no attrition penalty`);
    } else {
      attritionAnalysis.risk_level = 'none';
      attritionAnalysis.risk_reasoning = 'No work experience available for attrition analysis.';
      attritionAnalysis.job_stability_score = null;
      console.log(`  ✓ No work history - no attrition analysis`);
    }

    // ATS HYGIENE (10% of final score)
    console.log('\n--- ATS HYGIENE ---');
    
    let atsHygiene = 0;
    let atsFactors: string[] = [];
    
    // 1. Keyword matching (40 points max) - based on matched skills
    const totalJdSkills = (jdData.must_have_skills || []).length + (jdData.nice_to_have_skills || []).length;
    const matchedSkills = skillBreakdown.filter((s: any) => s.found && s.evidence_type !== 'missing').length;
    const keywordScore = totalJdSkills > 0 ? (matchedSkills / totalJdSkills) * 40 : 30;
    atsHygiene += keywordScore;
    atsFactors.push(`Keyword match: ${matchedSkills}/${totalJdSkills} skills (${keywordScore.toFixed(1)} pts)`);
    
    // 2. Quantifiable achievements (15 points max)
    let quantifiableCount = 0;
    (resumeData.work_experience || []).forEach((exp: any) => {
      if (exp.achievements && Array.isArray(exp.achievements)) {
        quantifiableCount += exp.achievements.filter((a: string) => 
          /\d+%|\$\d+|[0-9]+x|[0-9]+\+|reduced|increased|improved/i.test(a)
        ).length;
      }
    });
    const quantScore = Math.min(15, quantifiableCount * 3);
    atsHygiene += quantScore;
    atsFactors.push(`Quantified achievements: ${quantifiableCount} found (${quantScore.toFixed(1)} pts)`);
    
    // 3. Formatting consistency (15 points) - assume good since we extracted successfully
    const formatScore = 15;
    atsHygiene += formatScore;
    atsFactors.push(`Format consistency: Clean structure (${formatScore} pts)`);
    
    // 4. Relevant experience years (15 points max)
    const reqYears = jdData.experience_required_years || 0;
    const candYears = resumeData.total_experience_years || 0;
    let expScore = 0;
    if (candYears >= reqYears) {
      expScore = 15;
    } else if (candYears >= reqYears * 0.7) {
      expScore = 10;
    } else if (candYears >= reqYears * 0.5) {
      expScore = 5;
    }
    atsHygiene += expScore;
    atsFactors.push(`Experience match: ${candYears}yr vs ${reqYears}yr required (${expScore} pts)`);
    
    // 5. Education/Certifications presence (15 points max)
    let credScore = 0;
    if (resumeData.education && resumeData.education.length > 0) credScore += 5;
    if (resumeData.certifications && resumeData.certifications.length > 0) credScore += 10;
    else credScore += 5; // Give partial credit even without certs
    atsHygiene += credScore;
    atsFactors.push(`Credentials: ${resumeData.certifications?.length || 0} certs (${credScore} pts)`);
    
    // Cap at 100
    atsHygiene = Math.min(100, atsHygiene);
    
    console.log(`  ✓ ATS Hygiene Score: ${atsHygiene.toFixed(1)}%`);
    atsFactors.forEach(f => console.log(`    - ${f}`));

    // SECTION 11: COMPENSATION LOGIC
    console.log('\n--- COMPENSATION LOGIC ---');
    
    let compensation = 0;

    // Strong projects compensate experience gap (only for freshers/early_career)
    if (expGapYears > 1 && projectDomainScore >= 0.8 && resumeData.projects.length >= 2 && 
        (resumeData.career_stage === 'fresher' || resumeData.career_stage === 'early_career')) {
      const compAmount = Math.min(experienceGapPenalty * 0.6, 4);
      compensation += compAmount;
      console.log(`  ✓ Strong projects (${resumeData.projects.length}) compensate exp gap: +${compAmount.toFixed(1)}`);
    }

    // REMOVED v2.0.0: No longer needed - mid/senior are no longer penalized for missing projects

    // Strong work compensates weak skill listing
    if (workDomainScore >= 0.8 && totalPenalties > 15) {
      const compAmount = Math.min(3, totalPenalties * 0.15);
      compensation += compAmount;
      console.log(`  ✓ Strong work compensates skill penalties: +${compAmount.toFixed(1)}`);
    }

    // Add unexpected work experience bonus
    if (unexpectedWorkExpBonus > 0) {
      compensation += unexpectedWorkExpBonus;
      console.log(`  ✓ Unexpected work experience bonus: +${unexpectedWorkExpBonus}`);
    }

    console.log(`\n✓ Total Compensation: +${compensation.toFixed(1)}`);

    // SECTION 11.5: CERTIFICATION & EXTRACURRICULAR BONUS (v2.0.0)
    console.log('\n--- CERTIFICATION & EXTRACURRICULAR SCORING ---');
    
    let certificationBonus = 0;
    let extracurricularBonus = 0;
    let certificationDetails = [];
    let extracurricularDetails = [];
    
    // Process certifications
    if (resumeData.certifications && resumeData.certifications.length > 0) {
      console.log(`  📜 Found ${resumeData.certifications.length} certification(s)`);
      
      const certAssessments = [];
      for (const cert of resumeData.certifications) {
        const assessment = await assessCertificationRelevance(
          cert,
          jd_text,
          jdData.required_skills.map((s: any) => s.skill_name),
          callOpenAI
        );
        certAssessments.push(assessment);
        console.log(`    • ${cert.name} (${cert.issuing_org}): ${assessment.relevance} relevance`);
      }
      
      const certResult = calculateCertificationBonus(resumeData.certifications, certAssessments);
      certificationBonus = certResult.capped_bonus;
      certificationDetails = certResult.details;
      console.log(`  ✓ Certification Bonus: +${certificationBonus.toFixed(1)} (uncapped: ${certResult.total_bonus.toFixed(1)})`);
    } else {
      console.log(`  ℹ️  No certifications found`);
    }
    
    // Process extracurriculars
    if (resumeData.extracurriculars && resumeData.extracurriculars.length > 0) {
      console.log(`  🏆 Found ${resumeData.extracurriculars.length} extracurricular(s)`);
      
      const extraAssessments = [];
      for (const extra of resumeData.extracurriculars) {
        const assessment = await assessExtracurricularRelevance(
          extra,
          jd_text,
          jdData.role || 'the role',
          callOpenAI
        );
        extraAssessments.push(assessment);
        console.log(`    • ${extra.title} (${extra.level}): ${assessment.relevance} relevance`);
      }
      
      const extraResult = calculateExtracurricularBonus(resumeData.extracurriculars, extraAssessments);
      extracurricularBonus = extraResult.capped_bonus;
      extracurricularDetails = extraResult.details;
      console.log(`  ✓ Extracurricular Bonus: +${extracurricularBonus.toFixed(1)} (uncapped: ${extraResult.total_bonus.toFixed(1)})`);
    } else {
      console.log(`  ℹ️  No extracurriculars found`);
    }
    
    // Calculate combined bonus with cap
    const combinedCertExtra = calculateTotalCertExtraBonus(certificationBonus, extracurricularBonus);
    const totalCertExtraBonus = combinedCertExtra.capped_total;
    
    console.log(`  🎯 TOTAL Cert+Extra Bonus: +${totalCertExtraBonus.toFixed(1)} (cap: 10 pts)`);
    if (combinedCertExtra.combined_total > 10) {
      console.log(`  ⚠️  Bonus capped: ${combinedCertExtra.combined_total.toFixed(1)} → 10 pts`);
    }

    // SECTION 12: FINAL SCORE CONSTRUCTION
    console.log('\n--- FINAL SCORE CONSTRUCTION ---');
    
    const baseScore = (
      (coreSkillFit * 0.55) +
      (domainFit * 0.35) +
      (atsHygiene * 0.10)
    );

    console.log(`  Base Score = (${coreSkillFit.toFixed(1)} × 0.55) + (${domainFit.toFixed(1)} × 0.35) + (${atsHygiene} × 0.10)`);
    console.log(`             = ${(coreSkillFit * 0.55).toFixed(1)} + ${(domainFit * 0.35).toFixed(1)} + ${(atsHygiene * 0.10).toFixed(1)}`);
    console.log(`             = ${baseScore.toFixed(1)}`);

    const totalNegativePenalties = totalPenalties + experienceGapPenalty + attritionPenalty;
    let finalScore = baseScore - totalNegativePenalties + compensation + totalCertExtraBonus;
    finalScore = Math.max(0, Math.min(100, finalScore));

    console.log(`  Final Score = ${baseScore.toFixed(1)} - ${totalNegativePenalties.toFixed(1)} + ${compensation.toFixed(1)} + ${totalCertExtraBonus.toFixed(1)}`);
    console.log(`              = ${finalScore.toFixed(1)}`);

    // ====================================================
    // PHASE 3: AUDIT & VERIFICATION
    // ====================================================
    console.log('\n[PHASE 3] Audit & Verification Layer');
    
    const auditPrompt = `You are a SENIOR RECRUITER auditing an AI evaluation system. Your job is to FIX extraction mistakes and ensure fairness.

🧠 YOUR AUTHORITY:

✅ YOU MUST FIX THESE COMMON MISTAKES:

1. **Skills listed in resume but marked as "missing"**
   - Search the resume for the skill name (case-insensitive, ignore spaces/dashes)
   - If found ANYWHERE (skills section, projects, work) → UPGRADE to at least "listed_only" or "contextual"

2. **Skills marked "listed_only" but contextually used**
   - If resume has ML classification project + skill is "Random Forest/Logistic Regression" → UPGRADE to "contextual" (90% confidence)
   - If resume has data analysis + skill is "Pandas/NumPy/Matplotlib" → UPGRADE to "contextual" (90% confidence)
   - If resume has web scraping project + skill is "BeautifulSoup/Scrapy" → UPGRADE to "contextual" (85% confidence)

3. **Evidence type mismatches**
   - If skill is in project description → MUST be "demonstrated", not "listed_only"
   - If skill is in work experience → MUST be "demonstrated", not "listed_only"

4. **Domain knowledge inference**
   - Python data science work ALWAYS implies Pandas/NumPy
   - ML classification ALWAYS implies sklearn algorithms (Random Forest, Logistic Regression, etc.)
   - Web scraping ALWAYS implies BeautifulSoup/Requests/Scrapy
   - **CS/IT students ALWAYS know DSA** - it's mandatory curriculum. If candidate is CS student → UPGRADE DSA to \"contextual\" (90%)
   - ML/algorithmic projects (classification, regression, prediction) ALWAYS imply DSA knowledge → UPGRADE to \"contextual\" (85%)
   - Any programming project implies basic DSA → minimum \"inferred\" (70%)

🔍 AUDIT PROCESS:

For EACH skill in the breakdown:
1. Re-check the resume text for the skill (fuzzy match: ignore case, spaces, dashes)
2. If found, determine CORRECT evidence_type:
   - In project/work description → "demonstrated"
   - In skills section + contextually needed → "contextual" (high confidence)
   - In skills section only → "listed_only"
   - Not found anywhere → "missing"
3. Calculate correction points:
   - If upgrading from "missing" to "contextual" on HIGH criticality skill → +10 to +15 points
   - If upgrading from "missing" to "listed_only" on HIGH criticality skill → +7 to +10 points
   - If upgrading from "listed_only" to "contextual" on HIGH criticality skill → +3 to +8 points
   - Scale down proportionally for medium/low criticality

📋 DATA TO AUDIT:

RESUME TEXT (CLEANED):
${cleanResumeText(resume_text)}

EXTRACTED SKILLS FROM RESUME:
${JSON.stringify(resumeData.skills, null, 2)}

JD REQUIRED SKILLS:
${JSON.stringify(jdData.required_skills, null, 2)}

BACKEND SKILL BREAKDOWN (WITH MATCHING):
${JSON.stringify(skillBreakdown, null, 2)}

CURRENT SCORE: ${finalScore.toFixed(1)}/100

⚠️ AUDIT RULES:

1. Search resume text for EXACT skill names (case-insensitive, flexible matching)
2. If extraction missed a skill that's clearly present → FIX IT
3. If extraction marked "listed_only" but context proves usage → UPGRADE to "contextual"
4. Be fair to freshers - strong projects with implicit skills should get credit
5. Don't downgrade without strong evidence of error

Return JSON:
{
  "audit_status": "approved" | "corrections_applied" | "major_errors_found",
  "corrections": [{
    "skill": string (JD skill name),
    "current_evidence_type": string,
    "corrected_evidence_type": string,
    "found_in_resume": boolean,
    "resume_evidence": string (WHERE you found it in resume - quote the text),
    "correction_reasoning": string (why this fix is needed),
    "point_adjustment": number (positive if upgrading, negative if downgrading),
    "criticality": string
  }],
  "final_adjusted_score": number,
  "audit_summary": string (2-3 sentences explaining what was fixed)
}`;

    const auditResult = await callOpenAI([{ role: 'user', content: auditPrompt }], 0.0, undefined, 'gpt-5.2'); // Use gpt-5.2 for AI audit/verification - strong reasoning

    console.log(`\n🔍 Audit Verdict: ${auditResult.audit_status}`);
    console.log(`Audit Summary: ${auditResult.audit_summary}`);

    // APPLY CORRECTIONS TO SKILL BREAKDOWN AND RECALCULATE SCORE
    if (auditResult.corrections && auditResult.corrections.length > 0) {
      console.log('\n⚠️  Audit Corrections Applied:');
      
      let totalCorrections = 0;
      
      for (const correction of auditResult.corrections) {
        console.log(`  ${correction.skill}: ${correction.current_evidence_type} → ${correction.corrected_evidence_type}`);
        console.log(`    Found: ${correction.resume_evidence}`);
        console.log(`    Reasoning: ${correction.correction_reasoning}`);
        console.log(`    Point adjustment: ${correction.point_adjustment > 0 ? '+' : ''}${correction.point_adjustment}`);
        
        // Find and update the skill in breakdown
        const skillIndex = skillBreakdown.findIndex(s => 
          s.skill.toLowerCase().replace(/[^a-z0-9]/g, '') === 
          correction.skill.toLowerCase().replace(/[^a-z0-9]/g, '')
        );
        
        if (skillIndex !== -1) {
          const oldType = skillBreakdown[skillIndex].evidence_type;
          const newType = correction.corrected_evidence_type;
          
          // Update evidence type and strength
          skillBreakdown[skillIndex].evidence_type = newType;
          skillBreakdown[skillIndex].evidence_strength = evidenceStrengths[newType] || 0;
          
          // Recalculate contribution
          const critWeight = skillBreakdown[skillIndex].criticality_weight;
          const newStrength = evidenceStrengths[newType] || 0;
          skillBreakdown[skillIndex].contribution = critWeight * newStrength;
          
          console.log(`    ✓ Updated skill breakdown: ${oldType} → ${newType}, strength: ${newStrength}`);
        }
        
        totalCorrections += correction.point_adjustment;
      }
      
      // Recalculate core skill fit after corrections
      const correctedTotalContribution = skillBreakdown.reduce((sum, s) => sum + s.contribution, 0);
      const correctedCoreSkillFit = (correctedTotalContribution / totalCriticalityWeight) * 100;
      
      console.log(`\n✓ Recalculated Core Skill Fit: ${correctedCoreSkillFit.toFixed(1)}% (was ${coreSkillFit.toFixed(1)}%)`);
      
      // Recalculate penalties based on corrected evidence types
      const correctedPenalties = [];
      let correctedTotalPenalties = 0;
      
      for (const breakdown of skillBreakdown) {
        let penalty = 0;

        if (breakdown.evidence_type === 'missing') {
          if (breakdown.criticality === 'high') penalty = 15;
          else if (breakdown.criticality === 'medium') penalty = 10;
          else penalty = 4;
          
          correctedPenalties.push({
            type: 'missing_skill',
            skill: breakdown.skill,
            severity: -penalty,
            reason: `Required ${breakdown.criticality}-criticality skill missing`
          });
          correctedTotalPenalties += penalty;
        } 
        else if (breakdown.evidence_type === 'listed_only') {
          if (breakdown.criticality === 'high') penalty = 8;
          else if (breakdown.criticality === 'medium') penalty = 5;
          else penalty = 2;
          
          correctedPenalties.push({
            type: 'weak_evidence',
            skill: breakdown.skill,
            severity: -penalty,
            reason: `Skill listed but not demonstrated`
          });
          correctedTotalPenalties += penalty;
        }
      }
      
      // Recalculate final score with corrected values
      const correctedBaseScore = (
        (correctedCoreSkillFit * 0.55) +
        (domainFit * 0.35) +
        (atsHygiene * 0.10)
      );
      
      const correctedTotalNegativePenalties = correctedTotalPenalties + experienceGapPenalty + attritionPenalty;
      finalScore = correctedBaseScore - correctedTotalNegativePenalties + compensation + totalCertExtraBonus;
      finalScore = Math.max(0, Math.min(100, finalScore));
      
      console.log(`\n✓ CORRECTED FINAL SCORE CALCULATION:`);
      console.log(`  Base: ${correctedBaseScore.toFixed(1)} (core: ${correctedCoreSkillFit.toFixed(1)}%, domain: ${domainFit.toFixed(1)}%)`);
      console.log(`  Penalties: -${correctedTotalNegativePenalties.toFixed(1)} (skills: ${correctedTotalPenalties}, exp: ${experienceGapPenalty}, attrition: ${attritionPenalty})`);
      console.log(`  Compensation: +${compensation.toFixed(1)}`);
      console.log(`  Cert/Extra Bonus: +${totalCertExtraBonus.toFixed(1)}`);
      console.log(`  FINAL: ${finalScore.toFixed(1)}`);
      
      // Update penalties array for response
      penalties.length = 0;
      penalties.push(...correctedPenalties);
      if (experienceGapPenalty > 0) {
        penalties.push({
          type: 'experience_gap',
          severity: -experienceGapPenalty,
          reason: `${expGapYears.toFixed(1)} year experience gap`
        });
      }
      if (attritionPenalty > 0) {
        penalties.push({
          type: 'attrition_risk',
          severity: -attritionPenalty,
          reason: `Multiple short tenures`
        });
      }
    }

    console.log(`\n✓ Audit-Approved Final Score: ${finalScore.toFixed(1)}`);

    // Calculate ACTUAL base score and penalties used in final calculation
    // This ensures frontend display matches backend math
    let actualBaseScore = baseScore;
    let actualCoreSkillFit = coreSkillFit;
    let actualPenaltiesTotal = totalNegativePenalties;
    
    // If audit made corrections, recalculate the ACTUAL values used in final score
    if (auditResult.corrections && auditResult.corrections.length > 0) {
      const correctedTotalContribution = skillBreakdown.reduce((sum, s) => sum + s.contribution, 0);
      actualCoreSkillFit = (correctedTotalContribution / totalCriticalityWeight) * 100;
      actualBaseScore = (actualCoreSkillFit * 0.55) + (domainFit * 0.35) + (atsHygiene * 0.10);
      
      // Recalculate actual penalties after corrections
      const correctedSkillPenalties = skillBreakdown.filter(s => 
        s.evidence_type === 'missing' || s.evidence_type === 'listed_only'
      ).reduce((sum, s) => {
        if (s.evidence_type === 'missing') {
          return sum + (s.criticality === 'high' ? 15 : s.criticality === 'medium' ? 10 : 4);
        } else if (s.evidence_type === 'listed_only') {
          return sum + (s.criticality === 'high' ? 8 : s.criticality === 'medium' ? 5 : 2);
        }
        return sum;
      }, 0);
      
      actualPenaltiesTotal = correctedSkillPenalties + experienceGapPenalty + attritionPenalty;
    }

    // ====================================================
    // PHASE 4: EXPLANATION & RECOMMENDATIONS
    // ====================================================
    console.log('\n[PHASE 4] Explanation & Recommendations Generation');
    
    const explanationPrompt = `You are a senior recruiter explaining a resume evaluation to a candidate.

IMPORTANT: Return your response as valid JSON only. No markdown, no code blocks, just raw JSON.

EVALUATION RESULTS:
- Final Score: ${finalScore.toFixed(1)}/100
- Core Skill Fit: ${actualCoreSkillFit.toFixed(1)}%
- Domain Fit: ${domainFit.toFixed(1)}%
- Career Stage: ${resumeData.career_stage}
- Verdict: ${finalScore >= 75 ? 'Strong Match' : finalScore >= 50 ? 'Partial Match' : 'Weak Match'}

SKILL BREAKDOWN:
${skillBreakdown.map(s => `- ${s.skill} (${s.criticality}): ${s.evidence_type}`).join('\n')}

PENALTIES:
${penalties.map(p => `- ${p.type}: ${p.reason}`).join('\n')}

ATTRITION ANALYSIS:
- Risk Level: ${attritionAnalysis.risk_level}
- ${attritionAnalysis.risk_reasoning}

Generate a comprehensive explanation. Return JSON:
{
  "confidence": "high" | "medium" | "low",
  "confidence_reasoning": "why this confidence level (2-3 sentences)",
  "what_helped": ["strength 1", "strength 2", "strength 3"],
  "what_limited": ["limitation 1", "limitation 2", "limitation 3"],
  "why_this_score": "detailed explanation of final score (3-4 sentences)",
  "why_not_90_plus": "honest explanation of what's preventing 90+ score (2-3 sentences)"
}`;

    const explanation = await callOpenAI([{ role: 'user', content: explanationPrompt }], 0.3, undefined, 'gpt-5.2');
    console.log('✓ Explanation generated');

    const improvementsPrompt = `You are a TACTICAL CAREER ADVISOR creating DATA-DRIVEN improvement plans.

IMPORTANT: Return your response as valid JSON only. No markdown, no code blocks, just raw JSON.

📊 CURRENT STATE:
- Final Score: ${finalScore.toFixed(1)}/100
- Career Stage: ${resumeData.career_stage}
- JD Role: ${jdData.role_title}

🎯 SCORING GAP ANALYSIS:
Core Skill Fit: ${actualCoreSkillFit.toFixed(1)}% (Weight: 55%)
Domain Fit: ${domainFit.toFixed(1)}% (Weight: 35%)
ATS Hygiene: ${atsHygiene.toFixed(1)}% (Weight: 10%)

❌ MISSING HIGH-CRITICALITY SKILLS (immediate -15 pts each):
${skillBreakdown.filter(s => s.evidence_type === 'missing' && s.criticality === 'high').map(s => `- ${s.skill}`).join('\n') || '(none)'}

⚠️ MISSING MEDIUM-CRITICALITY SKILLS (-10 pts each):
${skillBreakdown.filter(s => s.evidence_type === 'missing' && s.criticality === 'medium').map(s => `- ${s.skill}`).join('\n') || '(none)'}

📝 WEAK EVIDENCE SKILLS (listed but not demonstrated, -5 to -8 pts each):
${skillBreakdown.filter(s => s.evidence_type === 'listed_only').map(s => `- ${s.skill} (${s.criticality})`).join('\n') || '(none)'}

💰 PENALTIES APPLIED:
${penalties.map(p => `- ${p.reason}: ${p.severity} pts`).join('\n')}

🎓 PROJECTS (current strength scores):
${resumeData.projects.map((p: any) => `- ${p.name}: ${p.strength_score || 'N/A'}/10`).join('\n') || '(no projects)'}

---

🚀 YOUR JOB: Create CONCRETE, MEASURABLE actions that will DIRECTLY increase the score.

**RULES FOR EFFECTIVE IMPROVEMENTS:**
1. **Address ROOT CAUSES**: Target the specific penalties identified above
2. **Quantify Impact**: Calculate estimated score increase (e.g., "Adding TensorFlow project = +8-12 pts")
3. **Be SPECIFIC**: "Build a churn prediction model with 85%+ accuracy using Random Forest and deploy on GitHub" NOT "learn machine learning"
4. **Skill Demonstration**: For weak evidence skills, suggest how to demonstrate them in projects
5. **Project Ideas**: Must use MISSING high-criticality skills + produce GitHub-worthy code + include metrics
6. **ATS Optimization**: Add missing keywords, quantify achievements with metrics (%, $, time saved)
7. **Prioritize by ROI**: High-criticality missing skills = highest ROI

**SCORING MATH TO GUIDE YOU:**
- Adding 1 missing high-criticality skill (demonstrated) = +8-15 pts
- Adding 1 missing medium-criticality skill (demonstrated) = +5-10 pts
- Converting "listed_only" → "demonstrated" via project = +4-8 pts
- Improving project strength 5/10 → 8/10 = +2-4 pts
- Adding quantified metrics to work experience = +1-3 pts
- Reducing attrition risk (if present) = +3-8 pts

**OUTPUT FORMAT (prioritized by impact):**
⚠️ **QUANTITY REQUIREMENTS**: You MUST provide:
- quick_wins_7_days: 3-5 actions (minimum 3, maximum 5)
- path_to_70: 3-5 actions (minimum 3, maximum 5) 
- path_to_80: 2-3 actions (minimum 2, maximum 3)
- path_to_90: 1-2 actions (minimum 1, maximum 2)

**CRITICAL**: Each category must have DIFFERENT actions targeting DIFFERENT skill gaps or penalties. Do not repeat the same suggestion across categories.

{
  "quick_wins_7_days": [
    {
      "action": "Specific, actionable task (e.g., 'Add GitHub profile link with 3+ repositories showcasing Python, Pandas, Scikit-learn')",
      "rationale": "Why this helps + which penalty it addresses",
      "estimated_score_increase": "X-Y pts",
      "priority": "high|medium|low",
      "target_gap": "Which specific missing skill or penalty this addresses"
    },
    // ... MUST HAVE 3-5 items total
  ],
  "path_to_70": [
    {
      "action": "Concrete project or improvement (e.g., 'Build a customer churn prediction model: Use XGBoost + Random Forest, achieve 85%+ AUC, deploy on Streamlit, document in GitHub README with architecture diagram')",
      "rationale": "Demonstrates [missing skill X, Y] which are high-criticality, adds contextual evidence",
      "estimated_score_increase": "X-Y pts",
      "priority": "high|medium|low",
      "target_gap": "Specific skill/penalty being addressed"
    },
    // ... MUST HAVE 3-5 items total
  ],
  "path_to_80": [
    {
      "action": "Advanced demonstration (e.g., 'Participate in a Kaggle competition for [domain], achieve top 25% ranking, document approach with EDA + feature engineering notebook')",
      "rationale": "Shows mastery of [skills], provides competitive validation",
      "estimated_score_increase": "X-Y pts",
      "priority": "high|medium|low",
      "target_gap": "Skill depth + competitive validation"
    },
    // ... MUST HAVE 2-3 items total
  ],
  "path_to_90": [
    {
      "action": "Excellence-level work (e.g., 'Contribute to an open-source ML library (scikit-learn, TensorFlow), get 1+ PR merged, OR publish a technical blog post with 100+ views on advanced [topic]')",
      "rationale": "Demonstrates thought leadership and real-world collaboration",
      "estimated_score_increase": "X-Y pts",
      "priority": "high|medium|low",
      "target_gap": "Industry recognition + advanced expertise"
    },
    // ... MUST HAVE 1-2 items total
  ]
}

⚠️ CRITICAL: Every action MUST be:
1. Verifiable (can be added to resume and re-evaluated)
2. Specific enough to execute (no vague "learn X")
3. Tied to a missing skill or penalty identified above
4. Include estimated score impact based on the scoring math

🔢 **QUANTITY REMINDER**:
- quick_wins_7_days: EXACTLY 3-5 actions (look for different missing skills, different penalties, different improvements)
- path_to_70: EXACTLY 3-5 actions (each targeting different high-priority skills)
- path_to_80: EXACTLY 2-3 actions (advanced skill demonstrations)
- path_to_90: EXACTLY 1-2 actions (thought leadership level)

⚠️ **EDGE CASES**:
- If score is already 70+, "path_to_70" should focus on strengthening existing skills with better projects
- If score is already 80+, focus on "path_to_90" with 2-3 excellence-level suggestions
- Never return empty arrays unless explicitly impossible (e.g., perfect 100 score)`;

    const improvements = await callOpenAI([{ role: 'user', content: improvementsPrompt }], 0.3, undefined, 'gpt-5.2');
    console.log('✓ Improvement paths generated');

    const recommendationsPrompt = `You are a resume consultant providing actionable recommendations.

IMPORTANT: Return your response as valid JSON only. No markdown, no code blocks, just raw JSON.

EVALUATION DATA:
- Score: ${finalScore.toFixed(1)}/100
- Career Stage: ${resumeData.career_stage}
- JD Role: ${jdData.role_title}

Provide specific, actionable recommendations for overall resume improvement and JD-specific optimization.

Return JSON:
{
  "overall_resume": ["recommendation 1", "recommendation 2", "recommendation 3"],
  "jd_specific": ["JD-specific tip 1", "JD-specific tip 2", "JD-specific tip 3"]
}`;

    const recommendations = await callOpenAI([{ role: 'user', content: recommendationsPrompt }], 0.3, undefined, 'gpt-5.2');
    console.log('✓ Recommendations generated');

    // ====================================================
    // PHASE 7: HUMAN SUMMARY (NEW v3.0.0)
    // ====================================================
    console.log('\n[PHASE 7] Human Summary - Elevator Pitch Generation');
    
    const humanSummary = await generateHumanSummary(
      finalScore,
      domainAnalysis,
      resumeData,
      jdData,
      explanation,
      callOpenAI
    );
    
    console.log('✓ Human summary generated');
    console.log(`  Elevator Pitch: "${humanSummary.elevator_pitch}"`);
    console.log(`  Recommendation: "${humanSummary.hiring_recommendation}"`);

    // ====================================================
    // PHASE 8: OVERQUALIFICATION DETECTION (NEW v3.0.0)
    // ====================================================
    console.log('\n[PHASE 8] Overqualification Detection');
    
    const jdMaxExperience = extractJDMaxExperience(jdData);
    const overqualificationWarning = detectOverqualification(
      resumeData.total_experience_months,
      jdMaxExperience,
      jdData
    );
    
    if (overqualificationWarning) {
      console.log(`⚠️ Overqualification detected: ${overqualificationWarning.experience_gap_factor}x over requirement`);
      console.log(`  Candidate: ${Math.floor(overqualificationWarning.candidate_experience_months / 12)} years`);
      console.log(`  JD Max: ${Math.floor(overqualificationWarning.jd_max_experience_months / 12)} years`);
    } else {
      console.log('✓ No overqualification detected');
    }

    const verdict = finalScore >= 75 ? 'strong_match' : finalScore >= 50 ? 'partial_match' : 'weak_match';

    // ====================================================
    // PHASE 9: BUILD GROUNDed EVIDENCE FOR ALL SKILLS (v3.4.0)
    // ====================================================
    console.log('\n[PHASE 9] Grounded evidence synthesis for all JD skills');

    const resumeLines = collectResumeLines(resume_text);
    const structuredLines = collectStructuredContext(resumeData);

    for (const breakdown of skillBreakdown) {
      const matchedSkill = (resumeData.skills || []).find((s: any) =>
        fuzzyMatch(breakdown.skill, s.skill_name) ||
        (breakdown.resume_skill_name && fuzzyMatch(breakdown.resume_skill_name, s.skill_name))
      );

      const snippet = buildEvidenceSnippet(
        breakdown,
        matchedSkill,
        resumeLines,
        structuredLines,
        jdData.role_title || 'this role'
      );

      breakdown.evidence_snippet = snippet;

      if (matchedSkill) {
        matchedSkill.evidence_snippet = snippet;
      }

      console.log(`  ✓ ${breakdown.skill}: ${snippet}`);
    }

    console.log('✓ Grounded evidence synthesis complete');

    // Store evaluation
    const evaluationId = `eval_${Date.now()}`;
    const result = {
      id: evaluationId,
      candidate_name: resumeData.candidate_name,
      timestamp: new Date().toISOString(),
      final_score: finalScore,
      confidence: explanation.confidence,
      verdict,
      career_stage: resumeData.career_stage,
      scoring_breakdown: {
        core_skill_fit: actualCoreSkillFit,  // Use corrected value
        domain_fit: domainFit,
        ats_hygiene: atsHygiene,
        ats_factors: atsFactors,  // NEW: ATS breakdown details
        base_score: actualBaseScore,  // Use corrected value
        penalties: actualPenaltiesTotal,  // Use corrected value
        compensation: compensation,
        certification_bonus: combinedCertExtra.cert_bonus,  // v2.0.0
        extracurricular_bonus: combinedCertExtra.extra_bonus,  // v2.0.0
        total_cert_extra_bonus: totalCertExtraBonus  // v2.0.0
      },
      certifications: {  // v2.0.0
        count: resumeData.certifications?.length || 0,
        details: certificationDetails,
        total_bonus: totalCertExtraBonus
      },
      extracurriculars: {  // v2.0.0
        count: resumeData.extracurriculars?.length || 0,
        details: extracurricularDetails,
        total_bonus: extracurricularBonus
      },
      attrition_analysis: attritionAnalysis,  // Add comprehensive attrition data
      resume_data: resumeData,
      jd_data: jdData,
      skill_breakdown: skillBreakdown,
      penalties,
      explanation,
      improvements,
      recommendations,
      audit_result: auditResult,
      // NEW v3.0.0: Conversational Intelligence Layer
      domain_analysis: domainAnalysis,  // ChatGPT-style area-by-area breakdown
      human_summary: humanSummary,  // Elevator pitch summary
      overqualification_warning: overqualificationWarning,  // Experience mismatch detection
      scoring_version: SCORING_VERSION,
    };

    await kv.set(`evaluation:${evaluationId}`, result);

    // ====================================================
    // CACHE RESULT FOR DETERMINISTIC CONSISTENCY
    // ====================================================
    // Cache this evaluation result so same resume+JD always returns EXACT same score
    await kv.set(cacheKey, { success: true, result });
    console.log(`\n💾 CACHED EVALUATION RESULT (hash: ${contentHash.substring(0, 12)}...)`);
    console.log('   Next evaluation of this exact resume+JD will return IDENTICAL score');

    console.log(`\n✅ EVALUATION COMPLETE: ${finalScore.toFixed(1)}/100 (${verdict})`);
    console.log('=== END ===\n');

    return c.json({ success: true, result, cache_hit: false, scoring_version: SCORING_VERSION });

  } catch (error) {
    console.error('❌ EVALUATION ERROR:', error);
    return c.json({ 
      success: false, 
      error: error.message || 'Evaluation failed' 
    }, 500);
  }
});

app.get("/make-server-83c47fea/evaluation/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const evaluation = await kv.get(`evaluation:${id}`);
    
    if (!evaluation) {
      return c.json({ success: false, error: 'Evaluation not found' }, 404);
    }

    return c.json({ success: true, evaluation });
  } catch (error) {
    console.error('Error fetching evaluation:', error);
    return c.json({ success: false, error: error.message }, 500);
  }
});

app.post("/make-server-83c47fea/shortlist", async (c) => {
  try {
    const { evaluation_id, notes } = await c.req.json();
    
    const evaluation = await kv.get(`evaluation:${evaluation_id}`);
    if (!evaluation) {
      return c.json({ success: false, error: 'Evaluation not found' }, 404);
    }

    const shortlistEntry = {
      evaluation_id,
      candidate_name: evaluation.candidate_name,
      score: evaluation.final_score,
      jd_title: evaluation.jd_data.role_title,
      timestamp: new Date().toISOString(),
      notes: notes || '',
    };

    await kv.set(`shortlist:${evaluation_id}`, shortlistEntry);

    return c.json({ success: true, message: 'Candidate shortlisted' });
  } catch (error) {
    console.error('Error shortlisting candidate:', error);
    return c.json({ success: false, error: error.message }, 500);
  }
});

app.get("/make-server-83c47fea/shortlisted", async (c) => {
  try {
    const shortlisted = await kv.getByPrefix('shortlist:');
    return c.json({ success: true, shortlisted });
  } catch (error) {
    console.error('Error fetching shortlisted candidates:', error);
    return c.json({ success: false, error: error.message }, 500);
  }
});

app.delete("/make-server-83c47fea/shortlist/:id", async (c) => {
  try {
    const id = c.req.param('id');
    await kv.del(`shortlist:${id}`);
    return c.json({ success: true, message: 'Removed from shortlist' });
  } catch (error) {
    console.error('Error removing from shortlist:', error);
    return c.json({ success: false, error: error.message }, 500);
  }
});

// Compare multiple resumes against one JD using FULL evaluation pipeline
app.post("/make-server-83c47fea/compare", async (c) => {
  try {
    const { resumes, jd_text } = await c.req.json();

    if (!resumes || !Array.isArray(resumes) || resumes.length < 2) {
      return c.json({ success: false, error: 'Please provide at least 2 resumes' }, 400);
    }

    if (resumes.length > 10) {
      return c.json({ success: false, error: 'Maximum 10 resumes allowed' }, 400);
    }

    if (!jd_text?.trim()) {
      return c.json({ success: false, error: 'Job description is required' }, 400);
    }

    console.log(`🔍 Comparing ${resumes.length} candidates against JD`);

    // Extract JD once (shared for all candidates)
    const jdExtractionPrompt = UNIVERSAL_EXTRACTION_PROMPT_V2(jd_text, jd_text);

    const jdResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-5.2',
        messages: [
          { role: 'system', content: 'You are an expert technical recruiter analyzing job descriptions.' },
          { role: 'user', content: jdExtractionPrompt }
        ],
        temperature: 0.3,
      }),
    });

    const jdData = await jdResponse.json();
    
    if (!jdData.choices || !jdData.choices[0] || !jdData.choices[0].message) {
      throw new Error('Invalid response from OpenAI for JD extraction');
    }
    
    let jdParsed;
    try {
      const jdContent = cleanJsonResponse(jdData.choices[0].message.content);
      jdParsed = JSON.parse(jdContent);
      console.log('✅ JD parsed successfully');
    } catch (parseError) {
      console.error('❌ Failed to parse JD response:', parseError);
      console.error('Raw JD content:', jdData.choices[0].message.content.substring(0, 500));
      throw new Error(`Failed to parse job description: ${parseError.message}`);
    }

    // Evaluate each resume in parallel
    const evaluationPromises = resumes.map(async (resume: any, index: number) => {
      try {
        console.log(`📄 Evaluating candidate ${index + 1}: ${resume.name}`);
        
        // Extract resume - Pass JD required skills for name alignment
        const jdRequiredSkills = jdParsed.required_skills || [];
        const resumeExtractionPrompt = UNIVERSAL_EXTRACTION_PROMPT_V2(resume.text, jd_text, jdRequiredSkills);

        const resumeResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: 'gpt-5.2',
            messages: [
              { role: 'system', content: 'You are an expert technical recruiter analyzing resumes.' },
              { role: 'user', content: resumeExtractionPrompt }
            ],
            temperature: 0.3,
          }),
        });

        const resumeData = await resumeResponse.json();
        
        if (!resumeData.choices || !resumeData.choices[0] || !resumeData.choices[0].message) {
          throw new Error(`Invalid response from OpenAI for resume: ${resume.name}`);
        }
        
        let resumeParsed;
        try {
          const resumeContent = cleanJsonResponse(resumeData.choices[0].message.content);
          resumeParsed = JSON.parse(resumeContent);
          console.log(`✅ Resume parsed: ${resume.name}`);
        } catch (parseError) {
          console.error(`❌ Failed to parse resume ${resume.name}:`, parseError);
          console.error('Raw resume content:', resumeData.choices[0].message.content.substring(0, 500));
          throw new Error(`Failed to parse resume ${resume.name}: ${parseError.message}`);
        }

        // Calculate scores (simplified version for comparison)
        const mustHaveSkills = jdParsed.skills_required?.must_have || [];
        const niceToHaveSkills = jdParsed.skills_required?.nice_to_have || [];
        const candidateSkills = (resumeParsed.technical_skills || []).map((s: any) => 
          typeof s === 'string' ? s.toLowerCase() : (s.skill_name || '').toLowerCase()
        );

        let mustHaveMatched = 0;
        let niceToHaveMatched = 0;

        mustHaveSkills.forEach((skill: string) => {
          if (candidateSkills.some((cs: string) => cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs))) {
            mustHaveMatched++;
          }
        });

        niceToHaveSkills.forEach((skill: string) => {
          if (candidateSkills.some((cs: string) => cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs))) {
            niceToHaveMatched++;
          }
        });

        const coreSkillFit = mustHaveSkills.length > 0 
          ? (mustHaveMatched / mustHaveSkills.length) * 100 
          : 0;

        const domainFit = niceToHaveSkills.length > 0
          ? (niceToHaveMatched / niceToHaveSkills.length) * 100
          : 50;

        // ATS Hygiene calculation
        const totalSkills = mustHaveSkills.length + niceToHaveSkills.length;
        const totalMatched = mustHaveMatched + niceToHaveMatched;
        const keywordMatch = totalSkills > 0 ? (totalMatched / totalSkills) * 40 : 0;

        const quantifiedAchievements = resumeParsed.projects?.filter((p: any) => 
          /\d+%|\d+x|\$\d+|reduced|increased|improved/i.test(p.description)
        ).length || 0;
        const achievementScore = Math.min(quantifiedAchievements * 3, 15);

        const formatScore = 15; // Assume good format if extracted
        
        const requiredYears = jdParsed.experience_required?.min_years || 0;
        const candidateYears = resumeParsed.years_of_experience || 0;
        let experienceScore = 0;
        if (candidateYears >= requiredYears) experienceScore = 15;
        else if (candidateYears >= requiredYears * 0.7) experienceScore = 10;
        else if (candidateYears >= requiredYears * 0.5) experienceScore = 5;

        const hasEducation = resumeParsed.education?.length > 0;
        const hasCertifications = resumeParsed.certifications?.length > 0;
        const credentialsScore = (hasEducation ? 5 : 0) + (hasCertifications ? 10 : 5);

        const atsHygieneScore = Math.min(keywordMatch + achievementScore + formatScore + experienceScore + credentialsScore, 100);

        // Final score calculation
        const baseScore = (coreSkillFit * 0.55) + (domainFit * 0.35) + (atsHygieneScore * 0.10);

        // Generate strengths and weaknesses
        const strengths: string[] = [];
        const weaknesses: string[] = [];

        if (mustHaveMatched >= mustHaveSkills.length * 0.8) {
          strengths.push(`Strong match on core skills (${mustHaveMatched}/${mustHaveSkills.length})`);
        } else {
          weaknesses.push(`Missing ${mustHaveSkills.length - mustHaveMatched} core skills`);
        }

        if (candidateYears >= requiredYears) {
          strengths.push(`${candidateYears} years experience meets requirement`);
        } else {
          weaknesses.push(`Only ${candidateYears} years vs ${requiredYears} required`);
        }

        if (hasCertifications) {
          strengths.push(`Has ${resumeParsed.certifications.length} relevant certifications`);
        }

        if (quantifiedAchievements > 3) {
          strengths.push(`${quantifiedAchievements} quantified achievements`);
        } else {
          weaknesses.push('Limited quantifiable achievements');
        }

        // Ensure we have at least some content
        if (strengths.length === 0) strengths.push('Meets basic requirements');
        if (weaknesses.length === 0) weaknesses.push('No major gaps identified');

        return {
          candidate_name: resume.name.replace(/\.(pdf|docx|txt)$/i, ''),
          final_score: baseScore,
          core_skill_fit: coreSkillFit,
          domain_fit: domainFit,
          years_of_experience: candidateYears,
          ats_hygiene_score: atsHygieneScore,
          strengths,
          weaknesses,
        };
      } catch (error) {
        console.error(`❌ Error evaluating ${resume.name}:`, error);
        console.error(`Error details: ${error.message}`);
        return {
          candidate_name: resume.name.replace(/\.(pdf|docx|txt)$/i, ''),
          final_score: 0,
          core_skill_fit: 0,
          domain_fit: 0,
          years_of_experience: 0,
          ats_hygiene_score: 0,
          strengths: [],
          weaknesses: [`Evaluation failed: ${error.message || 'Unknown error'}`],
        };
      }
    });

    const results = await Promise.all(evaluationPromises);

    // Sort by final score descending
    results.sort((a, b) => b.final_score - a.final_score);

    // Add rankings
    const rankedResults = results.map((result, index) => ({
      ...result,
      rank: index + 1,
      best_fit_reason: index === 0 
        ? `Highest overall score (${result.final_score.toFixed(1)}) with strong core skill match (${result.core_skill_fit.toFixed(1)}%)` 
        : undefined,
    }));

    console.log(`✅ Comparison complete. Best fit: ${rankedResults[0].candidate_name}`);

    return c.json({ 
      success: true, 
      results: rankedResults,
      total_candidates: resumes.length,
    });

  } catch (error) {
    console.error('❌ Error in comparison:', error);
    console.error('Error stack:', error.stack);
    
    let errorMessage = error.message || 'Unknown error occurred';
    
    // Provide more helpful error messages for common issues
    if (error.message?.includes('JSON')) {
      errorMessage = 'Failed to parse AI response. Please try again.';
    } else if (error.message?.includes('OpenAI')) {
      errorMessage = 'AI service error. Please check API key and try again.';
    }
    
    return c.json({ success: false, error: errorMessage }, 500);
  }
});

// Cache management endpoint - clear evaluation cache
app.post("/make-server-83c47fea/clear-cache", async (c) => {
  try {
    console.log('\n🗑️  CLEARING EVALUATION CACHE...');
    
    // Get all cache keys
    const allCacheKeys = await kv.getByPrefix('eval_cache_');
    
    if (allCacheKeys.length === 0) {
      console.log('   No cached evaluations found');
      return c.json({ 
        success: true, 
        message: 'No cache to clear',
        cleared_count: 0 
      });
    }
    
    // Delete all cache entries
    const keysToDelete = allCacheKeys.map((item: any) => item.key);
    await kv.mdel(keysToDelete);
    
    console.log(`   ✅ Cleared ${keysToDelete.length} cached evaluation(s)`);
    console.log('   Next evaluation will use updated scoring logic\n');
    
    return c.json({ 
      success: true, 
      message: `Cleared ${keysToDelete.length} cached evaluation(s)`,
      cleared_count: keysToDelete.length
    });
  } catch (error) {
    console.error('Error clearing cache:', error);
    return c.json({ success: false, error: error.message }, 500);
  }
});

Deno.serve(app.fetch);