import { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { Upload, FileText, Briefcase, Loader2, Trash2 } from 'lucide-react';
import { Textarea } from '@/app/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { toast } from 'sonner';
import { EvaluationResults } from '@/app/components/EvaluationResults';
import { getSupabaseClient } from '@/utils/supabase/client';
import { projectId, publicAnonKey } from '/utils/supabase/info';
import mammoth from 'mammoth';

const supabase = getSupabaseClient();

interface DashboardProps {
  evaluationResult: any;
  setEvaluationResult: (result: any) => void;
}

export function Dashboard({ evaluationResult, setEvaluationResult }: DashboardProps) {
  const [resumeText, setResumeText] = useState('');
  const [jdText, setJdText] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isExtractingResume, setIsExtractingResume] = useState(false);
  const [isExtractingJD, setIsExtractingJD] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);

  const extractTextFromDOCX = async (file: File): Promise<string> => {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  };

  const handleFileUpload = async (file: File, setter: (text: string) => void, setExtracting: (val: boolean) => void) => {
    setExtracting(true);
    try {
      let text = '';
      const fileType = file.type;
      const fileName = file.name.toLowerCase();

      if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
        // PDF extraction via backend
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

      setter(text.trim());
      toast.success('Document text extracted successfully!');
    } catch (error: any) {
      toast.error(`Failed to extract text: ${error.message}`);
    } finally {
      setExtracting(false);
    }
  };

  const handleEvaluate = async () => {
    if (!resumeText.trim() || !jdText.trim()) {
      toast.error('Please provide both resume and job description');
      return;
    }

    setIsEvaluating(true);
    const toastId = toast.info('Starting hybrid AI evaluation...');

    const serverBaseUrl = `https://${projectId}.supabase.co/functions/v1/make-server-83c47fea`;
    
    // First, check if server is healthy
    try {
      console.log('Checking server health...');
      const healthResponse = await fetch(`${serverBaseUrl}/health`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
        },
      });
      
      if (healthResponse.ok) {
        const healthData = await healthResponse.json();
        console.log('✅ Server is healthy:', healthData);
      } else {
        console.warn('⚠️ Health check failed with status:', healthResponse.status);
      }
    } catch (healthError) {
      console.error('❌ Health check failed:', healthError);
      toast.error(
        'Cannot connect to the backend server. Please ensure the Supabase Edge Function is deployed and running.',
        { id: toastId, duration: 8000 }
      );
      setIsEvaluating(false);
      return;
    }
    
    // Retry logic with exponential backoff for cold starts
    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        if (attempt > 0) {
          toast.loading(`Backend is processing... Retry ${attempt}/${maxRetries}`, { id: toastId });
          await new Promise(resolve => setTimeout(resolve, 10000 * attempt)); // 10s, 20s, 30s delays
        }

        console.log(`Calling server (attempt ${attempt + 1}/${maxRetries}):`, `${serverBaseUrl}/evaluate`);
        
        const response = await fetch(`${serverBaseUrl}/evaluate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`,
          },
          body: JSON.stringify({
            resume_text: resumeText,
            jd_text: jdText,
          }),
        });

        console.log('Response status:', response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Server response error:', response.status, errorText);
          throw new Error(`Server error (${response.status}): ${errorText}`);
        }

        const data = await response.json();

        if (!data.success) {
          throw new Error(data.error || 'Evaluation failed');
        }

        setEvaluationResult(data.result);
        toast.success('Evaluation complete!', { id: toastId });
        return; // Success - exit retry loop
      } catch (error) {
        console.error(`Evaluation error (attempt ${attempt + 1}):`, error);
        
        // Check if it's a network/connection error
        if (error instanceof TypeError && error.message === 'Failed to fetch') {
          attempt++;
          if (attempt >= maxRetries) {
            toast.error(
              'Cannot connect to backend after multiple attempts. The Supabase Edge Function may be cold-starting. Please wait 1 minute and try again, or check the browser console for details.',
              { id: toastId, duration: 8000 }
            );
          }
          // Continue to next retry
        } else {
          // Non-network error - don't retry
          toast.error(error instanceof Error ? error.message : 'Failed to evaluate resume', { id: toastId });
          break;
        }
      }
    }

    setIsEvaluating(false);
  };

  const handleClearCache = async () => {
    setIsClearingCache(true);
    const toastId = toast.loading('Clearing evaluation cache...');
    
    try {
      const serverBaseUrl = `https://${projectId}.supabase.co/functions/v1/make-server-83c47fea`;
      
      const response = await fetch(`${serverBaseUrl}/clear-cache`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to clear cache');
      }

      toast.success(
        data.cleared_count > 0 
          ? `Cleared ${data.cleared_count} cached evaluation(s). Next evaluation will use updated scoring logic.`
          : 'No cached evaluations found.',
        { id: toastId }
      );
    } catch (error: any) {
      console.error('Clear cache error:', error);
      toast.error(`Failed to clear cache: ${error.message}`, { id: toastId });
    } finally {
      setIsClearingCache(false);
    }
  };

  if (evaluationResult) {
    return (
      <div className="space-y-6">
        <Button
          variant="outline"
          onClick={() => setEvaluationResult(null)}
          className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white transition-all duration-200 shadow-lg hover:shadow-purple-600/20"
        >
          ← New Evaluation
        </Button>
        <EvaluationResults result={evaluationResult} />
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
              AI-Powered Resume Intelligence
            </span>
          </h2>
          <div className="h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent rounded-full" />
        </div>
        <p className="text-purple-200/80 text-xl max-w-3xl mx-auto leading-relaxed">
          Upload a resume and job description for world-class, explainable evaluation powered by hybrid AI + deterministic scoring
        </p>
      </div>

      {/* Input Cards */}
      <div className="grid lg:grid-cols-2 gap-8">
        <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl hover:shadow-purple-600/20 transition-all duration-300">
          <CardHeader className="space-y-2 pb-4">
            <CardTitle className="flex items-center text-white text-2xl font-bold">
              <FileText className="w-6 h-6 mr-3 text-purple-400" />
              Resume
            </CardTitle>
            <CardDescription className="text-purple-200/70 text-base">
              Paste the candidate's resume text or upload a document (PDF, DOCX, TXT)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Paste resume text here...&#10;&#10;Example:&#10;John Doe&#10;Software Engineer with 3 years of experience in React, Node.js, and Python.&#10;&#10;Experience:&#10;- ABC Corp (2021-2024): Full-stack developer..."
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="min-h-[320px] bg-[#0A0118] border-[#2D1B4E] text-gray-100 resize-none focus:border-purple-500 focus:ring-purple-500/50 transition-all placeholder:text-purple-300/30 text-base"
            />
            <div className="flex items-center justify-between pt-2">
              <div className="text-sm text-purple-300/70 font-medium">
                {resumeText.length > 0 ? `${resumeText.length} characters` : 'No content yet'}
              </div>
              <Button
                size="default"
                variant="outline"
                onClick={() => document.getElementById('resume-upload')?.click()}
                disabled={isExtractingResume}
                className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white transition-all duration-200 font-semibold shadow-lg hover:shadow-purple-600/30"
              >
                {isExtractingResume ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 mr-2" />
                    Upload File
                  </>
                )}
              </Button>
              <input
                id="resume-upload"
                type="file"
                accept=".pdf, .docx, .txt"
                onChange={(e) => e.target.files && handleFileUpload(e.target.files[0], setResumeText, setIsExtractingResume)}
                className="hidden"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-2xl hover:shadow-purple-600/20 transition-all duration-300">
          <CardHeader className="space-y-2 pb-4">
            <CardTitle className="flex items-center text-white text-2xl font-bold">
              <Briefcase className="w-6 h-6 mr-3 text-pink-400" />
              Job Description
            </CardTitle>
            <CardDescription className="text-purple-200/70 text-base">
              Paste the job description to evaluate against (PDF, DOCX, TXT)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="Paste job description here...&#10;&#10;Example:&#10;Senior Full Stack Engineer&#10;&#10;Requirements:&#10;- 5+ years of experience with React, Node.js&#10;- Strong understanding of microservices..."
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              className="min-h-[320px] bg-[#0A0118] border-[#2D1B4E] text-gray-100 resize-none focus:border-pink-500 focus:ring-pink-500/50 transition-all placeholder:text-purple-300/30 text-base"
            />
            <div className="flex items-center justify-between pt-2">
              <div className="text-sm text-purple-300/70 font-medium">
                {jdText.length > 0 ? `${jdText.length} characters` : 'No content yet'}
              </div>
              <Button
                size="default"
                variant="outline"
                onClick={() => document.getElementById('jd-upload')?.click()}
                disabled={isExtractingJD}
                className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white transition-all duration-200 font-semibold shadow-lg hover:shadow-purple-600/30"
              >
                {isExtractingJD ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Extracting...
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 mr-2" />
                    Upload File
                  </>
                )}
              </Button>
              <input
                id="jd-upload"
                type="file"
                accept=".pdf, .docx, .txt"
                onChange={(e) => e.target.files && handleFileUpload(e.target.files[0], setJdText, setIsExtractingJD)}
                className="hidden"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-center">
        <Button
          size="lg"
          onClick={handleEvaluate}
          disabled={isEvaluating || !resumeText.trim() || !jdText.trim()}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-6 text-lg"
        >
          {isEvaluating ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Evaluating... (This may take 30-60 seconds)
            </>
          ) : (
            <>
              <Upload className="w-5 h-5 mr-2" />
              Start Hybrid AI Evaluation
            </>
          )}
        </Button>
      </div>

      <div className="mt-12 bg-gray-800/30 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold mb-4 text-white">How It Works</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-xl font-bold">1</span>
            </div>
            <h4 className="font-semibold mb-2 text-white">Semantic Extraction</h4>
            <p className="text-sm text-gray-400">LLM extracts facts, skills, and experience with evidence tracking</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-xl font-bold">2</span>
            </div>
            <h4 className="font-semibold mb-2 text-white">Deterministic Scoring</h4>
            <p className="text-sm text-gray-400">Fixed, auditable logic calculates scores with penalties and compensations</p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 bg-pink-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-xl font-bold">3</span>
            </div>
            <h4 className="font-semibold mb-2 text-white">AI Audit & Explain</h4>
            <p className="text-sm text-gray-400">Audit layer verifies results; explanation layer provides transparency</p>
          </div>
        </div>
        
        {/* Clear Cache Button - Developer Tool */}
        <div className="mt-6 flex justify-center">
          <Button
            size="sm"
            variant="outline"
            onClick={handleClearCache}
            disabled={isClearingCache}
            className="bg-red-900/20 border-red-600/40 hover:bg-red-800/30 text-red-300 hover:text-red-200 transition-all duration-200 text-sm"
          >
            {isClearingCache ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Clearing cache...
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 mr-2" />
                Clear Evaluation Cache
              </>
            )}
          </Button>
        </div>
        <p className="text-xs text-gray-500 text-center mt-2">
          Use this after bug fixes to force re-evaluation with updated scoring logic (v3.0.0)
        </p>
      </div>
    </div>
  );
}