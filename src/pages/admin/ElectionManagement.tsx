import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { apiClient } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { 
  Vote, 
  AlertCircle, 
  Search, 
  Plus, 
  MoreHorizontal,
  Edit,
  Trash2,
  Users,
  Calendar,
  Clock
} from 'lucide-react';

interface Election {
  id: string;
  title: string;
  description: string;
  status: 'draft' | 'active' | 'completed';
  start_date: string;
  end_date: string;
  created_at: string;
  candidate_count?: number;
  vote_count?: number;
}

export default function ElectionManagement() {
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    fetchElections();
  }, []);

  const fetchElections = async () => {
    try {
      // Fetch elections using API client
      const electionsData = await apiClient.getElections();

      // Get candidate and vote counts for each election
      const electionsWithCounts = await Promise.all(
        electionsData.map(async (election) => {
          try {
            // Get candidate count
            const candidates = await apiClient.getElectionCandidates(election.id);
            
            return {
              ...election,
              candidate_count: candidates.length,
              vote_count: 0 // Placeholder - would need vote count endpoint
            };
          } catch {
            return {
              ...election,
              candidate_count: 0,
              vote_count: 0
            };
          }
        })
      );

      setElections(electionsWithCounts);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (electionId: string, newStatus: 'draft' | 'active' | 'completed') => {
    try {
      await apiClient.updateElectionStatus(electionId, newStatus);
      
      // Update local state
      setElections(elections.map(election => 
        election.id === electionId 
          ? { ...election, status: newStatus }
          : election
      ));

      toast({
        title: "Status Updated",
        description: `Election status changed to ${newStatus}`,
      });
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.response?.data?.detail || error.message,
        variant: "destructive",
      });
    }
  };

  const handleDeleteElection = async (electionId: string) => {
    if (!confirm('Are you sure you want to delete this election? This action cannot be undone.')) {
      return;
    }

    try {
      await apiClient.deleteElection(electionId);
      setElections(elections.filter(election => election.id !== electionId));

      toast({
        title: "Election Deleted",
        description: "The election has been permanently deleted",
      });
    } catch (error: any) {
      toast({
        title: "Delete Failed",
        description: error.response?.data?.detail || error.message,
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'draft': return 'secondary';
      case 'completed': return 'outline';
      default: return 'secondary';
    }
  };

  const getElectionStatus = (election: Election) => {
    const now = new Date();
    const startDate = new Date(election.start_date);
    const endDate = new Date(election.end_date);

    if (election.status !== 'active') return election.status;
    if (now < startDate) return 'scheduled';
    if (now > endDate) return 'ended';
    return 'active';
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
          <h1 className="text-3xl font-bold">Election Management</h1>
          <p className="text-muted-foreground">
            Create and manage elections
          </p>
        </div>
        <Button asChild>
          <Link to="/admin/elections/new">
            <Plus className="h-4 w-4 mr-2" />
            Create Election
          </Link>
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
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
                {searchTerm ? 'No elections found' : 'No elections created'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm 
                  ? 'Try adjusting your search terms.' 
                  : 'Create your first election to get started.'}
              </p>
              {!searchTerm && (
                <Button asChild>
                  <Link to="/admin/elections/new">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Election
                  </Link>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredElections.map((election) => {
            const status = getElectionStatus(election);
            
            return (
              <Card key={election.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <CardTitle className="text-xl">{election.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={getStatusColor(status)}>
                          {status}
                        </Badge>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Users className="h-4 w-4" />
                            <span>{election.candidate_count} candidates</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Vote className="h-4 w-4" />
                            <span>{election.vote_count} votes</span>
                          </div>
                        </div>
                      </div>
                      <CardDescription className="line-clamp-2">
                        {election.description}
                      </CardDescription>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link to={`/admin/elections/${election.id}/edit`}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link to={`/admin/elections/${election.id}`}>
                            <Vote className="h-4 w-4 mr-2" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleStatusChange(election.id, 'draft')}
                          disabled={election.status === 'draft'}
                        >
                          Set as Draft
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleStatusChange(election.id, 'active')}
                          disabled={election.status === 'active'}
                        >
                          Set as Active
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleStatusChange(election.id, 'completed')}
                          disabled={election.status === 'completed'}
                        >
                          Mark Complete
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDeleteElection(election.id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      <span>Starts: {new Date(election.start_date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span>Ends: {new Date(election.end_date).toLocaleDateString()}</span>
                    </div>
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