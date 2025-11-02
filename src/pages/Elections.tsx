import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import { Vote, Clock, CheckCircle, AlertCircle, Search, Users, Calendar } from 'lucide-react';

interface Election {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'completed';
  start_date: string;
  end_date: string;
  created_at: string;
  candidate_count?: number;
}

interface VoteStatus {
  election_id: string;
  has_voted: boolean;
}

export default function Elections() {
  const { profile } = useAuth();
  const [elections, setElections] = useState<Election[]>([]);
  const [voteStatuses, setVoteStatuses] = useState<VoteStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchElections();
  }, []);

  const fetchElections = async () => {
    try {
      // Fetch elections
      const electionsData = await apiClient.getElections();
      
      // Filter for active and completed elections
      const filteredElections = electionsData.filter(election => 
        election.status === 'active' || election.status === 'completed'
      );

      // Get candidate counts for each election
      const electionsWithCounts = await Promise.all(
        filteredElections.map(async (election) => {
          try {
            const candidates = await apiClient.getElectionCandidates(election.id);
            return {
              ...election,
              candidate_count: candidates.length
            };
          } catch {
            return {
              ...election,
              candidate_count: 0
            };
          }
        })
      );

      // Fetch user's vote statuses for each election
      const voteStatusPromises = electionsWithCounts.map(async (election) => {
        try {
          const voteStatus = await apiClient.getVoteStatus(election.id);
          return {
            election_id: election.id,
            has_voted: voteStatus.has_voted
          };
        } catch {
          return {
            election_id: election.id,
            has_voted: false
          };
        }
      });

      const voteStatusData = await Promise.all(voteStatusPromises);

      setElections(electionsWithCounts);
      setVoteStatuses(voteStatusData);
    } catch (error: any) {
      setError(error.message || 'Failed to fetch elections');
    } finally {
      setLoading(false);
    }
  };

  const hasVoted = (electionId: string) => {
    return voteStatuses.some(status => status.election_id === electionId && status.has_voted);
  };

  const getElectionStatus = (election: Election) => {
    const now = new Date();
    const startDate = new Date(election.start_date);
    const endDate = new Date(election.end_date);

    if (now < startDate) return 'upcoming';
    if (now > endDate) return 'ended';
    return 'active';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'upcoming': return 'secondary';
      case 'ended': return 'outline';
      default: return 'secondary';
    }
  };

  const filteredElections = elections.filter(election =>
    election.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    election.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Elections</h1>
          <p className="text-muted-foreground">
            Participate in active elections and view results
          </p>
        </div>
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
            Your account is not yet verified. Please complete facial recognition verification to vote.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search elections..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {filteredElections.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <Vote className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">
                {searchTerm ? 'No elections found' : 'No elections available'}
              </h3>
              <p className="text-muted-foreground">
                {searchTerm 
                  ? 'Try adjusting your search terms.' 
                  : 'There are currently no elections available.'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredElections.map((election) => {
            const status = getElectionStatus(election);
            const voted = hasVoted(election.id);
            const canVote = status === 'active' && !voted && profile?.is_verified;
            
            return (
              <Card key={election.id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg leading-tight">
                        {election.title}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusColor(status)}>
                          {status === 'active' ? 'Active' : status === 'upcoming' ? 'Upcoming' : 'Ended'}
                        </Badge>
                        {voted && (
                          <Badge variant="outline" className="text-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Voted
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <CardDescription className="line-clamp-2">
                    {election.description}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        <span>{election.candidate_count} candidates</span>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        <span>
                          Starts: {new Date(election.start_date).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>
                          Ends: {new Date(election.end_date).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <Button 
                      asChild 
                      className="w-full"
                      disabled={!canVote && status === 'active'}
                      variant={canVote ? 'default' : 'outline'}
                    >
                      <Link to={`/elections/${election.id}`}>
                        {status === 'upcoming' ? 'View Details' :
                         voted ? 'View Results' :
                         canVote ? 'Vote Now' :
                         status === 'active' ? 'Verification Required' :
                         'View Results'}
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}