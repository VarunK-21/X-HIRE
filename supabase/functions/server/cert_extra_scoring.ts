// v2.0.0 Certification and Extracurricular Scoring Logic

export interface Certification {
  name: string;
  issuing_org: string;
  year: string;
  domain: string;
}

export interface Extracurricular {
  title: string;
  category: "tech" | "sports" | "community" | "arts" | "academic" | "other";
  level: "international" | "national" | "state" | "district" | "college" | "school" | "general";
  achievement_type: string;
  year: string;
  description: string;
}

export interface CertificationScore {
  certification: Certification;
  relevance: "HIGH" | "MEDIUM" | "LOW" | "NONE";
  reasoning: string;
  bonus_points: number;
  skills_strengthened: string[];
}

export interface ExtracurricularScore {
  extracurricular: Extracurricular;
  base_score: number;
  relevance: "HIGH" | "MEDIUM" | "LOW";
  relevance_multiplier: number;
  final_bonus: number;
  reasoning: string;
}

/**
 * Assess certification relevance to job description using LLM
 */
export async function assessCertificationRelevance(
  cert: Certification,
  jdText: string,
  requiredSkills: string[],
  callOpenAI: (messages: any[], temp?: number) => Promise<any>
): Promise<{ relevance: "HIGH" | "MEDIUM" | "LOW" | "NONE"; reasoning: string; skills_strengthened: string[] }> {
  const prompt = `You are assessing how relevant a certification is to a job description.

JOB DESCRIPTION:
${jdText}

REQUIRED SKILLS:
${requiredSkills.join(', ')}

CERTIFICATION:
Name: ${cert.name}
Issuing Org: ${cert.issuing_org}
Domain: ${cert.domain}

TASK: Assess relevance level.

RELEVANCE LEVELS:
- HIGH: Certification directly matches a required skill or domain
- MEDIUM: Certification is in a related domain or supports required skills
- LOW: Certification shows general professional development but not directly related
- NONE: Certification is completely unrelated to the job

Also identify which skills (if any) this certification strengthens.

Return JSON:
{
  "relevance": "HIGH" | "MEDIUM" | "LOW" | "NONE",
  "reasoning": "Brief explanation of why",
  "skills_strengthened": ["skill1", "skill2"] (empty array if none)
}`;

  const result = await callOpenAI([{ role: 'user', content: prompt }], 0.1, undefined, 'gpt-5.2');
  return result;
}

/**
 * Calculate certification bonus points
 * Primary: Evidence upgrade (handled in main scoring)
 * Secondary: Relevance bonus
 */
export function calculateCertificationBonus(
  certifications: Certification[],
  relevanceAssessments: { relevance: string; reasoning: string; skills_strengthened: string[] }[]
): { total_bonus: number; details: CertificationScore[]; capped_bonus: number } {
  let total = 0;
  const details: CertificationScore[] = [];

  certifications.forEach((cert, idx) => {
    const assessment = relevanceAssessments[idx];
    let bonus = 0;

    if (assessment.relevance === 'HIGH') bonus = 3;
    else if (assessment.relevance === 'MEDIUM') bonus = 2;
    else if (assessment.relevance === 'LOW') bonus = 1;
    else bonus = 0;

    total += bonus;

    details.push({
      certification: cert,
      relevance: assessment.relevance as any,
      reasoning: assessment.reasoning,
      bonus_points: bonus,
      skills_strengthened: assessment.skills_strengthened
    });
  });

  const capped = Math.min(total, 10); // Cap at +10 pts

  return { total_bonus: total, details, capped_bonus: capped };
}

/**
 * Assess extracurricular relevance to job description using LLM
 */
