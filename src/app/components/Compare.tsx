import { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Textarea } from '@/app/components/ui/textarea';
import { Badge } from '@/app/components/ui/badge';
import { Upload, Trash2, Scale, Loader2, Award, TrendingUp, X, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '/utils/supabase/info';
import mammoth from 'mammoth';

interface Resume {
  id: string;
  name: string;
  text: string;
}

interface ComparisonResult {
  candidate_name: string;
  final_score: number;
  rank: number;
  verdict: string;
  why_this_verdict: string;
  strengths: string[];
  concerns: string[];
  core_skill_fit?: number;
  domain_fit?: number;
  years_of_experience?: number;
  must_have_matched?: number;
  must_have_total?: number;
}

export function Compare() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jdText, setJdText] = useState('');
  const [isComparing, setIsComparing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [comparisonResults, setComparisonResults] = useState<ComparisonResult[] | null>(null);
  const [hrQuickRecommendation, setHrQuickRecommendation] = useState<string>('');
  const [overallPool, setOverallPool] = useState<string>('');
  const [topMissingSkill, setTopMissingSkill] = useState<string>('');

  const MAX_RESUMES = 10;

  const extractTextFromDOCX = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  };

  const handleFileUpload = async (file: File, isJD: boolean = false) => {
    setIsExtracting(true);
    try {
      let text = '';
      const fileType = file.type;
      const fileName = file.name.toLowerCase();

      if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-83c47fea/extract-pdf`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${publicAnonKey}`,
          },
          body: formData,
        });

        const data = await response.json();
        if (!data.success) {
          throw new Error(data.error || 'PDF extraction failed');
        }
        text = data.text;
      } else if (
        fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        fileName.endsWith('.docx')
      ) {
        text = await extractTextFromDOCX(file);
      } else if (fileType === 'text/plain' || fileName.endsWith('.txt')) {
        text = await file.text();
      } else {
        throw new Error('Unsupported file format. Please upload PDF, DOCX, or TXT files.');
      }

      if (isJD) {
        setJdText(text.trim());
        toast.success('Job description extracted!');
      } else {
        if (resumes.length >= MAX_RESUMES) {
          toast.error(`Maximum ${MAX_RESUMES} resumes allowed`);
          return;
        }
        addResume(file.name, text.trim());
        toast.success(`Resume "${file.name}" added!`);
      }
    } catch (error: any) {
      toast.error(`Failed to extract text: ${error.message}`);
    } finally {
      setIsExtracting(false);
    }
  };

  const addResume = (name: string, text: string) => {
    const newResume: Resume = {
      id: Date.now().toString() + Math.random(),
      name,
      text,
    };
    setResumes(prev => [...prev, newResume]);
  };

  const removeResume = (id: string) => {
    setResumes(prev => prev.filter(r => r.id !== id));
  };

  const handleCompare = async () => {
    if (resumes.length < 2) {
      toast.error('Please add at least 2 resumes to compare');
      return;
    }

    if (!jdText.trim()) {
      toast.error('Please provide a job description');
      return;
    }

    setIsComparing(true);
    const toastId = toast.info('Comparing candidates...');

    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-83c47fea/compare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify({
          resumes: resumes.map(r => ({ name: r.name, text: r.text })),
          jd_text: jdText,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error (${response.status}): ${errorText}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Comparison failed');
      }

      setComparisonResults(data.results);
      setHrQuickRecommendation(data.hr_quick_recommendation);
      setOverallPool(data.overall_pool);
      setTopMissingSkill(data.top_missing_skill);
      toast.success('Comparison complete!', { id: toastId });
    } catch (error: any) {
      console.error('Comparison error:', error);
      toast.error(error.message || 'Failed to compare resumes', { id: toastId });
    } finally {
      setIsComparing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return 'text-green-400';
    if (score >= 50) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) return 'bg-green-500/20 text-green-300 border-green-500/50';
    if (score >= 50) return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/50';
    return 'bg-red-500/20 text-red-300 border-red-500/50';
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return 'bg-yellow-500/30 text-yellow-200 border-yellow-400/50';
    if (rank === 2) return 'bg-gray-400/30 text-gray-200 border-gray-400/50';
    if (rank === 3) return 'bg-orange-500/30 text-orange-200 border-orange-400/50';
    return 'bg-purple-500/20 text-purple-300 border-purple-500/50';
  };

  if (comparisonResults) {
    return (
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-4xl font-black mb-2">
              <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
                Comparison Results
              </span>
            </h2>
            <p className="text-purple-200/80 text-lg">{comparisonResults.length} candidates ranked by best fit</p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setComparisonResults(null);
              setHrQuickRecommendation('');
              setOverallPool('');
              setTopMissingSkill('');
            }}
            className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white"
          >
            ← New Comparison
          </Button>
        </div>

        {/* Overall Assessment Card */}
        {overallPool && (
          <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Award className="w-5 h-5 mr-2 text-purple-400" />
                Pool Assessment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-purple-950/30 p-4 rounded-lg">
                  <div className="text-xs text-purple-300/70 mb-1">Quality</div>
                  <div className="text-lg font-bold text-white">{overallPool}</div>
                </div>
                <div className="bg-purple-950/30 p-4 rounded-lg">
                  <div className="text-xs text-purple-300/70 mb-1">Skill Gaps</div>
                  <div className="text-sm text-white">{topMissingSkill}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* HR Recommendations Card */}
        {hrQuickRecommendation && (
          <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <Scale className="w-5 h-5 mr-2 text-pink-400" />
                HR Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-purple-950/30 p-4 rounded-lg">
                <h4 className="text-purple-200 font-bold mb-2">📋 Hiring Decision</h4>
                <p className="text-white">{hrQuickRecommendation}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Candidates Ranking */}
        <div className="grid gap-6">
          {comparisonResults.map((result, index) => (
            <Card 
              key={index}
              className={`bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl transition-all duration-300 ${
                result.rank === 1 ? 'ring-2 ring-yellow-400/50 shadow-yellow-400/20' : 'hover:shadow-purple-600/20'
              }`}
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-6">
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center gap-3 flex-wrap">
                      <Badge className={`${getRankBadge(result.rank)} text-lg px-3 py-1 font-black`}>
                        {result.rank === 1 && '🥇'} 
                        {result.rank === 2 && '🥈'} 
                        {result.rank === 3 && '🥉'}
                        {result.rank > 3 && `#${result.rank}`}
                      </Badge>
                      <h3 className="text-2xl font-bold text-white">{result.candidate_name}</h3>
                      {result.rank === 1 && (
                        <Badge className="bg-green-500/30 text-green-200 border-green-400/50 font-bold">
                          ⭐ BEST FIT
                        </Badge>
                      )}
                    </div>

                    {result.rank === 1 && (
                      <div className="bg-green-900/20 p-4 rounded-xl border border-green-600/30">
                        <p className="text-green-100 font-medium">
                          <Award className="w-4 h-4 inline mr-2" />
                          {result.why_this_verdict}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-purple-950/30 p-3 rounded-lg">
                        <div className="text-xs text-purple-300/70 mb-1">Core Skills</div>
                        <div className="text-2xl font-bold text-white">{result.core_skill_fit?.toFixed(1)}%</div>
                      </div>
                      <div className="bg-purple-950/30 p-3 rounded-lg">
                        <div className="text-xs text-purple-300/70 mb-1">Domain Fit</div>
                        <div className="text-2xl font-bold text-white">{result.domain_fit?.toFixed(1)}%</div>
                      </div>
                      <div className="bg-purple-950/30 p-3 rounded-lg">
                        <div className="text-xs text-purple-300/70 mb-1">Experience</div>
                        <div className="text-2xl font-bold text-white">{result.years_of_experience} yr</div>
                      </div>
                      <div className="bg-purple-950/30 p-3 rounded-lg">
                        <div className="text-xs text-purple-300/70 mb-1">ATS Score</div>
                        <div className="text-2xl font-bold text-white">{result.must_have_matched?.toFixed(1)}%</div>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="bg-green-900/20 p-4 rounded-lg border border-green-600/30">
                        <h4 className="text-green-200 font-bold mb-2 flex items-center">
                          <TrendingUp className="w-4 h-4 mr-2" />
                          Strengths
                        </h4>
                        <ul className="space-y-1 text-sm text-green-100/90">
                          {result.strengths.map((strength, idx) => (
                            <li key={idx}>✓ {strength}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="bg-red-900/20 p-4 rounded-lg border border-red-600/30">
                        <h4 className="text-red-200 font-bold mb-2">⚠️ Areas to Improve</h4>
                        <ul className="space-y-1 text-sm text-red-100/90">
                          {result.concerns.map((weakness, idx) => (
                            <li key={idx}>• {weakness}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    <div className={`text-6xl font-black ${getScoreColor(result.final_score)} mb-2`}>
                      {result.final_score.toFixed(1)}
                    </div>
                    <Badge className={`${getScoreBadge(result.final_score)} font-bold text-sm px-3 py-1`}>
                      Overall Score
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      {/* Hero Section */}
      <div className="text-center space-y-6 py-8">
        <div className="inline-block">
          <h2 className="text-5xl font-black mb-3 leading-tight">
            <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-purple-300 bg-clip-text text-transparent drop-shadow-lg">
              Compare Candidates
            </span>
          </h2>
          <div className="h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent rounded-full" />
        </div>
        <p className="text-purple-200/80 text-xl max-w-3xl mx-auto leading-relaxed">
          Upload 2-10 resumes and 1 job description to get intelligent side-by-side comparison with rankings
        </p>
      </div>

      {/* Resumes Section */}
      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl">
        <CardHeader>
          <CardTitle className="text-white text-2xl flex items-center justify-between">
            <span className="flex items-center">
              <FileText className="w-6 h-6 mr-3 text-purple-400" />
              Resumes ({resumes.length}/{MAX_RESUMES})
            </span>
            <Button
              size="default"
              variant="outline"
              onClick={() => document.getElementById('resume-upload-compare')?.click()}
              disabled={isExtracting || resumes.length >= MAX_RESUMES}
              className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white font-semibold"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Extracting...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5 mr-2" />
                  Add Resume
                </>
              )}
            </Button>
            <input
              id="resume-upload-compare"
              type="file"
              accept=".pdf, .docx, .txt"
              onChange={(e) => e.target.files && handleFileUpload(e.target.files[0], false)}
              className="hidden"
            />
          </CardTitle>
          <CardDescription className="text-purple-200/70 text-base">
            Upload PDF, DOCX, or TXT files (minimum 2, maximum {MAX_RESUMES})
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resumes.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-purple-600/30 rounded-xl">
              <Upload className="w-12 h-12 mx-auto text-purple-400/50 mb-3" />
              <p className="text-purple-300/70">No resumes added yet. Click "Add Resume" to start.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {resumes.map((resume) => (
                <Card key={resume.id} className="bg-purple-950/30 border-purple-600/30 group hover:border-purple-500/50 transition-all">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white text-sm truncate mb-1">{resume.name}</h4>
                        <p className="text-xs text-purple-300/70">{resume.text.length} characters</p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeResume(resume.id)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-900/20 h-8 w-8 p-0"
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Job Description Section */}
      <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl">
        <CardHeader className="space-y-2 pb-4">
          <CardTitle className="flex items-center justify-between text-white text-2xl font-bold">
            <span className="flex items-center">
              <Scale className="w-6 h-6 mr-3 text-pink-400" />
              Job Description
            </span>
            <Button
              size="default"
              variant="outline"
              onClick={() => document.getElementById('jd-upload-compare')?.click()}
              disabled={isExtracting}
              className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white font-semibold"
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Extracting...
                </>
              ) : (
                <>
                  <Upload className="w-5 h-5 mr-2" />
                  Upload JD
                </>
              )}
            </Button>
            <input
              id="jd-upload-compare"
              type="file"
              accept=".pdf, .docx, .txt"
              onChange={(e) => e.target.files && handleFileUpload(e.target.files[0], true)}
              className="hidden"
            />
          </CardTitle>
          <CardDescription className="text-purple-200/70 text-base">
            Paste or upload the job description to compare against
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Paste job description here..."
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            className="min-h-[200px] bg-[#0A0118] border-[#2D1B4E] text-gray-100 resize-none focus:border-pink-500 focus:ring-pink-500/50 transition-all placeholder:text-purple-300/30 text-base"
          />
          <div className="text-sm text-purple-300/70 font-medium">
            {jdText.length > 0 ? `${jdText.length} characters` : 'No content yet'}
          </div>
        </CardContent>
      </Card>

      {/* Compare Button */}
      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={handleCompare}
          disabled={isComparing || resumes.length < 2 || !jdText.trim()}
          className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-10 py-6 text-lg font-bold shadow-2xl shadow-purple-600/30"
        >
          {isComparing ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Comparing Candidates...
            </>
          ) : (
            <>
              <Scale className="w-5 h-5 mr-2" />
              Compare {resumes.length} Candidates
            </>
          )}
        </Button>
      </div>

      {/* How It Works */}
      <div className="bg-gradient-to-br from-purple-900/20 to-pink-900/20 rounded-xl p-6 border border-purple-700/50">
        <h3 className="text-xl font-bold mb-4 text-white">How Comparison Works</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-xl font-bold">1</span>
            </div>
            <h4 className="font-semibold mb-2 text-white">Parallel Evaluation</h4>
            <p className="text-sm text-purple-200/80">Each resume is evaluated against the same JD with identical criteria</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-pink-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-xl font-bold">2</span>
            </div>
            <h4 className="font-semibold mb-2 text-white">Smart Ranking</h4>
            <p className="text-sm text-purple-200/80">Candidates ranked by final score with strengths/weaknesses analysis</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-xl font-bold">3</span>
            </div>
            <h4 className="font-semibold mb-2 text-white">Best Fit Identified</h4>
            <p className="text-sm text-purple-200/80">Top candidate highlighted with detailed reasoning for selection</p>
          </div>
        </div>
      </div>
    </div>
  );
}