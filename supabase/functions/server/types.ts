// Core Types for Hybrid AI Resume Evaluation System

export type CareerStage = 'fresher' | 'early_career' | 'mid_level' | 'senior';

export type EvidenceSource = 'work_experience' | 'projects' | 'skills_section' | 'education';

export type EvidenceType = 'demonstrated' | 'contextual' | 'listed_only' | 'inferred';

export type UsageDepth = 'core' | 'supporting' | 'peripheral';

export type Criticality = 'high' | 'medium' | 'low';

// ============================================================
// NEW v3.0.0 TYPES - CONVERSATIONAL INTELLIGENCE LAYER
// ============================================================

/**
 * Domain-specific area analysis (like ChatGPT's area-by-area breakdown)
 * Example: Backend Engineering Core, AI/ML, Database Systems, API Development
 */
export interface DomainAnalysis {
  domain_name: string; // e.g., "Backend Engineering Core"
  score: number; // 0-10 (like ChatGPT's 8.5/10 format)
  verdict: 'strong' | 'good' | 'implied' | 'weak' | 'missing';
  jd_requirement: string; // What the JD wants in this area
  candidate_evidence: string[]; // What the candidate has (bullet points)
  semantic_reasoning: string; // "What this means" explanation
  business_value: string; // Why this matters for the role
  gap_analysis?: string; // If weak/missing, what's lacking
}

/**
 * Enhanced skill evidence with "semantically what this means" layer
 */
export interface SkillImplication {
  skill_name: string;
  evidence_type: EvidenceType;
  evidence_snippet: string;
  semantic_meaning: string; // What having this skill implies
  business_value: string; // How it benefits the employer
  role_fit_reasoning: string; // Why it matters for THIS role
}

/**
 * Overqualification risk assessment
 */
export interface OverqualificationWarning {
  is_overqualified: boolean;
  candidate_experience_months: number;
  jd_max_experience_months: number;
  experience_gap_factor: number; // How many times over (e.g., 2x, 3x)
  risk_factors: string[]; // e.g., "Salary expectations may exceed budget"
  recommendations: string[]; // How to address in cover letter
  company_perspective: string; // Some love it, some reject
}

/**
 * Alternative role suggestion based on candidate's profile
 */
export interface AlternativeRole {
  role_title: string;
  estimated_score: number; // 0-100
  score_range: [number, number]; // e.g., [92, 95]
  reasoning: string; // Why this is a better fit
  key_strengths_utilized: string[]; // Which candidate strengths align
  missing_requirements_ignored: string[]; // What gaps won't hurt
}

/**
 * Human-friendly elevator pitch summary
 */
export interface HumanSummary {
  elevator_pitch: string; // 2-3 sentence recruiter summary
  hiring_recommendation: string; // e.g., "Interview if willing to invest in ML training"
  one_line_verdict: string; // Ultra-condensed version
}

// ============================================================
// UPDATED EXISTING TYPES
// ============================================================

export interface SkillEvidence {
  skill_name: string;
  mentioned_in_section: EvidenceSource;
  evidence_source: EvidenceSource; // LOCKED - never changes
  evidence_snippet: string; // verbatim quote
  evidence_type: EvidenceType;
  usage_depth: UsageDepth;
  inference_confidence: number; // 0-100
  // NEW v3.0.0: Add semantic implications
  implication?: SkillImplication;
}

export interface WorkExperienceItem {
  company: string;
  role: string;
  duration_months: number;
  start_date?: string;
  end_date?: string;
  technologies: string[];
  responsibilities: string[];
  achievements: string[];
  impact_level: 'high' | 'medium' | 'low';
  relevance_to_jd: number; // 0-100
}

export interface ProjectItem {
  name: string;
  technologies: string[];
  description: string;
  outcomes: string[];
  impact_level: 'high' | 'medium' | 'low';
  relevance_to_jd: number; // 0-100
}

export interface SemanticExtraction {
  candidate_name: string;
  career_stage: CareerStage;
  total_experience_months: number;
  skills: SkillEvidence[];
  work_experience: WorkExperienceItem[];
  projects: ProjectItem[];
  education: {
    degree: string;
    institution: string;
    year: string;
  }[];
  certifications: string[];
  achievements: string[];
}

export interface JDRequirements {
  role_title: string;
  required_experience_months: number;
  required_skills: {
    skill_name: string;
    criticality: Criticality;
  }[];
  preferred_skills: string[];
  responsibilities: string[];
  company?: string;
  industry?: string;
}

export interface PenaltyRecord {
  type: string;
  reason: string;
  severity: number; // negative value
  can_be_compensated: boolean;
  compensation_applied: number;
}

export interface CategoryScore {
  category: string;
  base_score: number;
  weight: number;
  weighted_score: number;
  details: string;
}

export interface DeterministicScore {
  final_score: number;
  confidence: 'high' | 'medium' | 'low';
  category_scores: CategoryScore[];
  penalties: PenaltyRecord[];
  total_penalty: number;
  experience_gap_penalty: number;
  attrition_risk_score: number;
  attrition_penalty: number;
  compensations_applied: number;
}

export interface AuditResult {
  passed: boolean;
  expected_score_range: [number, number];
  actual_score: number;
  discrepancies: string[];
  corrections_made: PenaltyRecord[];
  final_approved_score: number;
  audit_notes: string;
}

export interface Explanation {
  why_this_score: string;
  what_helped: string[];
  what_limited: string[];
  why_not_higher: string;
  confidence_reasoning: string;
  attrition_assessment: string;
}

export interface ImprovementPath {
  target_score: number;
  current_score: number;
  actions: {
    action: string;
    rationale: string;
    estimated_impact: string;
  }[];
}

export interface Recommendations {
  overall_resume: string[];
  jd_specific: string[];
}

export interface EvaluationResult {
  id: string;
  candidate_name: string;
  timestamp: string;
  semantic_extraction: SemanticExtraction;
  jd_requirements: JDRequirements;
  deterministic_score: DeterministicScore;
  audit_result: AuditResult;
  explanation: Explanation;
  improvement_paths: ImprovementPath[];
  recommendations: Recommendations;
  verdict: 'strong_match' | 'partial_match' | 'weak_match';
  // NEW v3.0.0: Conversational Intelligence Enhancements
  domain_analysis?: DomainAnalysis[]; // Area-by-area breakdown
  human_summary?: HumanSummary; // Elevator pitch summary
  overqualification_warning?: OverqualificationWarning; // Experience mismatch detection
  alternative_roles?: AlternativeRole[]; // Better-fit role suggestions
}

export interface UploadRequest {
  resume_text: string;
  jd_text: string;
}

export interface ShortlistedCandidate {
  evaluation_id: string;
  candidate_name: string;
  score: number;
  jd_title: string;
  timestamp: string;
  notes?: string;
}