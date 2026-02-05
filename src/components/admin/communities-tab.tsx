'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, deleteDoc, doc, query, where, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Loader2, Search, Trash2, RefreshCw, Users, Building2, TrendingUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';

interface Community {
  id: string;
  name: string;
  handle: string;
  description?: string;
  ownerId: string;
  memberCount?: number;
  createdAt?: any;
}

export function CommunitiesTab() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchCommunities = async () => {
    setLoading(true);
    try {
      const communitiesSnapshot = await getDocs(collection(db, 'communities'));
      const communitiesData = communitiesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as Community[];
      setCommunities(communitiesData);
    } catch (error) {
      console.error('Error fetching communities:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch communities',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, []);

  const handleDeleteCommunity = async (communityId: string) => {
    setDeleting(communityId);
    try {
      const batch = writeBatch(db);

      // Delete community document
      batch.delete(doc(db, 'communities', communityId));

      // Delete all members of this community
      const membersQuery = query(
        collection(db, 'communityMembers'),
        where('communityId', '==', communityId)
      );
      const membersSnapshot = await getDocs(membersQuery);
      membersSnapshot.docs.forEach(memberDoc => {
        batch.delete(memberDoc.ref);
      });

      // Delete all posts in this community
      const postsQuery = query(
        collection(db, 'posts'),
        where('communityId', '==', communityId)
      );
      const postsSnapshot = await getDocs(postsQuery);
      postsSnapshot.docs.forEach(postDoc => {
        batch.delete(postDoc.ref);
      });

      // Delete all broadcast templates for this community
      const templatesQuery = query(
        collection(db, 'broadcastTemplates'),
        where('communityId', '==', communityId)
      );
      const templatesSnapshot = await getDocs(templatesQuery);
      templatesSnapshot.docs.forEach(templateDoc => {
        batch.delete(templateDoc.ref);
      });

      await batch.commit();

      setCommunities(communities.filter(c => c.id !== communityId));
      toast({
        title: 'Success',
        description: 'Community and all related data deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting community:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete community',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  const filteredCommunities = communities.filter(community =>
    community.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    community.handle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalMembers = communities.reduce((sum, c) => sum + (c.memberCount || 0), 0);
  const avgMembersPerCommunity = communities.length > 0 
    ? Math.round(totalMembers / communities.length) 
    : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Communities</p>
                <p className="text-3xl font-bold text-kyozo-primary">{communities.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <Building2 className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Members</p>
                <p className="text-3xl font-bold text-green-600">{totalMembers}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Members/Community</p>
                <p className="text-3xl font-bold text-purple-600">{avgMembersPerCommunity}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white rounded-lg border p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold">Communities</h2>
          <p className="text-sm text-muted-foreground">
            Manage all communities on the platform
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchCommunities} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search communities by name or handle..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Handle</TableHead>
              <TableHead>Members</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCommunities.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No communities found
                </TableCell>
              </TableRow>
            ) : (
              filteredCommunities.map((community) => (
                <TableRow key={community.id}>
                  <TableCell className="font-medium">{community.name}</TableCell>
                  <TableCell>
                    <span className="text-muted-foreground">@</span>{community.handle}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      {community.memberCount || 0}
                    </div>
                  </TableCell>
                  <TableCell>
                    {community.createdAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Community</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete <strong>{community.name}</strong>? This will permanently delete:
                            <ul className="list-disc list-inside mt-2 space-y-1">
                              <li>All community members</li>
                              <li>All posts and content</li>
                              <li>All broadcast templates</li>
                            </ul>
                            <p className="mt-2 font-medium">This action cannot be undone.</p>
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteCommunity(community.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {deleting === community.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              'Delete Community'
                            )}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      <div className="mt-4 text-sm text-muted-foreground">
        Total: {filteredCommunities.length} communities
      </div>
      </div>
    </div>
  );
}
