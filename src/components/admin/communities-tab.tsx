'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, deleteDoc, doc, query, where, writeBatch, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Loader2, Search, Trash2, RefreshCw, Users, Building2, TrendingUp, Save, X } from 'lucide-react';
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
  const [editingCommunity, setEditingCommunity] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Community>>({});
  const [saving, setSaving] = useState(false);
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

  const handleEditCommunity = (community: Community) => {
    setEditingCommunity(community.id);
    setEditForm({
      name: community.name || '',
      handle: community.handle || '',
      description: community.description || '',
    });
  };

  const handleCancelEdit = () => {
    setEditingCommunity(null);
    setEditForm({});
  };

  const handleSaveCommunity = async (communityId: string) => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'communities', communityId), {
        name: editForm.name,
        handle: editForm.handle,
        description: editForm.description,
      });

      setCommunities(communities.map(c => 
        c.id === communityId 
          ? { ...c, ...editForm }
          : c
      ));

      toast({
        title: 'Success',
        description: 'Community updated successfully',
      });
      setEditingCommunity(null);
      setEditForm({});
    } catch (error) {
      console.error('Error updating community:', error);
      toast({
        title: 'Error',
        description: 'Failed to update community',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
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
      ) : filteredCommunities.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No communities found
        </div>
      ) : (
        <Accordion type="single" collapsible className="w-full">
          {filteredCommunities.map((community) => (
            <AccordionItem key={community.id} value={community.id}>
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center justify-between w-full pr-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                      <Building2 className="h-5 w-5 text-blue-600" />
                    </div>
                    <div className="text-left">
                      <p className="font-medium">{community.name}</p>
                      <p className="text-sm text-muted-foreground">@{community.handle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{community.memberCount || 0}</span>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="pl-14 pr-4 pb-2 space-y-4">
                  {editingCommunity === community.id ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium">Name</label>
                          <Input
                            value={editForm.name || ''}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="mt-1"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium">Handle</label>
                          <Input
                            value={editForm.handle || ''}
                            onChange={(e) => setEditForm({ ...editForm, handle: e.target.value })}
                            className="mt-1"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm font-medium">Description</label>
                          <textarea
                            value={editForm.description || ''}
                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            className="mt-1 w-full px-3 py-2 border rounded-md text-sm min-h-[80px]"
                          />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleSaveCommunity(community.id)}
                          disabled={saving}
                        >
                          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancelEdit}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Name:</span>
                          <span className="ml-2 font-medium">{community.name}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Handle:</span>
                          <span className="ml-2 font-medium">@{community.handle}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-muted-foreground">Description:</span>
                          <p className="mt-1 text-sm">{community.description || 'No description'}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Members:</span>
                          <span className="ml-2 font-medium">{community.memberCount || 0}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Created:</span>
                          <span className="ml-2 font-medium">
                            {community.createdAt?.toDate?.()?.toLocaleString() || 'N/A'}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Community ID:</span>
                          <span className="ml-2 font-mono text-xs">{community.id}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Owner ID:</span>
                          <span className="ml-2 font-mono text-xs">{community.ownerId}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEditCommunity(community)}
                        >
                          Edit
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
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
                      </div>
                    </>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <div className="mt-4 text-sm text-muted-foreground">
        Total: {filteredCommunities.length} communities
      </div>
      </div>
    </div>
  );
}
