import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import { FacialRecognition } from '@/components/FacialRecognition';
import { useToast } from '@/hooks/use-toast';
import { 
  Vote, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Users, 
  Calendar,
  ArrowLeft,
  Shield,
  Loader2
} from 'lucide-react';

interface Election {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'completed';
  start_date: string;
  end_date: string;
  created_at: string;
}

interface Candidate {
  id: string;
  name: string;
  description: string;
  image_url?: string;
}

interface VoteCount {
  candidate_id: string;
  vote_count: number;
}

export default function ElectionDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { toast } = useToast();
  
  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [voteCounts, setVoteCounts] = useState<VoteCount[]>([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState('');
  
  const [selectedCandidate, setSelectedCandidate] = useState<string | null>(null);
  const [showFacialRecognition, setShowFacialRecognition] = useState(false);
  const [facialVerified, setFacialVerified] = useState(false);
  const [capturedImageBase64, setCapturedImageBase64] = useState<string | null>(null);
  useEffect(() => {
    if (id) {
      fetchElectionDetails();
    }
  }, [id]);

  const fetchElectionDetails = async () => {
    if (!id) return;
    
    try {
      // Fetch election details
      const electionData = await apiClient.getElection(id);

      // Fetch candidates
      const candidatesData = await apiClient.getElectionCandidates(id);

      // Check if user has voted
      const voteStatusData = await apiClient.getVoteStatus(id);

      // Get vote counts
      const voteCountsData = await apiClient.getVoteCounts(id);

      setElection(electionData);
      setCandidates(candidatesData || []);
      setVoteCounts(voteCountsData || []);
      setHasVoted(voteStatusData?.has_voted || false);
    } catch (error: any) {
      setError(error.message || 'Failed to fetch election details');
    } finally {
      setLoading(false);
    }
  };

  const getElectionStatus = () => {
    if (!election) return 'unknown';
    
    const now = new Date();
    const startDate = new Date(election.start_date);
    const endDate = new Date(election.end_date);

    if (now < startDate) return 'upcoming';
    if (now > endDate) return 'ended';
    return 'active';
  };

  const handleVoteClick = (candidateId: string) => {
    if (!profile) {
      toast({
        title: "Error",
        description: "Please log in to vote.",
        variant: "destructive",
      });
      return;
    }

    if (!profile.is_verified) {
      toast({
        title: "Verification Required",
        description: "Please complete account verification in your profile to vote.",
        variant: "destructive",
      });
      return;
    }

    if (!profile.facial_image_url) {
      toast({
        title: "Facial Image Required",
        description: "Please add a facial recognition photo in your profile first.",
        variant: "destructive",
      });
      return;
    }

    setSelectedCandidate(candidateId);
    setShowFacialRecognition(true);
  };

  const handleFacialVerification = (verified: boolean, confidence?: number) => {
    setFacialVerified(verified);
    
    if (verified) {
      toast({
        title: "Identity Verified",
        description: `Facial recognition successful (${((confidence || 0) * 100).toFixed(1)}% confidence)`,
      });
    } else {
      toast({
        title: "Verification Failed",
        description: "Facial recognition failed. Please try again.",
        variant: "destructive",
      });
    }
  };

  const submitVote = async () => {
    if (!selectedCandidate || !facialVerified || !profile || !capturedImageBase64) return;

    setVoting(true);
    
    try {
      // Call API to record blockchain vote
      await apiClient.castVote(id!, {
        candidate_id: selectedCandidate,
        captured_image_base64: capturedImageBase64,
      });

      // Refresh data
      await fetchElectionDetails();
      
      setShowFacialRecognition(false);
      setSelectedCandidate(null);
      setFacialVerified(false);
      setCapturedImageBase64(null);
      
      toast({
        title: "Vote Recorded Successfully",
        description: "Your vote has been securely recorded on the blockchain.",
      });
      
    } catch (error: any) {
      toast({
        title: "Vote Failed",
        description: error.response?.data?.detail || "Failed to record vote. Please try again.",
        variant: "destructive",
      });
    } finally {
      setVoting(false);
    }
  };

  const getTotalVotes = () => {
    return voteCounts.reduce((total, count) => total + count.vote_count, 0);
  };

  const getVotePercentage = (candidateId: string) => {
    const total = getTotalVotes();
    if (total === 0) return 0;
    
    const candidateVotes = voteCounts.find(count => count.candidate_id === candidateId)?.vote_count || 0;
    return (candidateVotes / total) * 100;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!election) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">Election Not Found</h2>
        <p className="text-muted-foreground mb-4">The election you're looking for doesn't exist.</p>
        <Button onClick={() => navigate('/elections')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Elections
        </Button>
      </div>
    );
  }

  const status = getElectionStatus();
  const canVote = status === 'active' && !hasVoted && profile?.is_verified;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={() => navigate('/elections')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Elections
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!profile?.is_verified && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Your account is not yet verified. Please complete facial recognition verification in your profile to vote.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <CardTitle className="text-2xl">{election.title}</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant={status === 'active' ? 'default' : 'secondary'}>
                  {status === 'active' ? 'Active' : status === 'upcoming' ? 'Upcoming' : 'Ended'}
                </Badge>
                {hasVoted && (
                  <Badge variant="outline" className="text-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    You Voted
                  </Badge>
                )}
              </div>
            </div>
            <div className="text-right text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                <span>{getTotalVotes()} total votes</span>
              </div>
            </div>
          </div>
          <CardDescription>{election.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Starts: {new Date(election.start_date).toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Ends: {new Date(election.end_date).toLocaleString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Candidates</h2>
        
        {candidates.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Candidates</h3>
                <p className="text-muted-foreground">
                  No candidates have been registered for this election yet.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {candidates.map((candidate) => {
              const voteCount = voteCounts.find(count => count.candidate_id === candidate.id)?.vote_count || 0;
              const percentage = getVotePercentage(candidate.id);
              
              return (
                <Card key={candidate.id} className="relative overflow-hidden">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={candidate.image_url} />
                        <AvatarFallback>
                          {candidate.name.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-lg">{candidate.name}</CardTitle>
                        {(status === 'ended' || hasVoted) && (
                          <div className="text-sm text-muted-foreground">
                            {voteCount} votes ({percentage.toFixed(1)}%)
                          </div>
                        )}
                      </div>
                    </div>
                    {candidate.description && (
                      <CardDescription>{candidate.description}</CardDescription>
                    )}
                  </CardHeader>
                  
                  <CardContent>
                    {(status === 'ended' || hasVoted) && (
                      <div className="space-y-2">
                        <div className="w-full bg-secondary rounded-full h-2">
                          <div 
                            className="bg-primary h-2 rounded-full transition-all duration-300"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )}
                    
                    {canVote && (
                      <Button 
                        onClick={() => handleVoteClick(candidate.id)}
                        className="w-full"
                      >
                        <Vote className="h-4 w-4 mr-2" />
                        Vote for {candidate.name}
                      </Button>
                    )}
                    
                    {status === 'active' && !profile?.is_verified && (
                      <Button disabled className="w-full">
                        <Shield className="h-4 w-4 mr-2" />
                        Verification Required
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showFacialRecognition} onOpenChange={setShowFacialRecognition}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Verify Your Identity</DialogTitle>
            <DialogDescription>
              Complete facial recognition to cast your vote securely.
              {selectedCandidate && (
                <span className="block mt-2 font-medium">
                  Voting for: {candidates.find(c => c.id === selectedCandidate)?.name}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <FacialRecognition
            referenceImageUrl={profile?.facial_image_url}
            onVerificationComplete={handleFacialVerification}
            onImageCaptured={async (blob) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                const result = reader.result as string; // data URL
                setCapturedImageBase64(result);
              };
              reader.readAsDataURL(blob);
            }}
          />
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowFacialRecognition(false);
                setSelectedCandidate(null);
                setFacialVerified(false);
                setCapturedImageBase64(null);
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={submitVote}
              disabled={!facialVerified || voting}
            >
              {voting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Recording Vote...
                </>
              ) : (
                <>
                  <Vote className="h-4 w-4 mr-2" />
                  Cast Vote
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}