import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';
import { Vote, Users, Clock, CheckCircle, AlertCircle, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Election {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'completed';
  start_date: string;
  end_date: string;
  created_at: string;
}

interface VoteStatus {
  election_id: string;
  has_voted: boolean;
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [elections, setElections] = useState<Election[]>([]);
  const [voteStatuses, setVoteStatuses] = useState<VoteStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch active elections
      const electionsData = await apiClient.getElections('active');

      // Fetch user's vote statuses for each election
      const voteStatusPromises = electionsData.map(async (election: any) => {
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

      setElections(electionsData);
      setVoteStatuses(voteStatusData);
    } catch (error: any) {
      setError(error.message || 'Failed to fetch dashboard data');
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
          <h1 className="text-3xl font-bold">
            {profile?.role === 'admin' ? 'Admin Dashboard' : 'Voter Dashboard'}
          </h1>
          <p className="text-muted-foreground">
            Welcome back, {profile?.full_name}
          </p>
        </div>
        {profile?.role === 'admin' && (
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <Badge variant="secondary">Administrator</Badge>
          </div>
        )}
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
            Your account is not yet verified. Please complete facial recognition verification to participate in elections.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Elections</CardTitle>
            <Vote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{elections.length}</div>
            <p className="text-xs text-muted-foreground">Elections you can vote in</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Your Votes</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{voteStatuses.length}</div>
            <p className="text-xs text-muted-foreground">Elections you've participated in</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Account Status</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {profile?.is_verified ? 'Verified' : 'Pending'}
            </div>
            <p className="text-xs text-muted-foreground">Verification status</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Active Elections</h2>
        
        {elections.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Vote className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No Active Elections</h3>
                <p className="text-muted-foreground">
                  There are currently no active elections. Check back later.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {elections.map((election) => {
              const status = getElectionStatus(election);
              const voted = hasVoted(election.id);
              
              return (
                <Card key={election.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{election.title}</CardTitle>
                      <div className="flex gap-2">
                        <Badge variant={status === 'active' ? 'default' : 'secondary'}>
                          {status}
                        </Badge>
                        {voted && (
                          <Badge variant="outline" className="text-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Voted
                          </Badge>
                        )}
                      </div>
                    </div>
                    <CardDescription>{election.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>
                          Ends: {new Date(election.end_date).toLocaleDateString()}
                        </span>
                      </div>
                      <Button 
                        asChild 
                        disabled={voted || !profile?.is_verified}
                        size="sm"
                      >
                        <Link to={`/elections/${election.id}`}>
                          {voted ? 'View Results' : 'Vote Now'}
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
    </div>
  );
}