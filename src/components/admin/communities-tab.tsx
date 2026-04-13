'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, doc, query, where, writeBatch } from 'firebase/firestore';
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
import { Loader2, Search, Trash2, RefreshCw, Users, Building2, TrendingUp, ArrowRightLeft } from 'lucide-react';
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

interface UserRecord {
  id: string;
  email: string;
  displayName?: string;
}

interface TransferDialog {
  community: Community;
  targetUserId: string;
}

export function CommunitiesTab() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const [transferDialog, setTransferDialog] = useState<TransferDialog | null>(null);
  const [transferSearch, setTransferSearch] = useState('');
  const [transferring, setTransferring] = useState(false);
  const { toast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [commSnap, usersSnap] = await Promise.all([
        getDocs(collection(db, 'communities')),
        getDocs(collection(db, 'users')),
      ]);
      setCommunities(commSnap.docs.map(d => ({ id: d.id, ...d.data() })) as Community[]);
      setUsers(usersSnap.docs.map(d => ({ id: d.id, ...d.data() })) as UserRecord[]);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({ title: 'Error', description: 'Failed to fetch communities', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const getUser = (uid: string) => users.find(u => u.id === uid);

  const handleDeleteCommunity = async (communityId: string) => {
    setDeleting(communityId);
    try {
      const batch = writeBatch(db);

      batch.delete(doc(db, 'communities', communityId));

      const membersSnapshot = await getDocs(query(collection(db, 'communityMembers'), where('communityId', '==', communityId)));
      membersSnapshot.docs.forEach(d => batch.delete(d.ref));

      const postsSnapshot = await getDocs(query(collection(db, 'posts'), where('communityId', '==', communityId)));
      postsSnapshot.docs.forEach(d => batch.delete(d.ref));

      const blogsSnapshot = await getDocs(query(collection(db, 'blogs'), where('communityId', '==', communityId)));
      blogsSnapshot.docs.forEach(d => batch.delete(d.ref));

      const templatesSnapshot = await getDocs(query(collection(db, 'broadcastTemplates'), where('communityId', '==', communityId)));
      templatesSnapshot.docs.forEach(d => batch.delete(d.ref));

      await batch.commit();

      setCommunities(prev => prev.filter(c => c.id !== communityId));
      toast({ title: 'Success', description: 'Community and all related data deleted' });
    } catch (error) {
      console.error('Error deleting community:', error);
      toast({ title: 'Error', description: 'Failed to delete community', variant: 'destructive' });
    } finally {
      setDeleting(null);
    }
  };

  const handleTransfer = async () => {
    if (!transferDialog?.targetUserId) return;
    setTransferring(true);
    try {
      const { community, targetUserId } = transferDialog;
      const batch = writeBatch(db);

      batch.update(doc(db, 'communities', community.id), { ownerId: targetUserId });

      const oldOwnerSnap = await getDocs(query(collection(db, 'communityMembers'), where('communityId', '==', community.id), where('userId', '==', community.ownerId)));
      oldOwnerSnap.docs.forEach(d => batch.update(d.ref, { role: 'member' }));

      const newOwnerSnap = await getDocs(query(collection(db, 'communityMembers'), where('communityId', '==', community.id), where('userId', '==', targetUserId)));
      if (!newOwnerSnap.empty) {
        newOwnerSnap.docs.forEach(d => batch.update(d.ref, { role: 'owner' }));
      } else {
        batch.set(doc(collection(db, 'communityMembers')), { userId: targetUserId, communityId: community.id, role: 'owner', status: 'active', joinedAt: new Date(), userDetails: {} });
      }

      await batch.commit();

      setCommunities(prev => prev.map(c => c.id === community.id ? { ...c, ownerId: targetUserId } : c));
      toast({ title: 'Success', description: `Community transferred to ${getUser(targetUserId)?.displayName || getUser(targetUserId)?.email || targetUserId}` });
      setTransferDialog(null);
      setTransferSearch('');
    } catch (error) {
      console.error('Transfer error:', error);
      toast({ title: 'Error', description: 'Failed to transfer community', variant: 'destructive' });
    } finally {
      setTransferring(false);
    }
  };

  const filteredCommunities = communities.filter(community =>
    community.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    community.handle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTransferUsers = users.filter(u =>
    u.id !== transferDialog?.community.ownerId &&
    (!transferSearch ||
      u.email?.toLowerCase().includes(transferSearch.toLowerCase()) ||
      u.displayName?.toLowerCase().includes(transferSearch.toLowerCase()))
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
            <p className="text-sm text-muted-foreground">Transfer ownership or delete communities</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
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
          <div className="text-center py-8 text-muted-foreground">No communities found</div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {filteredCommunities.map((community) => {
              const owner = getUser(community.ownerId);
              return (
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
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground hidden sm:block">
                          {owner?.displayName || owner?.email || community.ownerId.slice(0, 8) + '…'}
                        </span>
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{community.memberCount || 0}</span>
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="pl-14 pr-4 pb-2 space-y-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Handle:</span>
                          <span className="ml-2 font-medium">@{community.handle}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Members:</span>
                          <span className="ml-2 font-medium">{community.memberCount || 0}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Created:</span>
                          <span className="ml-2 font-medium">{community.createdAt?.toDate?.()?.toLocaleString() || 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Community ID:</span>
                          <span className="ml-2 font-mono text-xs">{community.id}</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-muted-foreground">Owner:</span>
                          <span className="ml-2 font-medium">{owner?.displayName || owner?.email || 'Unknown'}</span>
                          <span className="ml-2 font-mono text-xs text-muted-foreground">{community.ownerId}</span>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => { setTransferDialog({ community, targetUserId: '' }); setTransferSearch(''); }}
                        >
                          <ArrowRightLeft className="h-4 w-4 mr-2" />
                          Transfer Ownership
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="destructive">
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
                                {deleting === community.id ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete Community'}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}

        <div className="mt-4 text-sm text-muted-foreground">
          Total: {filteredCommunities.length} communities
        </div>
      </div>

      {/* Transfer Ownership Dialog */}
      {transferDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md shadow-2xl">
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold">Transfer Ownership</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Move <strong>{transferDialog.community.name}</strong> to a new owner
              </p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium mb-1">Current Owner</p>
                <div className="px-3 py-2 rounded-md bg-muted text-sm">
                  {getUser(transferDialog.community.ownerId)?.displayName || getUser(transferDialog.community.ownerId)?.email || transferDialog.community.ownerId}
                </div>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Transfer To</p>
                <Input
                  placeholder="Search by name or email..."
                  value={transferSearch}
                  onChange={(e) => setTransferSearch(e.target.value)}
                  className="mb-2"
                />
                <select
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                  size={6}
                  value={transferDialog.targetUserId}
                  onChange={(e) => setTransferDialog(prev => prev ? { ...prev, targetUserId: e.target.value } : null)}
                >
                  <option value="">Select a user…</option>
                  {filteredTransferUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.displayName ? `${u.displayName} — ` : ''}{u.email}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-6 pb-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => { setTransferDialog(null); setTransferSearch(''); }} disabled={transferring}>
                Cancel
              </Button>
              <Button onClick={handleTransfer} disabled={transferring || !transferDialog.targetUserId}>
                {transferring ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ArrowRightLeft className="h-4 w-4 mr-2" />}
                Confirm Transfer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
