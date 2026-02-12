import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Target, Linkedin, Mail, Award, Zap, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { projectId, publicAnonKey } from '/utils/supabase/info';

export function About() {
  const [testingModels, setTestingModels] = useState(false);
  const [modelResults, setModelResults] = useState<any>(null);

  const testModels = async () => {
    setTestingModels(true);
    setModelResults(null);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-83c47fea/test-models`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();
      setModelResults(data);
    } catch (error: any) {
      setModelResults({ success: false, error: error.message });
    } finally {
      setTestingModels(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center mb-12">
        <div className="relative inline-block mb-6">
          <div className="absolute inset-0 bg-purple-600/30 blur-3xl rounded-full"></div>
          {/* Premium Royal Purple X Logo - Matches Navbar */}
          <svg width="120" height="120" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" className="relative">
            <defs>
              <linearGradient id="leftRibbonAbout" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8B5CF6" />
                <stop offset="50%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#7C3AED" />
              </linearGradient>
              
              <linearGradient id="rightRibbonAbout" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6D28D9" />
                <stop offset="50%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#5B21B6" />
              </linearGradient>
              
              <linearGradient id="accentRibbonAbout" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EC4899" />
                <stop offset="50%" stopColor="#F472B6" />
                <stop offset="100%" stopColor="#DB2777" />
              </linearGradient>
              
              <filter id="softGlowAbout">
                <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>
            
            <path d="M 10 8 Q 14 10 18 14 L 28 24 L 38 34 Q 42 38 46 42 L 44 46 Q 40 44 36 40 L 28 32 L 20 24 Q 16 20 12 16 Z" 
                  fill="url(#leftRibbonAbout)" 
                  filter="url(#softGlowAbout)"
                  opacity="0.95"/>
            
            <path d="M 46 8 Q 42 10 38 14 L 28 24 L 18 34 Q 14 38 10 42 L 12 46 Q 16 44 20 40 L 28 32 L 36 24 Q 40 20 44 16 Z" 
                  fill="url(#rightRibbonAbout)" 
                  filter="url(#softGlowAbout)"
                  opacity="0.95"/>
            
            <circle cx="28" cy="28" r="5" fill="url(#accentRibbonAbout)" opacity="0.9" filter="url(#softGlowAbout)"/>
            <circle cx="28" cy="28" r="2.5" fill="#FFFFFF" opacity="0.7"/>
          </svg>
        </div>
        <h2 className="text-5xl font-black mb-4">
          <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
            About X-HIRE
          </span>
        </h2>
        <p className="text-xl text-purple-200/80">
          Intelligent resume evaluation that's fair, transparent, and actionable
        </p>
      </div>

      {/* CREATED BY - NOW AT THE TOP */}
      <Card className="bg-gradient-to-br from-purple-900/30 to-pink-900/20 border-purple-600/50 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center">
            <Award className="w-6 h-6 mr-3 text-purple-400" />
            Created By
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start space-x-6 mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/40 to-pink-500/40 blur-2xl rounded-full"></div>
              <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-white text-4xl font-black shadow-2xl border-2 border-purple-400/50">
                VK
              </div>
            </div>
            <div className="flex-1">
              <h3 className="text-3xl font-bold text-white mb-2">Varun K</h3>
              <p className="text-purple-300 font-semibold mb-4 text-lg">Full-Stack Developer & ML Systems Architect</p>
              <p className="text-purple-100/90 leading-relaxed">
                Passionate about building intelligent systems that solve real-world problems. 
                Specializes in combining machine learning with production-grade software engineering 
                to create reliable, scalable, and user-centric applications.
              </p>
            </div>
          </div>
          
          <div className="bg-purple-950/50 p-5 rounded-xl border border-purple-600/30 shadow-lg">
            <p className="text-purple-100/90 leading-relaxed">
              X-HIRE represents a vision for fairer, more transparent recruitment technology. 
              It's designed to help recruiters make better decisions while giving candidates 
              clear, actionable feedback—bridging the gap between automation and human judgment.
            </p>
          </div>

          <div className="flex space-x-6 pt-5 mt-5 border-t border-purple-600/30">
            <a
              href="mailto:contact@x-hire.dev"
              className="flex items-center text-purple-300 hover:text-purple-100 transition-all duration-200 font-medium"
            >
              <Mail className="w-5 h-5 mr-2" />
              <span>Contact</span>
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center text-purple-300 hover:text-purple-100 transition-all duration-200 font-medium"
            >
              <Linkedin className="w-5 h-5 mr-2" />
              <span>LinkedIn</span>
            </a>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-purple-700/50 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center">
            <Target className="w-6 h-6 mr-3 text-purple-400" />
            Our Mission
          </CardTitle>
        </CardHeader>
        <CardContent className="text-purple-100/90 space-y-4">
          <p>
            X-HIRE was created to solve a critical gap in modern recruitment: 
            <strong className="text-white"> the inability of traditional systems to evaluate candidates with human-like nuance and fairness</strong>.
          </p>
          <p>
            Most resume screening tools rely on simple keyword matching, missing contextual skills and penalizing candidates unfairly. 
            X-HIRE changes this by combining advanced AI with structured evaluation principles to assess resumes the way experienced recruiters do.
          </p>
          <div className="bg-purple-900/30 p-5 rounded-xl border border-purple-600/40 mt-4 shadow-lg">
            <p className="text-purple-200 font-bold mb-3 text-lg">Our Core Belief:</p>
            <p className="text-purple-100/90 leading-relaxed">
              Every candidate deserves a fair evaluation based on their actual capabilities, not just keyword matches. 
              Every hiring team deserves transparent, explainable decisions they can trust.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-purple-700/50 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl">Key Capabilities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2 bg-purple-900/20 p-4 rounded-lg border border-purple-600/30">
              <h4 className="font-bold text-white text-lg">✓ Context-Aware Evaluation</h4>
              <p className="text-sm text-purple-200/80 leading-relaxed">
                Understands skills demonstrated through projects and experience, not just listed keywords
              </p>
            </div>
            <div className="space-y-2 bg-purple-900/20 p-4 rounded-lg border border-purple-600/30">
              <h4 className="font-bold text-white text-lg">✓ Career-Stage Fairness</h4>
              <p className="text-sm text-purple-200/80 leading-relaxed">
                Adjusts expectations based on candidate experience level—entry-level to senior
              </p>
            </div>
            <div className="space-y-2 bg-purple-900/20 p-4 rounded-lg border border-purple-600/30">
              <h4 className="font-bold text-white text-lg">✓ Evidence Tracking</h4>
              <p className="text-sm text-purple-200/80 leading-relaxed">
                Every skill assessment is backed by specific evidence from the resume
              </p>
            </div>
            <div className="space-y-2 bg-purple-900/20 p-4 rounded-lg border border-purple-600/30">
              <h4 className="font-bold text-white text-lg">✓ Quality Verification</h4>
              <p className="text-sm text-purple-200/80 leading-relaxed">
                Multi-layer validation ensures accurate and consistent evaluations
              </p>
            </div>
            <div className="space-y-2 bg-purple-900/20 p-4 rounded-lg border border-purple-600/30">
              <h4 className="font-bold text-white text-lg">✓ Complete Transparency</h4>
              <p className="text-sm text-purple-200/80 leading-relaxed">
                Every score and decision can be explained in clear, human-readable terms
              </p>
            </div>
            <div className="space-y-2 bg-purple-900/20 p-4 rounded-lg border border-purple-600/30">
              <h4 className="font-bold text-white text-lg">✓ Personalized Guidance</h4>
              <p className="text-sm text-purple-200/80 leading-relaxed">
                Actionable improvement recommendations tailored to each candidate
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-purple-700/50 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl">Technology Stack</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-8 text-center">
            <div className="bg-purple-900/20 p-6 rounded-xl border border-purple-600/30">
              <div className="text-5xl mb-4">⚛️</div>
              <h4 className="font-bold text-white mb-2 text-lg">Frontend</h4>
              <p className="text-sm text-purple-200/80">React, TypeScript, Tailwind CSS</p>
            </div>
            <div className="bg-purple-900/20 p-6 rounded-xl border border-purple-600/30">
              <div className="text-5xl mb-4">⚙️</div>
              <h4 className="font-bold text-white mb-2 text-lg">Backend</h4>
              <p className="text-sm text-purple-200/80">Edge Functions, Serverless Architecture</p>
            </div>
            <div className="bg-purple-900/20 p-6 rounded-xl border border-purple-600/30">
              <div className="text-5xl mb-4">🤖</div>
              <h4 className="font-bold text-white mb-2 text-lg">Intelligence</h4>
              <p className="text-sm text-purple-200/80">Advanced AI Models, Custom Scoring Logic</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-amber-900/20 to-orange-900/20 border-amber-700/50 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl">⚠️ Important Notice</CardTitle>
        </CardHeader>
        <CardContent className="text-amber-100/90 space-y-3">
          <p>
            <strong className="text-amber-200">Prototype System:</strong> This is a demonstration platform showcasing advanced resume evaluation capabilities.
          </p>
          <p>
            <strong className="text-amber-200">Data Privacy:</strong> For production use, this system requires additional security measures 
            and compliance with data protection regulations (GDPR, CCPA, SOC 2).
          </p>
          <p>
            <strong className="text-amber-200">Continuous Improvement:</strong> Evaluation models and scoring logic are continuously refined 
            based on real-world feedback and fairness audits.
          </p>
        </CardContent>
      </Card>

      {/* AI MODEL TESTING - NEW */}
      <Card className="bg-gradient-to-br from-blue-900/30 to-indigo-900/20 border-blue-600/50 shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center justify-between">
            <span className="flex items-center">
              <Zap className="w-6 h-6 mr-3 text-blue-400" />
              AI Model System Check
            </span>
            <button
              onClick={testModels}
              disabled={testingModels}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white rounded-lg font-medium text-sm transition-all duration-200 flex items-center"
            >
              {testingModels ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                'Test Models'
              )}
            </button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-blue-100/90 mb-4">
            Verify that the OpenAI API models are correctly configured and accessible. 
            This tests the availability of <span className="font-mono text-blue-300">gpt-5.2</span>,
            and other models used by X-HIRE.
          </p>

          {modelResults && (
            <div className="mt-4 space-y-3">
              {modelResults.success ? (
                <div className="space-y-2">
                  <p className="text-sm text-blue-200 mb-3">
                    <strong>Tested at:</strong> {new Date(modelResults.timestamp).toLocaleString()}
                  </p>
                  {modelResults.models_tested?.map((model: string) => {
                    const result = modelResults.results[model];
                    const isAvailable = result?.available;
                    
                    return (
                      <div 
                        key={model} 
                        className={`p-3 rounded-lg border ${
                          isAvailable 
                            ? 'bg-green-900/20 border-green-600/50' 
                            : 'bg-red-900/20 border-red-600/50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center">
                            {isAvailable ? (
                              <CheckCircle className="w-5 h-5 text-green-400 mr-3" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-400 mr-3" />
                            )}
                            <div>
                              <p className="font-mono text-white font-bold">{model}</p>
                              {!isAvailable && result?.error && (
                                <p className="text-xs text-red-300 mt-1 max-w-md">
                                  {typeof result.error === 'string' ? result.error.substring(0, 200) : 'Error occurred'}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            isAvailable ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
                          }`}>
                            {isAvailable ? 'AVAILABLE' : 'UNAVAILABLE'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  
                  <div className="mt-4 p-4 bg-blue-950/50 rounded-lg border border-blue-600/30">
                    <p className="text-sm text-blue-100">
                      <strong className="text-blue-300">Current Stack:</strong> X-HIRE uses <span className="font-mono text-blue-300">gpt-5.2</span> for extraction/scoring, audit verification, and human summaries.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-red-900/20 border border-red-600/50 rounded-lg">
                  <div className="flex items-center text-red-300">
                    <XCircle className="w-5 h-5 mr-3" />
                    <span><strong>Error:</strong> {modelResults.error || 'Failed to test models'}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="text-center text-purple-300/70 pt-8 border-t border-purple-700/50">
        <p className="font-bold text-white mb-2 text-lg bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
          X-HIRE
        </p>
        <p className="text-purple-200/80">© 2026 Varun K. Building better recruitment technology.</p>
        <p className="mt-2 text-purple-300/70 font-medium">Fair • Transparent • Actionable</p>
      </div>
    </div>
  );
}