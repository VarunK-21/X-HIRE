/**
 * Overqualification Detection Module (v3.0.0)
 * Detects when candidate has significantly more experience than required
 */

import type { OverqualificationWarning } from './types.ts';

export function detectOverqualification(
  candidateExperienceMonths: number,
  jdRequiredExperienceMonths: number,
  jdData: any
): OverqualificationWarning | null {
  
  // If JD doesn't specify experience, assume mid-level (3-5 years = 60 months max)
  const jdMaxMonths = jdRequiredExperienceMonths || 60;
  
  // Calculate how many times over the candidate is
  const experienceFactor = candidateExperienceMonths / jdMaxMonths;
  
  // Only flag if candidate has 1.5x or more experience than required
  if (experienceFactor < 1.5) {
    return null; // Not overqualified
  }
  
  const candidateYears = Math.floor(candidateExperienceMonths / 12);
  const jdMaxYears = Math.floor(jdMaxMonths / 12);
  
  // Determine risk level based on factor
  const isHighlyOverqualified = experienceFactor >= 2.5;
  
  return {
    is_overqualified: true,
    candidate_experience_months: candidateExperienceMonths,
    jd_max_experience_months: jdMaxMonths,
    experience_gap_factor: Number(experienceFactor.toFixed(1)),
    risk_factors: [
      "Salary expectations may exceed budget",
      isHighlyOverqualified 
        ? "High risk of boredom with responsibilities below experience level" 
        : "Potential boredom with mid-level responsibilities",
      experienceFactor >= 3
        ? "Significant flight risk (may leave within 6-12 months for senior role)"
        : "Flight risk (may leave for senior role within 12-18 months)",
      "Team dynamics consideration (managing/working with someone overqualified)",
      isHighlyOverqualified 
        ? "May disengage if not given leadership opportunities"
        : "May seek more challenging work after onboarding"
    ],
    recommendations: [
      "In cover letter, address WHY you're interested in this level/company",
      "Emphasize specific interest in the domain, product, or company mission over title",
      experienceFactor >= 2
        ? "Be prepared to discuss salary flexibility and career goals"
        : "Be prepared to address career trajectory questions",
      "Highlight aspects of the role that genuinely excite you despite seniority gap",
      isHighlyOverqualified
        ? "Consider proposing expanded scope or leadership component to role"
        : "Show willingness to mentor and collaborate with less experienced team members"
    ],
    company_perspective: isHighlyOverqualified
      ? "Some companies actively avoid overqualified candidates (budget constraints, retention concerns, team balance). Others value the experience and mentorship potential. This varies significantly by company culture and hiring urgency."
      : "Some companies LOVE overqualified candidates (less training, faster delivery, mentorship potential). Others auto-reject due to cultural fit, budget constraints, or retention concerns. This is highly company-dependent."
  };
}

/**
 * Helper to extract max experience from JD
 * Handles various formats like "3-5 years", "5+ years", etc.
 */
export function extractJDMaxExperience(jdData: any): number {
  const requiredMonths = jdData.required_experience_months || 0;
  
  // If explicitly provided, use it
  if (requiredMonths > 0) {
    return requiredMonths;
  }
  
  // Try to parse from role title or description
  const roleTitle = (jdData.role_title || '').toLowerCase();
  const responsibilities = (jdData.responsibilities || []).join(' ').toLowerCase();
  const fullText = `${roleTitle} ${responsibilities}`;
  
  // Look for experience ranges
  const experiencePatterns = [
    /(\d+)\s*-\s*(\d+)\s*years?/i,  // "3-5 years"
    /(\d+)\+\s*years?/i,             // "5+ years"
    /(\d+)\s*years?/i,               // "5 years"
  ];
  
  for (const pattern of experiencePatterns) {
    const match = fullText.match(pattern);
    if (match) {
      if (match[2]) {
        // Range like "3-5 years" - use max
        return parseInt(match[2]) * 12;
      } else {
        // Single number like "5 years" or "5+ years"
        return parseInt(match[1]) * 12;
      }
    }
  }
  
  // Infer from title if no explicit mention
  if (roleTitle.includes('senior') || roleTitle.includes('lead')) {
    return 7 * 12; // 7 years for senior roles
  } else if (roleTitle.includes('junior') || roleTitle.includes('entry')) {
    return 2 * 12; // 2 years for junior roles
  } else if (roleTitle.includes('mid')) {
    return 5 * 12; // 5 years for mid-level
  }
  
  // Default: assume mid-level (3-5 years, use 5 as max)
  return 5 * 12;
}
