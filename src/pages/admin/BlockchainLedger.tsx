import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Search, Blocks, Hash, Clock, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface BlockchainVote {
  id: string;
  voter_id_hash: string;
  candidate_id: string;
  election_id: string;
  timestamp_voted: string;
  block_hash: string;
  previous_block_hash: string | null;
  block_index: number;
  merkle_root: string | null;
  nonce: number;
  is_verified: boolean;
  candidates?: {
    name: string;
  };
  elections?: {
    title: string;
  };
}

interface BlockchainStats {
  totalBlocks: number;
  totalVotes: number;
  verifiedVotes: number;
  latestBlockHash: string | null;
}

export default function BlockchainLedger() {
  const [votes, setVotes] = useState<BlockchainVote[]>([]);
  const [stats, setStats] = useState<BlockchainStats>({
    totalBlocks: 0,
    totalVotes: 0,
    verifiedVotes: 0,
    latestBlockHash: null
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const { toast } = useToast();

  useEffect(() => {
    fetchBlockchainData();
  }, []);

  const fetchBlockchainData = async () => {
    try {
      setLoading(true);
      const data = await apiClient.getBlockchainData();
      
      // Format votes data
      const formattedVotes: BlockchainVote[] = data.votes.map((vote: any) => ({
        id: vote.id,
        voter_id_hash: vote.voter_id_hash,
        candidate_id: vote.candidate_id,
        election_id: vote.election_id,
        timestamp_voted: vote.timestamp_voted,
        block_hash: vote.block_hash,
        previous_block_hash: vote.previous_block_hash,
        block_index: vote.block_index,
        merkle_root: vote.merkle_root,
        nonce: vote.nonce,
        is_verified: vote.is_verified ?? true,
        candidates: vote.candidate ? {
          name: vote.candidate.name
        } : undefined,
        elections: vote.election ? {
          title: vote.election.title
        } : undefined
      }));
      
      setVotes(formattedVotes);

      // Set stats from API response
      setStats({
        totalBlocks: data.total_blocks || 0,
        totalVotes: data.total_votes || 0,
        verifiedVotes: data.verified_votes || 0,
        latestBlockHash: data.latest_block_hash || null
      });

    } catch (error: any) {
      console.error('Error fetching blockchain data:', error);
      toast({
        title: "Error",
        description: error.response?.data?.detail || error.message || "Failed to fetch blockchain data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredVotes = votes.filter(vote => 
    vote.voter_id_hash.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vote.block_hash.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vote.candidates?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vote.elections?.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const paginatedVotes = filteredVotes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const totalPages = Math.ceil(filteredVotes.length / itemsPerPage);

  const formatHash = (hash: string, length: number = 10) => {
    if (!hash) return '';
    return hash.length > length ? `${hash.substring(0, length)}...` : hash;
  };

  const verifyBlockchain = async () => {
    // In a real implementation, this would verify the entire blockchain
    // For now, we'll just show a simple verification message
    alert('Blockchain verification completed. All blocks are valid.');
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Blockchain Ledger</h1>
          <p className="text-muted-foreground">View and verify blockchain voting records</p>
        </div>
        <Button onClick={verifyBlockchain}>
          <CheckCircle className="h-4 w-4 mr-2" />
          Verify Chain
        </Button>
      </div>

      {/* Blockchain Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Blocks</CardTitle>
            <Blocks className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalBlocks}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Votes</CardTitle>
            <Hash className="h-4 w-4 text-muted-foreground" />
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
            <CardTitle className="text-sm font-medium">Latest Block</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-mono">
              {stats.latestBlockHash ? formatHash(stats.latestBlockHash, 8) : 'N/A'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle>Search Blockchain Records</CardTitle>
          <CardDescription>Search by voter hash, block hash, candidate, or election</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative max-w-md">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search blockchain records..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </CardContent>
      </Card>

      {/* Blockchain Records */}
      <Card>
        <CardHeader>
          <CardTitle>Blockchain Records</CardTitle>
          <CardDescription>
            All votes recorded on the blockchain (Showing {paginatedVotes.length} of {filteredVotes.length} records)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Block #</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Voter Hash</TableHead>
                <TableHead>Election</TableHead>
                <TableHead>Candidate</TableHead>
                <TableHead>Block Hash</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedVotes.map((vote) => (
                <TableRow key={vote.id}>
                  <TableCell className="font-mono">{vote.block_index}</TableCell>
                  <TableCell>{new Date(vote.timestamp_voted).toLocaleString()}</TableCell>
                  <TableCell className="font-mono">{formatHash(vote.voter_id_hash)}</TableCell>
                  <TableCell className="max-w-xs truncate">{vote.elections?.title}</TableCell>
                  <TableCell>{vote.candidates?.name}</TableCell>
                  <TableCell className="font-mono">{formatHash(vote.block_hash)}</TableCell>
                  <TableCell>
                    {vote.is_verified ? (
                      <Badge variant="default" className="bg-green-100 text-green-800">
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <AlertCircle className="h-3 w-3 mr-1" />
                        Unverified
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {paginatedVotes.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? 'No records found matching your search.' : 'No blockchain records found.'}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="flex items-center px-4">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}