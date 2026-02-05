'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, deleteDoc, doc, query, where, getDoc, updateDoc, increment } from 'firebase/firestore';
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
import { Loader2, Search, Trash2, RefreshCw, UserCheck, Shield, Crown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';

interface Member {
  id: string;
  userId: string;
  communityId: string;
  role: string;
  status: string;
  joinedAt?: any;
  userDetails?: {
    displayName?: string;
    email?: string;
  };
  communityName?: string;
}

export function MembersTab() {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const membersSnapshot = await getDocs(collection(db, 'communityMembers'));
      const membersData: Member[] = [];

      for (const memberDoc of membersSnapshot.docs) {
        const data = memberDoc.data();
        let communityName = 'Unknown';
        
        try {
          const communityDoc = await getDoc(doc(db, 'communities', data.communityId));
          if (communityDoc.exists()) {
            communityName = communityDoc.data().name || 'Unknown';
          }
        } catch (e) {
          // Community might not exist
        }

        membersData.push({
          id: memberDoc.id,
          ...data,
          communityName,
        } as Member);
      }

      setMembers(membersData);
    } catch (error) {
      console.error('Error fetching members:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch members',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, []);

  const handleDeleteMember = async (member: Member) => {
    setDeleting(member.id);
    try {
      // Delete member document
      await deleteDoc(doc(db, 'communityMembers', member.id));

      // Decrement community member count
      try {
        await updateDoc(doc(db, 'communities', member.communityId), {
          memberCount: increment(-1),
        });
      } catch (e) {
        // Community might not exist
      }

      setMembers(members.filter(m => m.id !== member.id));
      toast({
        title: 'Success',
        description: 'Member removed from community successfully',
      });
    } catch (error) {
      console.error('Error deleting member:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove member',
        variant: 'destructive',
      });
    } finally {
      setDeleting(null);
    }
  };

  const filteredMembers = members.filter(member =>
    member.userDetails?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.userDetails?.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    member.communityName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeMembers = members.filter(m => m.status === 'active').length;
  const adminCount = members.filter(m => m.role === 'admin').length;
  const ownerCount = members.filter(m => m.role === 'owner').length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Memberships</p>
                <p className="text-3xl font-bold text-kyozo-primary">{members.length}</p>
                <p className="text-xs text-muted-foreground mt-1">{activeMembers} active</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                <UserCheck className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Admins</p>
                <p className="text-3xl font-bold text-purple-600">{adminCount}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Shield className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Owners</p>
                <p className="text-3xl font-bold text-amber-600">{ownerCount}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                <Crown className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white rounded-lg border p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-semibold">Community Members</h2>
          <p className="text-sm text-muted-foreground">
            Manage all community memberships
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchMembers} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by email, name, or community..."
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
              <TableHead>Member</TableHead>
              <TableHead>Community</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMembers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No members found
                </TableCell>
              </TableRow>
            ) : (
              filteredMembers.map((member) => (
                <TableRow key={member.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{member.userDetails?.displayName || 'N/A'}</div>
                      <div className="text-sm text-muted-foreground">{member.userDetails?.email || 'N/A'}</div>
                    </div>
                  </TableCell>
                  <TableCell>{member.communityName}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      member.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                      member.role === 'owner' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {member.role}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      member.status === 'active' ? 'bg-green-100 text-green-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {member.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    {member.joinedAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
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
                          <AlertDialogTitle>Remove Member</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to remove this member from the community? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteMember(member)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {deleting === member.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              'Remove'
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
        Total: {filteredMembers.length} memberships
      </div>
      </div>
    </div>
  );
}