export async function assessExtracurricularRelevance(
  extra: Extracurricular,
  jdText: string,
  roleTitle: string,
  callOpenAI: (messages: any[], temp?: number) => Promise<any>
): Promise<{ relevance: "HIGH" | "MEDIUM" | "LOW"; reasoning: string }> {
  const prompt = `You are assessing how relevant an extracurricular achievement is to a job.

JOB TITLE: ${roleTitle}

JOB DESCRIPTION:
${jdText}

EXTRACURRICULAR ACHIEVEMENT:
Title: ${extra.title}
Category: ${extra.category}
Level: ${extra.level}
Achievement: ${extra.achievement_type}
Description: ${extra.description}

TASK: Assess relevance level.

RELEVANCE LEVELS:
- HIGH: Directly supports job requirements (e.g., leadership role for manager position, tech hackathon for tech role)
- MEDIUM: Shows transferable soft skills (discipline, teamwork, dedication, problem-solving)
- LOW: Minimal connection to job but shows well-roundedness

Consider:
- Does this achievement demonstrate skills needed for the role?
- Does it show relevant leadership, teamwork, or technical abilities?
- Does the job description value these types of achievements?

Return JSON:
{
  "relevance": "HIGH" | "MEDIUM" | "LOW",
  "reasoning": "Brief explanation"
}`;

  const result = await callOpenAI([{ role: 'user', content: prompt }], 0.1, undefined, 'gpt-5.2');
  return result;
}

/**
 * Calculate base score for extracurricular based on level and category
 */
export function getExtracurricularBaseScore(extra: Extracurricular): number {
  // Base score by level
  let levelScore = 0;
  
  if (extra.level === 'international' || extra.level === 'national') {
    levelScore = 5;
  } else if (extra.level === 'state' || extra.level === 'district') {
    levelScore = 3;
  } else if (extra.level === 'college' || extra.level === 'school') {
    levelScore = 2;
  } else {
    levelScore = 1;
  }

  // Adjust by achievement type
  const achievementLower = extra.achievement_type.toLowerCase();
  if (achievementLower.includes('gold') || achievementLower.includes('winner') || achievementLower.includes('1st')) {
    levelScore += 1;
  } else if (achievementLower.includes('silver') || achievementLower.includes('finalist') || achievementLower.includes('2nd')) {
    levelScore += 0.5;
  }

  // Category adjustments for tech/leadership
  if (extra.category === 'tech' || extra.category === 'academic') {
    levelScore += 0.5; // Slight boost for academic achievements
  }

  return Math.min(levelScore, 6); // Cap individual base score at 6
}

/**
 * Calculate extracurricular bonus with relevance multiplier
 */
export function calculateExtracurricularBonus(
  extracurriculars: Extracurricular[],
  relevanceAssessments: { relevance: string; reasoning: string }[]
): { total_bonus: number; details: ExtracurricularScore[]; capped_bonus: number } {
  let total = 0;
  const details: ExtracurricularScore[] = [];

  extracurriculars.forEach((extra, idx) => {
    const assessment = relevanceAssessments[idx];
    const baseScore = getExtracurricularBaseScore(extra);
    
    let multiplier = 1.0;
    if (assessment.relevance === 'HIGH') multiplier = 1.5;
    else if (assessment.relevance === 'MEDIUM') multiplier = 1.0;
    else multiplier = 0.5;

    const finalBonus = baseScore * multiplier;
    total += finalBonus;

    details.push({
      extracurricular: extra,
      base_score: baseScore,
      relevance: assessment.relevance as any,
      relevance_multiplier: multiplier,
      final_bonus: finalBonus,
      reasoning: assessment.reasoning
    });
  });

  const capped = Math.min(total, 12); // Cap at +12 pts

  return { total_bonus: total, details, capped_bonus: capped };
}

/**
 * Calculate total bonus from certifications and extracurriculars
 * Total cap: +10 pts
 */
export function calculateTotalCertExtraBonus(
  certBonus: number,
  extraBonus: number
): { cert_bonus: number; extra_bonus: number; combined_total: number; capped_total: number } {
  const combined = certBonus + extraBonus;
  const capped = Math.min(combined, 10); // Total cap reduced to 10

  // If over cap, proportionally reduce
  let finalCert = certBonus;
  let finalExtra = extraBonus;

  if (combined > 10) {
    const ratio = 10 / combined;
    finalCert = certBonus * ratio;
    finalExtra = extraBonus * ratio;
  }

  return {
    cert_bonus: finalCert,
    extra_bonus: finalExtra,
    combined_total: combined,
    capped_total: capped
  };
}