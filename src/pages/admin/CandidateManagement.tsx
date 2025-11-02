import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Candidate {
  id: string;
  name: string;
  description: string;
  election_id: string;
  election?: {
    id: string;
    title: string;
    status: string;
  };
}

interface Election {
  id: string;
  title: string;
  status: string;
}

export default function CandidateManagement() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    election_id: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch elections
      const electionsData = await apiClient.getElections();
      setElections(electionsData);
      
      // Fetch candidates
      const candidatesData = await apiClient.getCandidates();
      setCandidates(candidatesData);
      
      console.log('Fetched elections:', electionsData);
      console.log('Fetched candidates:', candidatesData);
    } catch (error: any) {
      console.error('Error fetching data:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.election_id) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingCandidate) {
        // Update existing candidate
        await apiClient.updateCandidate(editingCandidate.id, {
          name: formData.name,
          description: formData.description,
          image_url: undefined, // Add if you have image upload
        });
        toast({ title: "Success", description: "Candidate updated successfully" });
      } else {
        // Create new candidate
        console.log('Creating candidate with data:', formData);
        const newCandidate = await apiClient.createCandidate(formData.election_id, {
          name: formData.name,
          description: formData.description,
        });
        console.log('Candidate created:', newCandidate);
        toast({ title: "Success", description: "Candidate created successfully" });
      }

      setFormData({ name: '', description: '', election_id: '' });
      setEditingCandidate(null);
      setShowForm(false);
      fetchData();
    } catch (error: any) {
      console.error('Error saving candidate:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save candidate",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (candidate: Candidate) => {
    setEditingCandidate(candidate);
    setFormData({
      name: candidate.name,
      description: candidate.description || '',
      election_id: candidate.election_id,
    });
    setShowForm(true);
  };

  const handleDelete = async (candidateId: string) => {
    if (!confirm('Are you sure you want to delete this candidate?')) return;

    try {
      await apiClient.deleteCandidate(candidateId);
      toast({ title: "Success", description: "Candidate deleted successfully" });
      fetchData();
    } catch (error: any) {
      console.error('Error deleting candidate:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete candidate",
        variant: "destructive",
      });
    }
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
          <h1 className="text-3xl font-bold">Manage Candidates</h1>
          <p className="text-muted-foreground">Create and manage election candidates</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Candidate
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingCandidate ? 'Edit Candidate' : 'Add New Candidate'}</CardTitle>
            <CardDescription>
              {editingCandidate ? 'Update candidate information' : 'Create a new candidate for an election'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Name *</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter candidate name"
                  required
                />
              </div>
              <div>
                <label className="text-sm font-medium">Election *</label>
                <Select value={formData.election_id} onValueChange={(value) => setFormData({ ...formData, election_id: value })}>
                  <SelectTrigger>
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
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter candidate description"
                  rows={3}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit">
                  {editingCandidate ? 'Update' : 'Create'} Candidate
                </Button>
                <Button type="button" variant="outline" onClick={() => {
                  setShowForm(false);
                  setEditingCandidate(null);
                  setFormData({ name: '', description: '', election_id: '' });
                }}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Candidates</CardTitle>
          <CardDescription>All registered candidates across elections</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Election</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.map((candidate) => (
                <TableRow key={candidate.id}>
                  <TableCell className="font-medium">{candidate.name}</TableCell>
                  <TableCell>{candidate.election?.title || 'N/A'}</TableCell>
                  <TableCell>
                    <Badge variant={candidate.election?.status === 'active' ? 'default' : 'secondary'}>
                      {candidate.election?.status || 'N/A'}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {candidate.description}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(candidate)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(candidate.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {candidates.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No candidates found. Add your first candidate above.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}