import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { 
  Sparkles, 
  Zap, 
  Shield, 
  TrendingUp, 
  Users, 
  FileText, 
  Scale, 
  CheckCircle2, 
  ArrowRight,
  Brain,
  Target,
  Award,
  LineChart
} from 'lucide-react';

interface HomeProps {
  onNavigate: (page: 'dashboard' | 'shortlisted' | 'compare' | 'methodology' | 'about') => void;
}

export function Home({ onNavigate }: HomeProps) {
  const features = [
    {
      icon: Brain,
      title: 'Hybrid AI + Logic',
      description: 'Combines GPT-4 semantic understanding with deterministic scoring for accuracy',
      gradient: 'from-purple-500 to-pink-500'
    },
    {
      icon: Shield,
      title: 'AI Audit Layer',
      description: 'Every evaluation is verified by AI before results are shown',
      gradient: 'from-blue-500 to-purple-500'
    },
    {
      icon: Target,
      title: 'Evidence-Aware',
      description: 'Distinguishes between demonstrated, contextual, and listed skills',
      gradient: 'from-pink-500 to-purple-500'
    },
    {
      icon: Scale,
      title: 'Career-Stage Fair',
      description: 'Treats freshers and seniors fairly with contextual inference',
      gradient: 'from-purple-500 to-indigo-500'
    },
    {
      icon: LineChart,
      title: 'Full Explainability',
      description: 'Every score explained with human-readable breakdowns',
      gradient: 'from-indigo-500 to-purple-500'
    },
    {
      icon: Award,
      title: 'Conversational AI',
      description: 'ChatGPT-style explanations, recommendations, and insights',
      gradient: 'from-pink-500 to-purple-500'
    }
  ];

  const capabilities = [
    {
      icon: FileText,
      title: 'Smart Evaluation',
      description: 'Upload resume + JD, get detailed scoring',
      action: 'Go to Dashboard',
      page: 'dashboard' as const
    },
    {
      icon: Scale,
      title: 'Head-to-Head Compare',
      description: 'Compare 2-10 candidates side-by-side',
      action: 'Compare Resumes',
      page: 'compare' as const
    },
    {
      icon: Users,
      title: 'Shortlist Management',
      description: 'Save top candidates and export PDFs',
      action: 'View Shortlisted',
      page: 'shortlisted' as const
    }
  ];

  const stats = [
    { value: '11', label: 'Evaluation Phases' },
    { value: '100%', label: 'Explainable' },
    { value: 'Hybrid', label: 'AI + Logic' },
    { value: 'v1.0', label: 'Current Version' }
  ];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <div className="text-center space-y-8 pt-8">
        <div className="inline-block">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="flex items-center gap-2 px-4 py-2 bg-green-600/20 rounded-full border border-green-500/30 backdrop-blur-sm">
              <CheckCircle2 className="w-4 h-4 text-green-400" />
              <span className="text-sm font-bold text-green-300 tracking-wide">
                v1.0 LIVE
              </span>
            </div>
          </div>
          
          <h1 className="text-7xl font-black mb-6 leading-tight">
            <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-purple-300 bg-clip-text text-transparent drop-shadow-2xl">
              X-HIRE
            </span>
          </h1>
          
          <div className="h-1.5 bg-gradient-to-r from-transparent via-purple-500 to-transparent rounded-full max-w-md mx-auto mb-8" />
          
          <p className="text-2xl text-purple-200/90 font-semibold max-w-3xl mx-auto leading-relaxed mb-4">
            The World's Most Advanced AI Resume Evaluation Platform
          </p>
          
          <p className="text-lg text-purple-300/70 max-w-2xl mx-auto leading-relaxed">
            Hybrid LLM + deterministic scoring with AI audit verification. 
            <br />
            Built for recruiters who demand accuracy, fairness, and explainability.
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 pt-4">
          <Button
            size="lg"
            onClick={() => onNavigate('dashboard')}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-6 text-lg font-bold shadow-2xl shadow-purple-600/50 group"
          >
            <Zap className="w-5 h-5 mr-2 group-hover:animate-pulse" />
            Start Evaluating
            <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
          
          <Button
            size="lg"
            variant="outline"
            onClick={() => onNavigate('methodology')}
            className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white px-8 py-6 text-lg font-semibold"
          >
            <FileText className="w-5 h-5 mr-2" />
            How It Works
          </Button>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto pt-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-4xl font-black bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
                {stat.value}
              </div>
              <div className="text-sm text-purple-300/70 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Core Features */}
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-4xl font-black mb-3">
            <span className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
              Why X-HIRE?
            </span>
          </h2>
          <p className="text-purple-200/70 text-lg">
            The only platform that combines AI intelligence with recruiter-grade precision
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card 
                key={index}
                className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] hover:border-purple-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-600/20 group"
              >
                <CardContent className="pt-6 space-y-4">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${feature.gradient} p-3 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-full h-full text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                    <p className="text-purple-200/70 text-sm leading-relaxed">{feature.description}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Capabilities */}
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-4xl font-black mb-3">
            <span className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
              What Can You Do?
            </span>
          </h2>
          <p className="text-purple-200/70 text-lg">
            Three powerful modes for every hiring scenario
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {capabilities.map((capability, index) => {
            const Icon = capability.icon;
            return (
              <Card 
                key={index}
                className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] hover:border-purple-500/50 transition-all duration-300 hover:shadow-2xl hover:shadow-purple-600/20"
              >
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-purple-600/30 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-purple-400" />
                    </div>
                    {capability.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-purple-200/70 leading-relaxed">{capability.description}</p>
                  <Button
                    onClick={() => onNavigate(capability.page)}
                    className="w-full bg-purple-600/20 hover:bg-purple-600/40 text-purple-200 hover:text-white border border-purple-500/30 group"
                  >
                    {capability.action}
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* How It Works - Quick Overview */}
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-4xl font-black mb-3">
            <span className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
              How It Works
            </span>
          </h2>
          <p className="text-purple-200/70 text-lg">
            AI extraction → Hybrid scoring → Audit verification
          </p>
        </div>

        <div className="text-center pt-4">
          <Button
            variant="outline"
            size="lg"
            onClick={() => onNavigate('methodology')}
            className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white font-semibold"
          >
            View Full Methodology
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>

      {/* CTA Section */}
      <Card className="bg-gradient-to-br from-purple-900/40 to-pink-900/40 border-purple-600/50 shadow-2xl">
        <CardContent className="py-12 text-center space-y-6">
          <h2 className="text-4xl font-black text-white">
            Ready to Transform Your Hiring?
          </h2>
          <p className="text-purple-200/80 text-lg max-w-2xl mx-auto">
            Join the future of resume evaluation. No ATS limitations, no black boxes—just pure intelligence.
          </p>
          <Button
            size="lg"
            onClick={() => onNavigate('dashboard')}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-10 py-6 text-xl font-bold shadow-2xl shadow-purple-600/50 group"
          >
            <Zap className="w-6 h-6 mr-2 group-hover:animate-pulse" />
            Get Started Now
            <ArrowRight className="w-6 h-6 ml-2 group-hover:translate-x-1 transition-transform" />
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}