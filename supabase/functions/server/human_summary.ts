/**
 * Human Summary Module (v3.0.0)
 * Generates conversational elevator pitch summaries
 */

import type { HumanSummary, DomainAnalysis } from './types.ts';

export async function generateHumanSummary(
  finalScore: number,
  domainAnalysis: DomainAnalysis[],
  resumeData: any,
  jdData: any,
  explanation: any,
  callOpenAI: (messages: any[], temperature?: number) => Promise<any>
): Promise<HumanSummary> {
  
  // Extract key strengths and gaps from domain analysis
  const strongDomains = domainAnalysis.filter(d => d.verdict === 'strong' || d.verdict === 'good');
  const weakDomains = domainAnalysis.filter(d => d.verdict === 'weak' || d.verdict === 'missing');
  
  const humanSummaryPrompt = `You are a SENIOR RECRUITER writing a brief summary for a hiring manager. Write a conversational 2-3 sentence elevator pitch that captures the essence of this candidate's fit for the role.

IMPORTANT: Return your response as valid JSON only. No markdown, no code blocks, just raw JSON.

🎯 YOUR TASK:
Write a concise, honest, professional summary that a recruiter would say to a hiring manager in an elevator. Be conversational but accurate.

📊 CANDIDATE PROFILE:
- Name: ${resumeData.candidate_name || 'Candidate'}
- Career Stage: ${resumeData.career_stage || 'Not specified'} (${Math.floor((resumeData.total_experience_months || 0) / 12)} years)
- Current Score: ${finalScore.toFixed(1)}/100

🎯 ROLE:
- Position: ${jdData.role_title || 'Not specified'}

💪 KEY STRENGTHS:
${strongDomains.length > 0 ? strongDomains.map(d => `- ${d.domain_name}: ${d.score}/10 - ${d.semantic_reasoning.slice(0, 150)}...`).join('\n') : '(no strong areas identified)'}

⚠️ KEY GAPS:
${weakDomains.length > 0 ? weakDomains.map(d => `- ${d.domain_name}: ${d.score}/10 - ${d.semantic_reasoning.slice(0, 150)}...`).join('\n') : '(no major gaps identified)'}

🧠 WRITING GUIDELINES:

**Elevator Pitch (2-3 sentences):**
- Start with candidate's strongest area/background
- Mention the key gap or concern (be honest)
- End with a bottom-line assessment or recommendation
- Keep it conversational, like you're talking to a colleague
- Examples:
  * "Strong traditional backend engineer with 10 years of production experience. Excellent Python, database, and system design skills. However, lacks AI/ML exposure which is core to this role."
  * "Solid data analyst with good SQL and visualization skills. Has some Python experience but limited ML/data science depth. Would need significant training for ML-heavy responsibilities."
  * "Exceptional full-stack developer with proven startup experience. Strong across frontend, backend, and DevOps. Slight gap in mobile development but otherwise very strong match."

**Hiring Recommendation:**
- Be specific and actionable
- Consider training investment vs. immediate productivity
- Examples:
  * "Interview if willing to invest in 3-6 months ML training"
  * "Strong hire for pure backend roles, not ideal for AI-focused position"
  * "Proceed to interview - minor gaps easily filled on the job"
  * "Consider for mid-level role; overqualified but flight risk for entry-level"

**One-Line Verdict:**
- Ultra-condensed version (5-8 words)
- Examples:
  * "Strong backend, lacks ML exposure"
  * "Solid technical fit, culture TBD"
  * "Overqualified but excellent skillset"
  * "Good potential, needs ML upskilling"

🎯 TONE GUIDELINES:
- Professional but conversational (like colleague-to-colleague)
- Honest and balanced (acknowledge both strengths and gaps)
- Actionable (help hiring manager make a decision)
- Specific (not generic platitudes)
- Respectful to candidate (no harsh language)

⚠️ AVOID:
- Generic phrases like "strong candidate overall"
- Overly positive tone when gaps are significant
- Overly negative tone when candidate is decent
- Mentioning every single skill (focus on big picture)
- Technical jargon without context

OUTPUT FORMAT:
{
  "elevator_pitch": "2-3 conversational sentences capturing candidate essence",
  "hiring_recommendation": "Specific next step recommendation",
  "one_line_verdict": "5-8 word ultra-condensed summary"
}

Return ONLY the JSON object. No additional text.`;

  try {
    const summary = await callOpenAI([{ role: 'user', content: humanSummaryPrompt }], 0.3, undefined, 'gpt-5.2');
    
    return {
      elevator_pitch: summary.elevator_pitch || "Candidate evaluation completed. Review detailed analysis for hiring decision.",
      hiring_recommendation: summary.hiring_recommendation || "Review full evaluation before proceeding.",
      one_line_verdict: summary.one_line_verdict || "See detailed breakdown"
    };
  } catch (error) {
    console.error('Human summary generation failed:', error);
    
    // Fallback to simple summary if LLM fails
    const careerStage = (resumeData.career_stage || 'unknown').replace('_', ' ');
    const experienceYears = Math.floor((resumeData.total_experience_months || 0) / 12);
    
    return {
      elevator_pitch: `${careerStage} candidate with ${experienceYears} years experience. Match score: ${finalScore.toFixed(1)}/100. ${finalScore >= 75 ? 'Good fit for this role.' : finalScore >= 60 ? 'Partial fit with some gaps.' : 'Limited fit for this position.'}`,
      hiring_recommendation: finalScore >= 75 ? 'Proceed to interview' : finalScore >= 60 ? 'Consider if willing to train on missing skills' : 'Not recommended for this role',
      one_line_verdict: finalScore >= 75 ? 'Strong match' : finalScore >= 60 ? 'Partial match with gaps' : 'Weak match'
    };
  }
}