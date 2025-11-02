import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart3, Users, Vote, Trophy } from 'lucide-react';

interface Election {
  id: string;
  title: string;
  status: string;
  start_date: string;
  end_date: string;
}

interface VoteResult {
  candidate_id: string;
  candidate_name: string;
  vote_count: number;
  percentage: number;
}

interface ElectionStats {
  totalVotes: number;
  totalCandidates: number;
  winner?: VoteResult;
}

export default function VoteResults() {
  const [elections, setElections] = useState<Election[]>([]);
  const [selectedElection, setSelectedElection] = useState<string>('');
  const [voteResults, setVoteResults] = useState<VoteResult[]>([]);
  const [stats, setStats] = useState<ElectionStats>({ totalVotes: 0, totalCandidates: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchElections();
  }, []);

  useEffect(() => {
    if (selectedElection) {
      fetchVoteResults(selectedElection);
    }
  }, [selectedElection]);

  const fetchElections = async () => {
    try {
      const elections = await apiClient.getElections();
      setElections(elections);
      
      // Auto-select the first election
      if (elections && elections.length > 0) {
        setSelectedElection(elections[0].id);
      }
    } catch (error) {
      console.error('Error fetching elections:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVoteResults = async (electionId: string) => {
    setLoading(true);
    try {
      // Get election results
      const resultsData = await apiClient.getElectionResults(electionId);
      
      setVoteResults(resultsData.results);
      setStats({
        totalVotes: resultsData.total_votes,
        totalCandidates: resultsData.total_candidates,
        winner: resultsData.results.length > 0 ? resultsData.results[0] : undefined
      });

    } catch (error) {
      console.error('Error fetching vote results:', error);
    } finally {
      setLoading(false);
    }
  };

  const selectedElectionData = elections.find(e => e.id === selectedElection);

  if (loading && elections.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Vote Results</h1>
        <p className="text-muted-foreground">View voting results and election statistics</p>
      </div>

      {/* Election Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Select Election</CardTitle>
          <CardDescription>Choose an election to view its results</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedElection} onValueChange={setSelectedElection}>
            <SelectTrigger className="max-w-md">
              <SelectValue placeholder="Select an election" />
            </SelectTrigger>
            <SelectContent>
              {elections.map((election) => (
                <SelectItem key={election.id} value={election.id}>
                  {election.title} ({election.status})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {selectedElection && selectedElectionData && (
        <>
          {/* Election Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Vote className="h-5 w-5" />
                {selectedElectionData.title}
              </CardTitle>
              <CardDescription className="flex items-center gap-4">
                <Badge variant={selectedElectionData.status === 'active' ? 'default' : 'secondary'}>
                  {selectedElectionData.status}
                </Badge>
                <span>
                  {new Date(selectedElectionData.start_date).toLocaleDateString()} - 
                  {new Date(selectedElectionData.end_date).toLocaleDateString()}
                </span>
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalVotes}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Candidates</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalCandidates}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Leading Candidate</CardTitle>
                <Trophy className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold truncate">
                  {stats.winner ? stats.winner.candidate_name : 'No votes yet'}
                </div>
                {stats.winner && (
                  <p className="text-xs text-muted-foreground">
                    {stats.winner.vote_count} votes ({stats.winner.percentage}%)
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Detailed Results */}
          <Card>
            <CardHeader>
              <CardTitle>Detailed Results</CardTitle>
              <CardDescription>Vote distribution among all candidates</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : voteResults.length > 0 ? (
                <div className="space-y-4">
                  {voteResults.map((result, index) => (
                    <div key={result.candidate_id} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          {index === 0 && result.vote_count > 0 && (
                            <Trophy className="h-4 w-4 text-yellow-500" />
                          )}
                          <span className="font-medium">{result.candidate_name}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {result.vote_count} votes ({result.percentage}%)
                        </div>
                      </div>
                      <Progress value={result.percentage} className="h-2" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No votes have been cast in this election yet.
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {elections.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">No elections found. Create an election first to view results.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}