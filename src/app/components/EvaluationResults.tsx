import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Progress } from '@/app/components/ui/progress';
import { 
  Download, 
  Star, 
  ChevronDown, 
  ChevronUp,
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  TrendingUp,
  Lightbulb,
  Award,
  Briefcase,
  GraduationCap,
  Target,
  Code,
  Circle,
  Sparkles
} from 'lucide-react';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '/utils/supabase/info';

interface EvaluationResultsProps {
  result: any;
}

export function EvaluationResults({ result }: EvaluationResultsProps) {
  const [viewMode, setViewMode] = useState<'recruiter' | 'detailed'>('recruiter');
  const [expandedSections, setExpandedSections] = useState({
    skills: false,
    experience: false,
    education: false,
    risks: false,
    domain: false,
    improve: false,
  });
  const [isShortlisting, setIsShortlisting] = useState(false);

  const finalScore = result.final_score ?? 0;
  const humanSummary = result.human_summary || {};
  const domainAnalysis = result.domain_analysis || [];
  const skillBreakdown = result.skill_breakdown || [];
  const penalties = result.penalties || [];
  const overqualification = result.overqualification_warning;
  const resumeData = result.resume_data || {};
  const improvements = result.improvements || {};
  const recommendations = result.recommendations || {};
  const alternativeRoles = result.alternative_roles || [];
  const attritionAnalysis = result.attrition_analysis || null;

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBarColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) return { label: 'Strong Match', color: 'bg-green-600 text-white' };
    if (score >= 60) return { label: 'Partial Match', color: 'bg-yellow-600 text-white' };
    return { label: 'Weak Match', color: 'bg-red-600 text-white' };
  };

  const getEvidenceColor = (evidenceType: string) => {
    switch (evidenceType) {
      case 'demonstrated':
        return 'text-green-400';
      case 'contextual':
        return 'text-yellow-400';
      case 'listed_only':
        return 'text-orange-400';
      case 'inferred':
        return 'text-blue-400';
      default:
        return 'text-red-400';
    }
  };

  const getEvidenceBadgeColor = (evidenceType: string) => {
    switch (evidenceType) {
      case 'demonstrated':
        return 'bg-green-600';
      case 'contextual':
        return 'bg-yellow-600';
      case 'listed_only':
        return 'bg-orange-600';
      case 'inferred':
        return 'bg-blue-600';
      default:
        return 'bg-red-600';
    }
  };

  const badge = getScoreBadge(finalScore);

  const handleShortlist = async () => {
    setIsShortlisting(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-83c47fea/shortlist`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({
          evaluation_id: result.id,
          evaluation_data: result,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('✅ Candidate shortlisted successfully!');
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      toast.error('Failed to shortlist candidate');
      console.error(error);
    } finally {
      setIsShortlisting(false);
    }
  };

  const handleDownloadPDF = () => {
    toast.info('📄 PDF export feature coming soon...');
  };

  // Calculate key strengths and weaknesses
  const strengths = domainAnalysis
    .filter((d: any) => d.score >= 7)
    .sort((a: any, b: any) => b.score - a.score)
    .slice(0, 3);
  
  const weaknesses = domainAnalysis
    .filter((d: any) => d.score < 7)
    .sort((a: any, b: any) => a.score - b.score)
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* TOP SUMMARY CARD - MOST IMPORTANT                               */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <Card className="border-2 border-purple-500/50 bg-gradient-to-br from-purple-900/30 via-gray-900/50 to-blue-900/30">
        <CardContent className="pt-8 pb-8">
          <div className="grid lg:grid-cols-[auto_1fr_auto] gap-8 items-center">
            {/* Score Circle */}
            <div className="flex flex-col items-center">
              <div className="relative w-32 h-32">
                {/* Circular Progress Background */}
                <svg className="w-32 h-32 transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-gray-700"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r="56"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 56}`}
                    strokeDashoffset={`${2 * Math.PI * 56 * (1 - finalScore / 100)}`}
                    className={getScoreColor(finalScore)}
                    strokeLinecap="round"
                  />
                </svg>
                {/* Score Text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className={`text-4xl font-bold ${getScoreColor(finalScore)}`}>
                    {finalScore.toFixed(1)}
                  </div>
                  <div className="text-xs text-gray-400">/ 100</div>
                </div>
              </div>
              <Badge className={`mt-3 ${badge.color}`}>{badge.label}</Badge>
            </div>

            {/* Summary Content */}
            <div className="space-y-4">
              <div>
                <h2 className="text-3xl font-bold text-white mb-1">
                  {result.candidate_name || 'Candidate'}
                </h2>
                <p className="text-gray-400 text-sm">
                  {result.career_stage?.replace('_', ' ').toUpperCase()} • {result.jd_data?.role_title || 'Position'}
                </p>
              </div>

              {/* Key Highlights */}
              <div className="grid md:grid-cols-2 gap-3">
                {strengths.slice(0, 2).map((strength: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-white">{strength.domain_name}</div>
                      <div className="text-xs text-gray-400">Strong ({strength.score}/10)</div>
                    </div>
                  </div>
                ))}
                {weaknesses.slice(0, 2).map((weakness: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-2">
                    <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-white">{weakness.domain_name}</div>
                      <div className="text-xs text-gray-400">Weak ({weakness.score}/10)</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Hiring Recommendation */}
              {humanSummary.hiring_recommendation && (
                <div className="bg-blue-900/30 border border-blue-700/50 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Target className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-blue-300 mb-1">Hiring Recommendation</div>
                      <div className="text-white font-medium">{humanSummary.hiring_recommendation}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 lg:min-w-[180px]">
              <Button
                onClick={handleShortlist}
                disabled={isShortlisting}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Star className="w-4 h-4 mr-2" />
                {isShortlisting ? 'Adding...' : 'Shortlist'}
              </Button>
              <Button
                variant="outline"
                onClick={handleDownloadPDF}
                className="border-gray-600 hover:bg-gray-800"
              >
                <Download className="w-4 h-4 mr-2" />
                Export PDF
              </Button>
            </div>
          </div>

          {/* Elevator Pitch */}
          {humanSummary.elevator_pitch && (
            <div className="mt-6 pt-6 border-t border-gray-700">
              <p className="text-gray-200 text-base leading-relaxed italic">
                "{humanSummary.elevator_pitch}"
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* VIEW TOGGLE                                                     */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="flex justify-center gap-3">
        <Button
          variant={viewMode === 'recruiter' ? 'default' : 'outline'}
          onClick={() => setViewMode('recruiter')}
          className={viewMode === 'recruiter' ? 'bg-purple-600' : 'border-gray-600'}
        >
          🎯 Recruiter View
        </Button>
        <Button
          variant={viewMode === 'detailed' ? 'default' : 'outline'}
          onClick={() => setViewMode('detailed')}
          className={viewMode === 'detailed' ? 'bg-purple-600' : 'border-gray-600'}
        >
          🔬 Detailed View
        </Button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* OVERQUALIFICATION WARNING (if applicable)                       */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {overqualification?.is_overqualified && (
        <Card className="border-2 border-yellow-500/50 bg-yellow-900/20">
          <CardHeader>
            <CardTitle className="text-yellow-400 flex items-center gap-2">
              <AlertTriangle className="w-6 h-6" />
              ⚠️ Overqualification Detected
            </CardTitle>
            <CardDescription className="text-gray-300">
              Candidate has {Math.floor(overqualification.candidate_experience_months / 12)} years experience, 
              but role requires max {Math.floor(overqualification.jd_max_experience_months / 12)} years
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm text-gray-300">
              <strong>Risks:</strong> {overqualification.risk_factors?.slice(0, 2).join('; ')}
            </div>
            <div className="text-sm text-gray-300">
              <strong>Recommendation:</strong> {overqualification.recommendations?.[0]}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* RECRUITER VIEW (SUMMARY MODE)                                   */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {viewMode === 'recruiter' && (
        <div className="space-y-4">
          {/* Technical Skills - Collapsible */}
          <CollapsibleCard
            title="🛠 Technical Skills"
            isExpanded={expandedSections.skills}
            onToggle={() => toggleSection('skills')}
            summary={`${skillBreakdown.filter((s: any) => s.found).length} / ${skillBreakdown.length} matched`}
          >
            <div className="space-y-3">
              {domainAnalysis.map((domain: any, idx: number) => (
                <SkillBar
                  key={idx}
                  label={domain.domain_name}
                  score={domain.score}
                  maxScore={10}
                  verdict={domain.verdict}
                />
              ))}
            </div>
          </CollapsibleCard>

          {/* Experience - Collapsible */}
          <CollapsibleCard
            title="💼 Experience & Projects"
            isExpanded={expandedSections.experience}
            onToggle={() => toggleSection('experience')}
            summary={`${Math.floor((result.total_experience_months || 0) / 12)} years total`}
          >
            <div className="space-y-6">
              {/* Work Experience */}
              {resumeData.work_experience && resumeData.work_experience.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-3">WORK EXPERIENCE</h4>
                  {resumeData.work_experience.map((work: any, idx: number) => (
                    <div key={idx} className="border-l-2 border-blue-500 pl-4 pb-4 mb-4">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <div className="font-semibold text-white text-lg">{work.role}</div>
                          <div className="text-sm text-gray-400">{work.company} • {Math.floor(work.duration_months / 12)} years {work.duration_months % 12} months</div>
                        </div>
                        <Badge className={`text-xs ${
                          work.jd_relevance === 'high' ? 'bg-green-600' :
                          work.jd_relevance === 'medium' ? 'bg-yellow-600' : 'bg-red-600'
                        }`}>
                          {work.jd_relevance} relevance
                        </Badge>
                      </div>
                      {work.achievements && work.achievements.length > 0 && (
                        <ul className="space-y-1 mt-2">
                          {work.achievements.map((achievement: string, aIdx: number) => (
                            <li key={aIdx} className="text-sm text-gray-300 flex items-start gap-2">
                              <span className="text-blue-400 mt-1">•</span>
                              <span>{achievement}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {work.technologies && work.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {work.technologies.map((tech: string, tIdx: number) => (
                            <Badge key={tIdx} variant="outline" className="text-xs">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Projects */}
              {resumeData.projects && resumeData.projects.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-3">PROJECTS</h4>
                  {resumeData.projects.map((project: any, idx: number) => (
                    <div key={idx} className="border-l-2 border-purple-500 pl-4 pb-4 mb-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-semibold text-white">{project.name}</div>
                        <Badge className={`text-xs ${
                          project.jd_relevance === 'high' ? 'bg-green-600' :
                          project.jd_relevance === 'medium' ? 'bg-yellow-600' : 'bg-red-600'
                        }`}>
                          {project.jd_relevance} relevance
                        </Badge>
                      </div>
                      {project.description && (
                        <p className="text-sm text-gray-300 mb-2">{project.description}</p>
                      )}
                      {project.technologies && project.technologies.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {project.technologies.map((tech: string, tIdx: number) => (
                            <Badge key={tIdx} variant="outline" className="text-xs">
                              {tech}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CollapsibleCard>

          {/* Education & Bonuses - Collapsible */}
          <CollapsibleCard
            title="🎓 Education & Achievements"
            isExpanded={expandedSections.education}
            onToggle={() => toggleSection('education')}
            summary={resumeData.education?.[0]?.degree || 'No education info'}
          >
            <div className="space-y-4">
              {/* Education */}
              {resumeData.education && resumeData.education.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2">EDUCATION</h4>
                  {resumeData.education.map((edu: any, idx: number) => (
                    <div key={idx} className="mb-3">
                      <div className="text-white font-medium">{edu.degree}</div>
                      <div className="text-sm text-gray-400">{edu.institution} {edu.year && `• ${edu.year}`}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Certifications */}
              {resumeData.certifications && resumeData.certifications.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2">CERTIFICATIONS</h4>
                  {resumeData.certifications.map((cert: any, idx: number) => (
                    <div key={idx} className="mb-2 p-2 bg-gray-900/30 rounded">
                      <div className="text-white text-sm font-medium">{cert.name}</div>
                      <div className="text-xs text-gray-400">{cert.issuing_org} {cert.year && `• ${cert.year}`}</div>
                      <Badge variant="outline" className="text-xs mt-1">{cert.domain}</Badge>
                    </div>
                  ))}
                </div>
              )}

              {/* Extracurriculars */}
              {resumeData.extracurricular && resumeData.extracurricular.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2">EXTRACURRICULAR ACTIVITIES</h4>
                  {resumeData.extracurricular.map((extra: any, idx: number) => (
                    <div key={idx} className="mb-2 p-2 bg-gray-900/30 rounded">
                      <div className="text-white text-sm font-medium">{extra.title}</div>
                      <div className="text-xs text-gray-400">{extra.description || `${extra.achievement_type} • ${extra.level}`}</div>
                      <div className="flex gap-1 mt-1">
                        <Badge variant="outline" className="text-xs">{extra.category}</Badge>
                        {extra.level && <Badge variant="outline" className="text-xs">{extra.level}</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Bonus Points Summary */}
              {result.scoring_breakdown?.total_cert_extra_bonus > 0 && (
                <div className="mt-4 p-3 bg-yellow-900/20 rounded border border-yellow-700/30">
                  <div className="text-yellow-400 font-semibold text-lg">
                    +{result.scoring_breakdown.total_cert_extra_bonus.toFixed(1)} bonus points
                  </div>
                  <div className="text-xs text-gray-400 mt-1">
                    {result.scoring_breakdown.certification_bonus > 0 && `Certifications: +${result.scoring_breakdown.certification_bonus.toFixed(1)} • `}
                    {result.scoring_breakdown.extracurricular_bonus > 0 && `Extracurriculars: +${result.scoring_breakdown.extracurricular_bonus.toFixed(1)}`}
                  </div>
                </div>
              )}
            </div>
          </CollapsibleCard>

          {/* Risks & Penalties - Collapsible */}
          {penalties.length > 0 && (
            <CollapsibleCard
              title="⚠️ Gaps & Risks"
              isExpanded={expandedSections.risks}
              onToggle={() => toggleSection('risks')}
              summary={`${penalties.length} issues identified`}
              variant="warning"
            >
              <div className="space-y-2">
                {penalties.map((penalty: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-2 text-sm p-2 bg-red-900/10 rounded">
                    <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <span className="text-white font-medium">{penalty.skill || penalty.type}:</span>
                      <span className="text-gray-400 ml-1">{penalty.reason}</span>
                    </div>
                    <span className="text-red-400 font-mono text-sm">{penalty.severity?.toFixed(1)} pts</span>
                  </div>
                ))}
              </div>
            </CollapsibleCard>
          )}

          {/* Improve Section - Collapsible */}
          <CollapsibleCard
            title="💡 How to Improve"
            isExpanded={expandedSections.improve}
            onToggle={() => toggleSection('improve')}
            summary="Actionable recommendations"
            variant="default"
          >
            <div className="space-y-4">
              {/* Quick Wins */}
              {improvements.quick_wins_7_days && improvements.quick_wins_7_days.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-green-400 mb-2 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" />
                    QUICK WINS (7 Days)
                  </h4>
                  <ul className="space-y-2">
                    {improvements.quick_wins_7_days.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-300 flex items-start gap-2 p-2 bg-green-900/10 rounded">
                        <span className="text-green-400 mt-0.5">✓</span>
                        <div className="flex-1">
                          <div>{typeof item === 'string' ? item : item.action}</div>
                          {typeof item === 'object' && item.rationale && (
                            <div className="text-xs text-gray-500 mt-1">{item.rationale}</div>
                          )}
                        </div>
                        {typeof item === 'object' && item.estimated_score_increase && (
                          <span className="text-green-400 font-mono text-xs">+{item.estimated_score_increase}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Path to 70+ */}
              {improvements.path_to_70 && improvements.path_to_70.length > 0 && finalScore < 70 && (
                <div>
                  <h4 className="text-sm font-semibold text-yellow-400 mb-2">PATH TO 70+ SCORE</h4>
                  <ul className="space-y-2">
                    {improvements.path_to_70.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-300 flex items-start gap-2 p-2 bg-yellow-900/10 rounded">
                        <span className="text-yellow-400 mt-0.5">→</span>
                        <div className="flex-1">
                          <div>{typeof item === 'string' ? item : item.action}</div>
                          {typeof item === 'object' && item.rationale && (
                            <div className="text-xs text-gray-500 mt-1">{item.rationale}</div>
                          )}
                        </div>
                        {typeof item === 'object' && item.estimated_score_increase && (
                          <span className="text-yellow-400 font-mono text-xs">+{item.estimated_score_increase}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Path to 80+ */}
              {improvements.path_to_80 && improvements.path_to_80.length > 0 && finalScore < 80 && (
                <div>
                  <h4 className="text-sm font-semibold text-blue-400 mb-2">PATH TO 80+ SCORE</h4>
                  <ul className="space-y-2">
                    {improvements.path_to_80.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-300 flex items-start gap-2 p-2 bg-blue-900/10 rounded">
                        <span className="text-blue-400 mt-0.5">→</span>
                        <div className="flex-1">
                          <div>{typeof item === 'string' ? item : item.action}</div>
                          {typeof item === 'object' && item.rationale && (
                            <div className="text-xs text-gray-500 mt-1">{item.rationale}</div>
                          )}
                        </div>
                        {typeof item === 'object' && item.estimated_score_increase && (
                          <span className="text-blue-400 font-mono text-xs">+{item.estimated_score_increase}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Path to 90+ */}
              {improvements.path_to_90 && improvements.path_to_90.length > 0 && finalScore < 90 && (
                <div>
                  <h4 className="text-sm font-semibold text-purple-400 mb-2">PATH TO 90+ SCORE</h4>
                  <ul className="space-y-2">
                    {improvements.path_to_90.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-300 flex items-start gap-2 p-2 bg-purple-900/10 rounded">
                        <span className="text-purple-400 mt-0.5">★</span>
                        <div className="flex-1">
                          <div>{typeof item === 'string' ? item : item.action}</div>
                          {typeof item === 'object' && item.rationale && (
                            <div className="text-xs text-gray-500 mt-1">{item.rationale}</div>
                          )}
                        </div>
                        {typeof item === 'object' && item.estimated_score_increase && (
                          <span className="text-purple-400 font-mono text-xs">+{item.estimated_score_increase}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* JD-Specific Recommendations */}
              {recommendations.jd_specific && recommendations.jd_specific.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-purple-400 mb-2">FOR THIS SPECIFIC ROLE</h4>
                  <ul className="space-y-2">
                    {recommendations.jd_specific.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-300 flex items-start gap-2 p-2 bg-purple-900/10 rounded">
                        <span className="text-purple-400 mt-0.5">★</span>
                        <span className="flex-1">{typeof item === 'string' ? item : item.action || item.recommendation || JSON.stringify(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Overall Resume Recommendations */}
              {recommendations.overall_resume && recommendations.overall_resume.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2">GENERAL RESUME IMPROVEMENTS</h4>
                  <ul className="space-y-2">
                    {recommendations.overall_resume.map((item: any, idx: number) => (
                      <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                        <span className="text-gray-400 mt-0.5">•</span>
                        <span className="flex-1">{typeof item === 'string' ? item : item.action || item.recommendation || JSON.stringify(item)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Alternative Roles - NEW */}
              {alternativeRoles && alternativeRoles.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-700">
                  <h4 className="text-sm font-semibold text-cyan-400 mb-3 flex items-center gap-2">
                    <Briefcase className="w-4 h-4" />
                    🎯 ALTERNATIVE ROLES TO CONSIDER
                  </h4>
                  <p className="text-xs text-gray-400 mb-3">Based on your skills, you might be a better fit for:</p>
                  <div className="space-y-3">
                    {alternativeRoles.map((role: any, idx: number) => (
                      <div key={idx} className="p-3 bg-cyan-900/10 rounded border border-cyan-700/30">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="text-white font-semibold">{role.role_title}</div>
                            <Badge className="mt-1 text-xs bg-cyan-600">
                              {role.match_score}/10 match
                            </Badge>
                          </div>
                        </div>
                        <p className="text-sm text-gray-300 mb-2">{role.reasoning}</p>
                        {role.relevant_skills && role.relevant_skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {role.relevant_skills.map((skill: string, sIdx: number) => (
                              <Badge key={sIdx} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CollapsibleCard>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* DETAILED VIEW (FULL ANALYSIS)                                   */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      {viewMode === 'detailed' && (
        <div className="space-y-4">
          {/* Domain-by-Domain Analysis */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">📊 Domain-by-Domain Analysis</CardTitle>
              <CardDescription>ChatGPT-style conversational breakdown</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {domainAnalysis.map((domain: any, idx: number) => (
                <div key={idx} className="border-l-4 border-purple-500 pl-4 pb-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-lg font-semibold text-white">{domain.domain_name}</h4>
                      <Badge className={`mt-1 ${
                        domain.verdict === 'strong' ? 'bg-green-600' :
                        domain.verdict === 'good' ? 'bg-lime-600' :
                        domain.verdict === 'medium' ? 'bg-yellow-600' :
                        domain.verdict === 'weak' ? 'bg-red-600' : 'bg-gray-600'
                      }`}>
                        {domain.verdict}
                      </Badge>
                    </div>
                    <div className="text-3xl font-bold text-purple-400">{domain.score}/10</div>
                  </div>
                  <p className="text-gray-300 text-sm leading-relaxed">{domain.explanation}</p>
                  {domain.evidence && domain.evidence.length > 0 && (
                    <div className="mt-2 text-xs text-gray-500 italic">
                      Evidence: {domain.evidence.slice(0, 2).join('; ')}
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Skill Match Details */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Code className="w-5 h-5" />
                Skill Match Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {skillBreakdown.map((skill: any, idx: number) => {
                  const evidenceType = skill.evidence_type || 'missing';
                  
                  return (
                    <div key={idx} className="p-3 bg-gray-900/50 rounded border-l-4" style={{
                      borderLeftColor: evidenceType === 'demonstrated' ? '#10b981' :
                                      evidenceType === 'contextual' ? '#eab308' :
                                      evidenceType === 'listed_only' ? '#f97316' :
                                      evidenceType === 'inferred' ? '#3b82f6' : '#ef4444'
                    }}>
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                          {skill.found ? (
                            evidenceType === 'demonstrated' ? (
                              <CheckCircle2 className="w-4 h-4 text-green-400" />
                            ) : evidenceType === 'contextual' ? (
                              <Circle className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                            ) : evidenceType === 'inferred' ? (
                              <Sparkles className="w-4 h-4 text-blue-400" />
                            ) : evidenceType === 'listed_only' ? (
                              <AlertTriangle className="w-4 h-4 text-orange-400" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-green-400" />
                            )
                          ) : (
                            <XCircle className="w-4 h-4 text-red-400" />
                          )}
                          <span className="text-white font-medium">{skill.skill}</span>
                          <Badge variant="outline" className="text-xs">{skill.criticality}</Badge>
                        </div>
                        <Badge className={`text-xs ${getEvidenceBadgeColor(evidenceType)}`}>
                          {evidenceType}
                        </Badge>
                      </div>
                      
                      {/* Evidence Snippet */}
                      {skill.evidence_snippet && (
                        <div className="ml-6 text-xs text-gray-400 italic mb-2 p-2 bg-gray-800/50 rounded">
                          "{skill.evidence_snippet}"
                        </div>
                      )}
                      
                      {/* Contribution */}
                      {skill.found && skill.contribution !== undefined && (
                        <div className="ml-6 text-xs text-gray-400">
                          Contribution: <span className="font-mono text-green-400">{skill.contribution.toFixed(2)} points</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Scoring Formula Breakdown */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">🔢 Score Calculation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="font-mono text-sm space-y-2">
                <div className="flex justify-between p-2 bg-gray-900/50 rounded">
                  <span className="text-gray-300">Core Skill Fit (55%)</span>
                  <span className="text-green-400">+{(result.scoring_breakdown?.core_skill_fit * 0.55).toFixed(2)}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-900/50 rounded">
                  <span className="text-gray-300">Domain Fit (35%)</span>
                  <span className="text-green-400">+{(result.scoring_breakdown?.domain_fit * 0.35).toFixed(2)}</span>
                </div>
                <div className="flex justify-between p-2 bg-gray-900/50 rounded">
                  <span className="text-gray-300">ATS Hygiene (10%)</span>
                  <span className="text-green-400">+{(result.scoring_breakdown?.ats_hygiene * 0.10).toFixed(2)}</span>
                </div>
                <div className="flex justify-between p-2 bg-red-900/20 rounded border border-red-700/30">
                  <span className="text-gray-300">Penalties</span>
                  <span className="text-red-400">-{result.scoring_breakdown?.penalties?.toFixed(2)}</span>
                </div>
                {result.scoring_breakdown?.compensation > 0 && (
                  <div className="flex justify-between p-2 bg-blue-900/20 rounded border border-blue-700/30">
                    <span className="text-gray-300">Career-Stage Compensation</span>
                    <span className="text-blue-400">+{result.scoring_breakdown.compensation.toFixed(2)}</span>
                  </div>
                )}
                {result.scoring_breakdown?.total_cert_extra_bonus > 0 && (
                  <div className="flex justify-between p-2 bg-yellow-900/20 rounded border border-yellow-700/30">
                    <span className="text-gray-300">Certifications & Achievements</span>
                    <span className="text-yellow-400">+{result.scoring_breakdown.total_cert_extra_bonus.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between p-3 bg-purple-900/30 rounded border-2 border-purple-500/50 font-bold text-lg">
                  <span className="text-white">FINAL SCORE</span>
                  <span className="text-purple-300">{finalScore.toFixed(1)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Attrition Risk Analysis - NEW */}
          {attritionAnalysis && (
            <Card className="bg-gray-800/50 border-gray-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-orange-400" />
                  📈 Attrition Risk Analysis
                </CardTitle>
                <CardDescription>Career stability and job-hopping assessment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Summary Stats */}
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="p-3 bg-gray-900/50 rounded">
                    <div className="text-sm text-gray-400 mb-1">Total Roles</div>
                    <div className="text-2xl font-bold text-white">{attritionAnalysis.total_roles}</div>
                    <div className="text-xs text-gray-500">{attritionAnalysis.non_internship_roles} non-internships</div>
                  </div>
                  <div className="p-3 bg-gray-900/50 rounded">
                    <div className="text-sm text-gray-400 mb-1">Average Tenure</div>
                    <div className="text-2xl font-bold text-white">{attritionAnalysis.average_tenure_years?.toFixed(1)} years</div>
                    <div className="text-xs text-gray-500">{attritionAnalysis.average_tenure_months} months</div>
                  </div>
                  <div className="p-3 bg-gray-900/50 rounded">
                    <div className="text-sm text-gray-400 mb-1">Short Stints</div>
                    <div className={`text-2xl font-bold ${attritionAnalysis.short_stints_count > 2 ? 'text-red-400' : attritionAnalysis.short_stints_count > 0 ? 'text-yellow-400' : 'text-green-400'}`}>
                      {attritionAnalysis.short_stints_count}
                    </div>
                    <div className="text-xs text-gray-500">&lt;12 months</div>
                  </div>
                </div>

                {/* Risk Level */}
                {attritionAnalysis.risk_level && (
                  <div className={`p-4 rounded border ${
                    attritionAnalysis.risk_level === 'high' ? 'bg-red-900/20 border-red-700/30' :
                    attritionAnalysis.risk_level === 'medium' ? 'bg-yellow-900/20 border-yellow-700/30' :
                    'bg-green-900/20 border-green-700/30'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      {attritionAnalysis.risk_level === 'high' && <XCircle className="w-5 h-5 text-red-400" />}
                      {attritionAnalysis.risk_level === 'medium' && <AlertTriangle className="w-5 h-5 text-yellow-400" />}
                      {attritionAnalysis.risk_level === 'low' && <CheckCircle2 className="w-5 h-5 text-green-400" />}
                      <span className={`font-semibold ${
                        attritionAnalysis.risk_level === 'high' ? 'text-red-400' :
                        attritionAnalysis.risk_level === 'medium' ? 'text-yellow-400' :
                        'text-green-400'
                      }`}>
                        {attritionAnalysis.risk_level.toUpperCase()} ATTRITION RISK
                      </span>
                    </div>
                    {attritionAnalysis.risk_reasoning && (
                      <p className="text-sm text-gray-300">{attritionAnalysis.risk_reasoning}</p>
                    )}
                  </div>
                )}

                {/* Tenure Breakdown */}
                {attritionAnalysis.tenure_breakdown && attritionAnalysis.tenure_breakdown.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">ROLE TENURE HISTORY</h4>
                    <div className="space-y-2">
                      {attritionAnalysis.tenure_breakdown.map((role: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-gray-900/30 rounded">
                          <div className="flex-1">
                            <div className="text-sm text-white font-medium">{role.role}</div>
                            <div className="text-xs text-gray-400">{role.company}</div>
                          </div>
                          <div className="text-right">
                            <div className={`text-sm font-mono ${
                              role.duration_months < 12 ? 'text-red-400' :
                              role.duration_months < 24 ? 'text-yellow-400' :
                              'text-green-400'
                            }`}>
                              {Math.floor(role.duration_months / 12)}y {role.duration_months % 12}m
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Red Flags */}
                {attritionAnalysis.red_flags && attritionAnalysis.red_flags.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-red-400 mb-2 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      RED FLAGS
                    </h4>
                    <ul className="space-y-1">
                      {attritionAnalysis.red_flags.map((flag: string, idx: number) => (
                        <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                          <span className="text-red-400 mt-0.5">⚠</span>
                          <span>{flag}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Contextual Factors */}
                {attritionAnalysis.contextual_factors && attritionAnalysis.contextual_factors.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-blue-400 mb-2">CONTEXTUAL FACTORS</h4>
                    <ul className="space-y-1">
                      {attritionAnalysis.contextual_factors.map((factor: string, idx: number) => (
                        <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                          <span className="text-blue-400 mt-0.5">ℹ</span>
                          <span>{factor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// REUSABLE COMPONENTS
// ═══════════════════════════════════════════════════════════════

interface CollapsibleCardProps {
  title: string;
  summary: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  variant?: 'default' | 'warning';
}

function CollapsibleCard({ title, summary, isExpanded, onToggle, children, variant = 'default' }: CollapsibleCardProps) {
  const borderColor = variant === 'warning' ? 'border-yellow-700' : 'border-gray-700';
  const bgColor = variant === 'warning' ? 'bg-yellow-900/10' : 'bg-gray-800/50';

  return (
    <Card className={`${bgColor} ${borderColor}`}>
      <CardHeader 
        className="cursor-pointer hover:bg-gray-700/30 transition-colors"
        onClick={onToggle}
      >
        <div className="flex justify-between items-center">
          <div className="flex-1">
            <CardTitle className="text-white text-lg">{title}</CardTitle>
            {!isExpanded && (
              <CardDescription className="text-gray-400 text-sm mt-1">{summary}</CardDescription>
            )}
          </div>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>
      </CardHeader>
      {isExpanded && (
        <CardContent className="pt-0">
          {children}
        </CardContent>
      )}
    </Card>
  );
}

interface SkillBarProps {
  label: string;
  score: number;
  maxScore: number;
  verdict?: string;
}

function SkillBar({ label, score, maxScore, verdict }: SkillBarProps) {
  const percentage = (score / maxScore) * 100;
  const getColor = () => {
    if (score >= 8) return 'bg-green-500';
    if (score >= 6) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          <span className="text-white font-medium text-sm">{label}</span>
          {verdict && (
            <Badge variant="outline" className="text-xs">
              {verdict}
            </Badge>
          )}
        </div>
        <span className="text-gray-400 font-mono text-sm">{score.toFixed(1)}/{maxScore}</span>
      </div>
      <div className="w-full bg-gray-700 rounded-full h-2.5 overflow-hidden">
        <div 
          className={`h-full ${getColor()} transition-all duration-500 rounded-full`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}