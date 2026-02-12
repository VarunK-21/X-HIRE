/**
 * Domain Analysis Module (v3.0.0)
 * Provides ChatGPT-style conversational area-by-area breakdown
 */

import type { DomainAnalysis } from './types.ts';

export async function generateDomainAnalysis(
  resumeData: any,
  jdData: any,
  callOpenAI: (messages: any[], temperature?: number) => Promise<any>
): Promise<DomainAnalysis[]> {
  
  const domainAnalysisPrompt = `You are a SENIOR RECRUITER with deep technical knowledge across ALL domains. Your job is to break down the JD requirements into MAJOR TECHNICAL AREAS and evaluate the candidate's fit for EACH area conversationally, just like a human recruiter would explain to a hiring manager.

IMPORTANT: Return your response as valid JSON only. No markdown, no code blocks, just raw JSON.

🎯 YOUR TASK:
1. Identify 4-6 MAJOR TECHNICAL DOMAINS/AREAS from the JD (e.g., "Backend Engineering Core", "AI/Machine Learning", "Database Systems", "API Development", "Cloud Infrastructure")
2. For EACH domain, provide a ChatGPT-style conversational breakdown:
   - What the JD wants in this area
   - What evidence the candidate has
   - Score 0-10 (be realistic, not inflated)
   - Conversational reasoning (like "This means the candidate has...")
   - Business value explanation
   - Gap analysis if weak/missing

🧠 CRITICAL PRINCIPLES:

**Domain Identification Rules:**
- Identify BROAD technical areas, not individual skills
- Each domain should group 2-5 related skills/requirements
- Think like a human: "Backend Core" not "Python + SQL + APIs separately"
- Typical domains: Backend, Frontend, ML/AI, Data Analysis, DevOps, APIs, Databases, Cloud, etc.
- Adapt to the JD - don't force domains that aren't relevant

**Scoring Guidelines (0-10 scale like ChatGPT):**
- 9-10: EXCEPTIONAL - Deep expertise, multiple strong examples
- 8-8.5: STRONG - Clear demonstrated experience, production-ready
- 7-7.5: GOOD - Solid competency, some demonstrated work
- 6-6.5: IMPLIED - Some evidence but not fully demonstrated
- 4-5.5: WEAK - Limited or surface-level evidence
- 2-3.5: VERY WEAK - Barely any evidence, mentioned but not used
- 0-1.5: MISSING - No evidence at all

**Verdict Guidelines:**
- "strong": Score 8+ (proven expertise, multiple examples)
- "good": Score 7-7.9 (clear competency, demonstrated)
- "implied": Score 6-6.9 (has some exposure but unclear depth)
- "weak": Score 4-5.9 (limited evidence, surface-level)
- "missing": Score 0-3.9 (no meaningful evidence)

**Reasoning Style:**
- Think like ChatGPT's conversational analysis
- Use phrases like "This means...", "This indicates...", "This shows..."
- Connect evidence to real-world capabilities
- Be specific about what the evidence proves (and doesn't prove)

🔍 Example Output Format:

{
  "domains": [
    {
      "domain_name": "Backend Engineering Core",
      "score": 8.5,
      "verdict": "strong",
      "jd_requirement": "Design, develop, and maintain scalable backend systems with Python and databases",
      "candidate_evidence": [
        "Backend Developer role for 6 years at TechCorp",
        "Built features that increased user engagement by 25%",
        "Set up database systems and testing frameworks",
        "Worked with SQL and backend development"
      ],
      "semantic_reasoning": "👉 This candidate has 6 years of production backend experience, not just theoretical knowledge. The engagement metrics (25% increase) prove they built features at scale. Setting up database systems and testing frameworks shows they understand the full backend lifecycle - not just writing code, but architecting systems. This is real backend engineering expertise.",
      "business_value": "This level of backend experience means: Faster onboarding (won't need hand-holding), fewer bugs in production (has seen edge cases), can mentor junior devs, understands scalability and performance from experience. This is a mature backend engineer who can hit the ground running.",
      "gap_analysis": null
    },
    {
      "domain_name": "AI/Machine Learning",
      "score": 2.0,
      "verdict": "missing",
      "jd_requirement": "Build AI-driven applications, understand ML concepts, work with ML models",
      "candidate_evidence": [],
      "semantic_reasoning": "❌ The resume shows ZERO ML/AI work. No ML projects, no data science experience, no AI-related technologies mentioned. This is a traditional backend/software engineer, not someone with AI/ML background.",
      "business_value": "For a role emphasizing 'AI-driven applications', this is a critical gap. The candidate would need significant upskilling in ML fundamentals, model training, data preprocessing, and AI system architecture. This isn't a weekend course - it's 3-6 months of learning.",
      "gap_analysis": "Missing: ML algorithms (regression, classification, neural networks), ML frameworks (TensorFlow, PyTorch, scikit-learn), data science workflows, model evaluation, AI system design. No evidence of working with training data, model deployment, or AI-driven features."
    }
  ]
}

📋 DATA TO ANALYZE:

**Job Description:**
Role: ${jdData.role_title || 'Not specified'}
Required Skills: ${(jdData.required_skills || []).map((s: any) => `${s.skill_name} (${s.criticality})`).join(', ') || 'None specified'}
Responsibilities: ${(jdData.responsibilities || []).join('; ') || 'None specified'}

**Candidate Resume Data:**
Career Stage: ${resumeData.career_stage || 'Not specified'} (${resumeData.total_experience_months || 0} months experience)

Work Experience:
${(resumeData.work_experience || []).map((w: any) => 
  `- ${w.role || 'Unknown Role'} at ${w.company || 'Unknown Company'} (${w.duration_months || 0} months): ${w.technologies?.join(', ') || 'N/A'}`
).join('\n') || '(no work experience listed)'}

Projects:
${(resumeData.projects || []).map((p: any) => 
  `- ${p.name || 'Unnamed Project'}: ${p.technologies?.join(', ') || 'N/A'} - ${p.description || 'No description'}`
).join('\n') || '(no projects listed)'}

Skills Extracted:
${(resumeData.skills || []).map((s: any) => 
  `- ${s.skill_name || 'Unknown Skill'}: ${s.evidence_type || 'unknown'} (confidence: ${s.inference_confidence || 0}%) - "${s.evidence_snippet || 'No snippet'}"`
).join('\n') || '(no skills extracted)'}

⚠️ CRITICAL REQUIREMENTS:
1. Identify 4-6 major domains (not more, not fewer)
2. Each domain must have realistic scores (not all 9s or 10s)
3. Be conversational but accurate (don't oversell or undersell)
4. Provide specific evidence bullets (not vague statements)
5. Explain what evidence MEANS for the role (semantic reasoning)
6. Only populate gap_analysis for weak/missing verdicts

🎯 QUALITY CHECKS:
- Does this sound like a human recruiter explaining to a hiring manager? ✅
- Are scores realistic based on evidence (not inflated)? ✅
- Is semantic reasoning specific and insightful (not generic)? ✅
- Does business value explain WHY this matters? ✅

Return ONLY the JSON object with "domains" array. No additional text.`;

  try {
    const domainResponse = await callOpenAI([{ role: 'user', content: domainAnalysisPrompt }], 0.2, undefined, 'gpt-5.2');
    return domainResponse.domains || [];
  } catch (error) {
    console.error('Domain analysis generation failed:', error);
    return [];
  }
}