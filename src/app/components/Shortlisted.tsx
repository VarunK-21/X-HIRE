import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Star, Trash2, Loader2, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '/utils/supabase/info';

export function Shortlisted() {
  const [shortlisted, setShortlisted] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetchShortlisted();
  }, []);

  const fetchShortlisted = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-83c47fea/shortlisted`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setShortlisted(data.shortlisted || []);
      }
    } catch (error) {
      console.error('Error fetching shortlisted candidates:', error);
      toast.error('Failed to load shortlisted candidates');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemove = async (evaluationId: string) => {
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-83c47fea/shortlist/${evaluationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setShortlisted(prev => prev.filter(c => c.evaluation_id !== evaluationId));
        toast.success('Removed from shortlist');
      }
    } catch (error) {
      toast.error('Failed to remove candidate');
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

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
      </div>
    );
  }

  if (shortlisted.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="relative inline-block mb-6">
          <div className="absolute inset-0 bg-purple-600/20 blur-2xl rounded-full"></div>
          <Star className="w-20 h-20 mx-auto text-purple-400/50 relative" />
        </div>
        <h2 className="text-3xl font-bold mb-3">
          <span className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
            No Shortlisted Candidates
          </span>
        </h2>
        <p className="text-purple-200/70 text-lg">
          Candidates you shortlist will appear here for easy access
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-black">
          <span className="bg-gradient-to-r from-purple-300 via-pink-300 to-purple-300 bg-clip-text text-transparent">
            Shortlisted Candidates
          </span>
        </h2>
        <p className="text-purple-200/80 text-lg">
          {shortlisted.length} candidate{shortlisted.length !== 1 ? 's' : ''} ready for review
        </p>
      </div>

      <div className="grid gap-6">
        {shortlisted.map((candidate) => (
          <Card 
            key={candidate.evaluation_id} 
            className="bg-gradient-to-br from-[#120826] to-[#1A0F2E] border-[#2D1B4E] shadow-xl hover:shadow-purple-600/20 transition-all duration-300"
          >
            <CardContent className="pt-6">
              <div className="flex items-start justify-between gap-6">
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-2xl font-bold text-white">{candidate.candidate_name}</h3>
                    <Badge className="bg-purple-600/30 text-purple-200 border-purple-500/50 font-semibold">
                      {candidate.jd_title}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-purple-300/70">
                    <span>📅 Added {new Date(candidate.timestamp).toLocaleDateString()}</span>
                    <span>⏰ {new Date(candidate.timestamp).toLocaleTimeString()}</span>
                  </div>

                  {candidate.notes && (
                    <div className="bg-purple-950/50 p-3 rounded-lg border border-purple-600/30 mt-3">
                      <p className="text-sm text-purple-100/90 italic">"{candidate.notes}"</p>
                    </div>
                  )}

                  {expandedId === candidate.evaluation_id && candidate.evaluation_data && (
                    <div className="mt-4 p-4 bg-purple-950/30 rounded-xl border border-purple-600/30 space-y-3">
                      <h4 className="font-bold text-purple-200">Quick Summary:</h4>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-purple-300/70">Core Skills: </span>
                          <span className="text-white font-medium">
                            {candidate.evaluation_data?.core_skill_fit || 'N/A'}%
                          </span>
                        </div>
                        <div>
                          <span className="text-purple-300/70">Domain Fit: </span>
                          <span className="text-white font-medium">
                            {candidate.evaluation_data?.domain_fit || 'N/A'}%
                          </span>
                        </div>
                        <div>
                          <span className="text-purple-300/70">Experience: </span>
                          <span className="text-white font-medium">
                            {candidate.evaluation_data?.years_of_experience || 'N/A'} years
                          </span>
                        </div>
                        <div>
                          <span className="text-purple-300/70">ATS Score: </span>
                          <span className="text-white font-medium">
                            {candidate.evaluation_data?.ats_hygiene_score || 'N/A'}%
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-end gap-3">
                  <div className="text-center">
                    <div className={`text-5xl font-black ${getScoreColor(candidate.score)} mb-1`}>
                      {candidate.score.toFixed(1)}
                    </div>
                    <Badge className={`${getScoreBadge(candidate.score)} font-bold`}>
                      Overall Score
                    </Badge>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setExpandedId(expandedId === candidate.evaluation_id ? null : candidate.evaluation_id)}
                      className="bg-purple-900/30 border-purple-600/50 hover:bg-purple-800/40 text-purple-200 hover:text-white"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      {expandedId === candidate.evaluation_id ? 'Hide' : 'View'}
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemove(candidate.evaluation_id)}
                      className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
