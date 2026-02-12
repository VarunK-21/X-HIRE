import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { 
  Brain, 
  Search, 
  Shield, 
  TrendingUp, 
  CheckCircle, 
  XCircle,
  Zap,
  Target,
  Award,
  GitBranch,
  Cpu,
  Eye,
  MessageSquare,
  Scale,
  Sparkles
} from 'lucide-react';

export function Methodology() {
  const phases = [
    {
      phase: 1,
      title: 'LLM Semantic Extraction',
      icon: Brain,
      color: 'purple',
      description: 'GPT-4 extracts structured data from resume and JD with full context awareness',
      details: [
        'Skills with evidence levels (demonstrated, contextual, listed)',
        'Work experience with technologies and achievements',
        'Education, certifications, and projects',
        'Years of experience and career trajectory'
      ]
    },
    {
      phase: 2,
      title: 'Deterministic Scoring',
      icon: Cpu,
      color: 'blue',
      description: 'Mathematical algorithms calculate objective scores with transparent logic',
      details: [
        'Core skill fit: Must-have skills weighted by criticality',
        'Domain fit: Nice-to-have skills and project relevance',
        'ATS hygiene: Resume quality and formatting',
        'Evidence strength: Demonstrated > Contextual > Listed'
      ]
    },
    {
      phase: 3,
      title: 'Bonuses & Penalties',
      icon: Scale,
      color: 'yellow',
      description: 'Fair adjustments based on certifications, experience, and red flags',
      details: [
        'Certifications: +2 pts per relevant cert',
        'Extra skills: +1 pt per skill beyond requirements',
        'Missing high criticality: -15 pts penalty',
        'Job hopping: -5 pts per job < 1 year'
      ]
    },
    {
      phase: 4,
      title: 'Attrition Risk Analysis',
      icon: TrendingUp,
      color: 'orange',
      description: 'Career stability evaluation with contextual fairness',
      details: [
        'Job hopping patterns detection',
        'Career growth trajectory analysis',
        'Overqualification assessment',
        'Risk factors with explanations'
      ]
    },
    {
      phase: 5,
      title: 'Compensation Analysis',
      icon: Target,
      color: 'green',
      description: 'Salary expectations vs budget fit evaluation',
      details: [
        'Expected salary extraction',
        'Budget alignment check',
        'Experience vs compensation fairness',
        'Market rate considerations'
      ]
    },
    {
      phase: 6,
      title: 'AI Audit Layer',
      icon: Shield,
      color: 'pink',
      description: 'AI verifies every evaluation before results are shown',
      details: [
        'Detects skill upgrades/downgrades',
        'Catches extraction errors',
        'Ensures contextual fairness',
        'Recalculates scores if corrections found'
      ]
    },
    {
      phase: 7,
      title: 'Domain-by-Domain Breakdown',
      icon: GitBranch,
      color: 'indigo',
      description: 'Conversational explanations for each skill domain',
      details: [
        'Frontend, Backend, Database, etc.',
        'Skill-by-skill evidence analysis',
        'What this means semantically',
        'ChatGPT-style natural language'
      ]
    },
    {
      phase: 8,
      title: 'Human Explanations',
      icon: MessageSquare,
      color: 'purple',
      description: 'Elevator pitch summaries and role assessments',
      details: [
        '2-3 sentence candidate summary',
        'Overqualification warnings',
        'Alternative role suggestions',
        'Conversational AI insights'
      ]
    },
    {
      phase: 9,
      title: 'Improvement Recommendations',
      icon: TrendingUp,
      color: 'blue',
      description: 'Actionable advice to boost candidate scores',
      details: [
        'Missing skills to learn',
        'Resume optimization tips',
        'Project suggestions',
        'Certification recommendations'
      ]
    },
    {
      phase: 10,
      title: 'Alternative Roles',
      icon: Award,
      color: 'green',
      description: 'Better-fit positions based on candidate strengths',
      details: [
        'Role suggestions with fit scores',
        'Why they\'d be better suited',
        'Skill alignment analysis',
        'Career pivot opportunities'
      ]
    },
    {
      phase: 11,
      title: 'Final Report Generation',
      icon: Eye,
      color: 'pink',
      description: 'Comprehensive results with full transparency',
      details: [
        'Summary, Details, Improve, Explain tabs',
        'Shortlisting and PDF export',
        'Complete audit trail',
        'Human-readable explanations'
      ]
    }
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; border: string; text: string; icon: string }> = {
      purple: { bg: 'bg-purple-900/20', border: 'border-purple-700', text: 'text-purple-300', icon: 'text-purple-400' },
      blue: { bg: 'bg-blue-900/20', border: 'border-blue-700', text: 'text-blue-300', icon: 'text-blue-400' },
      yellow: { bg: 'bg-yellow-900/20', border: 'border-yellow-700', text: 'text-yellow-300', icon: 'text-yellow-400' },
      orange: { bg: 'bg-orange-900/20', border: 'border-orange-700', text: 'text-orange-300', icon: 'text-orange-400' },
      green: { bg: 'bg-green-900/20', border: 'border-green-700', text: 'text-green-300', icon: 'text-green-400' },
      pink: { bg: 'bg-pink-900/20', border: 'border-pink-700', text: 'text-pink-300', icon: 'text-pink-400' },
      indigo: { bg: 'bg-indigo-900/20', border: 'border-indigo-700', text: 'text-indigo-300', icon: 'text-indigo-400' },
    };
    return colors[color] || colors.purple;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-12 pb-16">
      {/* Hero Section */}
      <div className="text-center space-y-6">
        <div className="inline-block">
          <div className="flex items-center justify-center gap-3 mb-6">
            <Badge className="bg-purple-600/30 text-purple-200 border-purple-500/50 text-sm px-4 py-1.5">
              <Sparkles className="w-4 h-4 mr-2" />
              v1.0 - World-Class Evaluation
            </Badge>
          </div>
          
          <h2 className="text-5xl font-black mb-6 leading-tight">
            <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-purple-300 bg-clip-text text-transparent drop-shadow-lg">
              Evaluation Methodology
            </span>
          </h2>
          
          <div className="h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent rounded-full max-w-md mx-auto mb-8" />
          
          <p className="text-xl text-purple-200/80 max-w-3xl mx-auto leading-relaxed">
            11-phase hybrid evaluation pipeline combining GPT-4 semantic intelligence with deterministic scoring logic
          </p>
        </div>
      </div>

      {/* Architecture Overview */}
      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center">
            <Zap className="w-6 h-6 mr-3 text-yellow-400" />
            Hybrid Architecture
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-purple-200/80 leading-relaxed">
            X-HIRE is the world's first hybrid AI + deterministic resume evaluation platform. 
            Unlike pure AI systems (unpredictable) or pure ATS systems (rigid), we combine the best of both worlds.
          </p>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-purple-900/30 p-6 rounded-xl border border-purple-600/30">
              <Brain className="w-8 h-8 text-purple-400 mb-3" />
              <h3 className="text-white font-bold mb-2">LLM Extraction</h3>
              <p className="text-purple-200/70 text-sm">
                GPT-4 understands context, infers skills, and extracts structured data with semantic awareness
              </p>
            </div>
            
            <div className="bg-blue-900/30 p-6 rounded-xl border border-blue-600/30">
              <Cpu className="w-8 h-8 text-blue-400 mb-3" />
              <h3 className="text-white font-bold mb-2">Deterministic Logic</h3>
              <p className="text-purple-200/70 text-sm">
                Mathematical algorithms ensure consistent, transparent, and auditable scoring every time
              </p>
            </div>
            
            <div className="bg-pink-900/30 p-6 rounded-xl border border-pink-600/30">
              <Shield className="w-8 h-8 text-pink-400 mb-3" />
              <h3 className="text-white font-bold mb-2">AI Audit Layer</h3>
              <p className="text-purple-200/70 text-sm">
                Second AI pass verifies accuracy, catches errors, and ensures fairness before results
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 11-Phase Pipeline */}
      <div className="space-y-8">
        <div className="text-center">
          <h3 className="text-3xl font-black mb-3">
            <span className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
              11-Phase Evaluation Pipeline
            </span>
          </h3>
          <p className="text-purple-200/70 text-lg">
            Every resume goes through all 11 phases for comprehensive evaluation
          </p>
        </div>

        <div className="space-y-4">
          {phases.map((phase) => {
            const Icon = phase.icon;
            const colors = getColorClasses(phase.color);
            
            return (
              <Card 
                key={phase.phase}
                className={`bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] hover:border-purple-500/50 transition-all duration-300`}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start gap-6">
                    <div className={`flex-shrink-0 w-16 h-16 rounded-2xl ${colors.bg} border ${colors.border} flex items-center justify-center`}>
                      <Icon className={`w-8 h-8 ${colors.icon}`} />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <Badge className={`${colors.bg} ${colors.text} border ${colors.border} font-bold`}>
                          Phase {phase.phase}
                        </Badge>
                        <h4 className="text-xl font-bold text-white">{phase.title}</h4>
                      </div>
                      
                      <p className="text-purple-200/80 mb-4">{phase.description}</p>
                      
                      <ul className="grid md:grid-cols-2 gap-2">
                        {phase.details.map((detail, idx) => (
                          <li key={idx} className="flex items-start text-sm text-purple-200/70">
                            <CheckCircle className={`w-4 h-4 mr-2 flex-shrink-0 mt-0.5 ${colors.icon}`} />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Career-Stage Fairness */}
      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center">
            <TrendingUp className="w-6 h-6 mr-3 text-green-400" />
            Career-Stage Intelligent Evaluation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-purple-200/80 leading-relaxed">
            X-HIRE adapts its evaluation criteria based on your career stage to ensure fairness. 
            We don't expect freshers to have 10 years of experience, and we don't penalize seniors for missing side projects.
          </p>
          
          <div className="space-y-4">
            <div className="bg-green-900/20 p-6 rounded-xl border border-green-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="text-3xl">🌱</div>
                <h4 className="text-xl font-bold text-green-300">Freshers (0-1 year)</h4>
              </div>
              <ul className="space-y-2 text-sm text-purple-200/80">
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Projects weighted heavily (90% of domain fit)</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Side projects and academic work are valued</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-green-400 flex-shrink-0 mt-0.5" />
                  <span><strong className="text-yellow-300">BONUS:</strong> If JD is for freshers but you have 1-2 years → +2 to +5 pts!</span>
                </li>
              </ul>
            </div>

            <div className="bg-blue-900/20 p-6 rounded-xl border border-blue-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="text-3xl">🚀</div>
                <h4 className="text-xl font-bold text-blue-300">Early Career (1-3 years)</h4>
              </div>
              <ul className="space-y-2 text-sm text-purple-200/80">
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-blue-400 flex-shrink-0 mt-0.5" />
                  <span>Balanced scoring: Projects (65%), Work experience (35%)</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-blue-400 flex-shrink-0 mt-0.5" />
                  <span>Strong projects can compensate for experience gaps</span>
                </li>
              </ul>
            </div>

            <div className="bg-purple-900/20 p-6 rounded-xl border border-purple-700">
              <div className="flex items-center gap-3 mb-3">
                <div className="text-3xl">💼</div>
                <h4 className="text-xl font-bold text-purple-300">Mid-Level & Senior (3+ years)</h4>
              </div>
              <ul className="space-y-2 text-sm text-purple-200/80">
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-purple-400 flex-shrink-0 mt-0.5" />
                  <span><strong className="text-yellow-300">Work experience is 100% of domain fit</strong></span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-purple-400 flex-shrink-0 mt-0.5" />
                  <span><strong className="text-green-300">NO PENALTY for missing side projects</strong></span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 text-purple-400 flex-shrink-0 mt-0.5" />
                  <span>Your professional work IS your portfolio</span>
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Fairness Principles */}
      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center">
            <Shield className="w-6 h-6 mr-3 text-green-400" />
            Fairness Principles
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Evidence-Based Assessment:</strong>
              <p className="text-purple-200/70 text-sm mt-1">Every evaluation is grounded in actual resume content with clear provenance and verification</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Context-Aware Analysis:</strong>
              <p className="text-purple-200/70 text-sm mt-1">Career transitions, industry changes, and legitimate gaps are considered fairly without blanket penalties</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Holistic Evaluation:</strong>
              <p className="text-purple-200/70 text-sm mt-1">Strong experience in one area can compensate for gaps in others, mirroring how human recruiters think</p>
            </div>
          </div>
          
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Complete Transparency:</strong>
              <p className="text-purple-200/70 text-sm mt-1">Every score, penalty, and recommendation can be explained in clear, human-readable language</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* What Makes Us Different */}
      <Card className="bg-gradient-to-br from-purple-900/40 to-pink-900/40 border-purple-600/50 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center">
            <Award className="w-6 h-6 mr-3 text-yellow-400" />
            What Makes X-HIRE Different
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="text-white font-bold flex items-center">
                <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
                X-HIRE Does
              </h4>
              <ul className="space-y-2 text-sm text-purple-200/80">
                <li>✅ Understands context, not just keywords</li>
                <li>✅ Explains every decision in human language</li>
                <li>✅ Adapts to career stages fairly</li>
                <li>✅ Provides actionable improvement advice</li>
                <li>✅ Verifies accuracy before showing results</li>
                <li>✅ Generates professional reports</li>
              </ul>
            </div>
            
            <div className="space-y-3">
              <h4 className="text-white font-bold flex items-center">
                <XCircle className="w-5 h-5 text-red-400 mr-2" />
                X-HIRE Doesn't
              </h4>
              <ul className="space-y-2 text-sm text-purple-200/80">
                <li>❌ Simple keyword matching</li>
                <li>❌ Black-box AI with no explanations</li>
                <li>❌ One-size-fits-all evaluation</li>
                <li>❌ Generic cookie-cutter feedback</li>
                <li>❌ Unfair penalties for career transitions</li>
                <li>❌ Ignore context and nuance</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}