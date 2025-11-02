import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { apiClient } from '@/lib/api';
import { 
  Vote, 
  Users, 
  Shield, 
  AlertCircle, 
  BarChart3, 
  Clock,
  Plus,
  TrendingUp 
} from 'lucide-react';

interface DashboardStats {
  totalElections: number;
  activeElections: number;
  totalCandidates: number;
  totalVotes: number;
  totalUsers: number;
  verifiedUsers: number;
}

interface RecentElection {
  id: string;
  title: string;
  status: string;
  vote_count: number;
  created_at: string;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalElections: 0,
    activeElections: 0,
    totalCandidates: 0,
    totalVotes: 0,
    totalUsers: 0,
    verifiedUsers: 0,
  });
  const [recentElections, setRecentElections] = useState<RecentElection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch admin stats
      const statsData = await apiClient.getAdminStats();
      
      // Fetch elections
      const elections = await apiClient.getElections();

      // Get candidate counts for each election
      const electionsWithCandidateCounts = await Promise.all(
        elections.map(async (election) => {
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

      // Get vote counts for each election
      const electionsWithVoteCounts = await Promise.all(
        electionsWithCandidateCounts.map(async (election) => {
          try {
            const voteCounts = await apiClient.getVoteCounts(election.id);
            const totalVotes = voteCounts.reduce((sum, count) => sum + count.vote_count, 0);
            return {
              ...election,
              vote_count: totalVotes
            };
          } catch {
            return {
              ...election,
              vote_count: 0
            };
          }
        })
      );

      // Get recent elections (last 5)
      const recentElections = electionsWithVoteCounts
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5);

      setStats({
        totalElections: statsData.total_elections,
        activeElections: statsData.active_elections,
        totalCandidates: statsData.total_candidates,
        totalVotes: statsData.total_votes,
        totalUsers: statsData.total_users,
        verifiedUsers: statsData.verified_users,
      });

      setRecentElections(recentElections);
    } catch (error: any) {
      setError(error.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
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
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Manage elections, candidates, and monitor system performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <Badge variant="secondary">Administrator</Badge>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Elections</CardTitle>
            <Vote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalElections}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeElections} currently active
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalVotes}</div>
            <p className="text-xs text-muted-foreground">
              Recorded on blockchain
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Registered Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {stats.verifiedUsers} verified
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Candidates</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCandidates}</div>
            <p className="text-xs text-muted-foreground">
              Across all elections
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <Button asChild className="h-20 flex-col">
              <Link to="/admin/elections/new">
                <Plus className="h-6 w-6 mb-2" />
                Create Election
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-20 flex-col">
              <Link to="/admin/candidates">
                <Users className="h-6 w-6 mb-2" />
                Manage Candidates
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-20 flex-col">
              <Link to="/admin/blockchain">
                <Clock className="h-6 w-6 mb-2" />
                View Blockchain
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Elections */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Elections</CardTitle>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/elections">View All</Link>
            </Button>
          </div>
          <CardDescription>
            Latest election activity and vote counts
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentElections.length === 0 ? (
            <div className="text-center py-6">
              <Vote className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No elections created yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentElections.map((election) => (
                <div key={election.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <h4 className="font-medium">{election.title}</h4>
                    <div className="flex items-center gap-2">
                      <Badge variant={election.status === 'active' ? 'default' : 'secondary'}>
                        {election.status}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {election.vote_count} votes
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {new Date(election.created_at).toLocaleDateString()}
                    </span>
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/admin/elections/${election.id}`}>
                        View
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}