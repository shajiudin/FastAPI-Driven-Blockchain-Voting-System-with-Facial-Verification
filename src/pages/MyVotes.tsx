import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Vote, CheckCircle, Clock, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

interface MyVote {
  id: string;
  election_id: string;
  candidate_id: string;
  timestamp_voted: string;
  block_hash: string;
  block_index: number;
  is_verified: boolean;
  elections?: {
    title: string;
    status: string;
  };
  candidates?: {
    name: string;
  };
}

interface VotingStats {
  totalVotes: number;
  verifiedVotes: number;
  activeElectionVotes: number;
}

export default function MyVotes() {
  const { user } = useAuth();
  const [myVotes, setMyVotes] = useState<MyVote[]>([]);
  const [stats, setStats] = useState<VotingStats>({
    totalVotes: 0,
    verifiedVotes: 0,
    activeElectionVotes: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchMyVotes();
    }
  }, [user]);

  const fetchMyVotes = async () => {
    if (!user) return;

    try {
      const votes = await apiClient.getMyVotes();
      setMyVotes(votes || []);

      // Calculate stats
      const totalVotes = votes?.length || 0;
      const verifiedVotes = votes?.filter(vote => vote.is_verified).length || 0;
      const activeElectionVotes = votes?.filter(vote => 
        vote.elections?.status === 'active'
      ).length || 0;

      setStats({ totalVotes, verifiedVotes, activeElectionVotes });

    } catch (error) {
      console.error('Error fetching votes:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatBlockHash = (hash: string) => {
    return hash.length > 10 ? `${hash.substring(0, 10)}...` : hash;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Votes</h1>
        <p className="text-muted-foreground">View your voting history and blockchain records</p>
      </div>

      {/* Voting Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Votes Cast</CardTitle>
            <Vote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalVotes}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Verified Votes</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.verifiedVotes}</div>
            <p className="text-xs text-muted-foreground">
              {stats.totalVotes > 0 ? Math.round((stats.verifiedVotes / stats.totalVotes) * 100) : 0}% verified
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Elections</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeElectionVotes}</div>
            <p className="text-xs text-muted-foreground">Votes in ongoing elections</p>
          </CardContent>
        </Card>
      </div>

      {/* Voting History */}
      <Card>
        <CardHeader>
          <CardTitle>Voting History</CardTitle>
          <CardDescription>
            Your complete voting record secured on the blockchain
          </CardDescription>
        </CardHeader>
        <CardContent>
          {myVotes.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Election</TableHead>
                  <TableHead>Candidate</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Block #</TableHead>
                  <TableHead>Block Hash</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myVotes.map((vote) => (
                  <TableRow key={vote.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{vote.elections?.title}</div>
                        <Badge 
                          variant={vote.elections?.status === 'active' ? 'default' : 'secondary'}
                          className="mt-1"
                        >
                          {vote.elections?.status}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{vote.candidates?.name}</TableCell>
                    <TableCell>{new Date(vote.timestamp_voted).toLocaleString()}</TableCell>
                    <TableCell className="font-mono">{vote.block_index}</TableCell>
                    <TableCell className="font-mono">{formatBlockHash(vote.block_hash)}</TableCell>
                    <TableCell>
                      {vote.is_verified ? (
                        <Badge variant="default" className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge variant="secondary">
                          <Clock className="h-3 w-3 mr-1" />
                          Pending
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/elections/${vote.election_id}`}>
                          <ExternalLink className="h-4 w-4 mr-1" />
                          View
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Vote className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Votes Cast Yet</h3>
              <p className="text-muted-foreground mb-4">
                You haven't participated in any elections yet. When you vote, your voting history will appear here.
              </p>
              <Button asChild>
                <Link to="/elections">
                  View Active Elections
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Blockchain Security Note */}
      <Card className="border-green-200 bg-green-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-green-900 mb-1">Blockchain Security</h4>
              <p className="text-sm text-green-800">
                All your votes are permanently recorded on the blockchain with cryptographic security. 
                Each vote is verified and cannot be altered, ensuring complete transparency and trust in the electoral process.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}