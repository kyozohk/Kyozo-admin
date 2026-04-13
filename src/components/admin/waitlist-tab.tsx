'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, RefreshCw, Search, UserPlus, Mail, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';

interface AccessRequest {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  message?: string;
  createdAt?: any;
}

interface CreateDialog {
  request: AccessRequest;
  displayName: string;
  password: string;
  role: string;
}

const ROLES = ['admin', 'community_creator', 'read_only'];

export function WaitlistTab() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [createDialog, setCreateDialog] = useState<CreateDialog | null>(null);
  const [creating, setCreating] = useState(false);
  const { toast } = useToast();

  const fetchRequests = async () => {
    setLoading(true);
    try {
      let snap;
      try {
        snap = await getDocs(query(collection(db, 'accessRequests'), orderBy('createdAt', 'desc')));
      } catch {
        snap = await getDocs(collection(db, 'accessRequests'));
      }
      setRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })) as AccessRequest[]);
    } catch (error) {
      console.error('Error fetching access requests:', error);
      toast({ title: 'Error', description: 'Failed to fetch waitlist', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const openCreate = (req: AccessRequest) => {
    const displayName = [req.firstName, req.lastName].filter(Boolean).join(' ') || req.email.split('@')[0];
    setCreateDialog({ request: req, displayName, password: '', role: 'community_creator' });
  };

  const handleCreateAccount = async () => {
    if (!createDialog) return;
    setCreating(true);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Not authenticated');

      const res = await fetch('/api/admin/create-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          email: createDialog.request.email,
          displayName: createDialog.displayName,
          password: createDialog.password,
          role: createDialog.role,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: 'Account Created',
          description: `Account created for ${createDialog.request.email}. Share temp password: "${createDialog.password}"`,
        });
        setCreateDialog(null);
      } else {
        toast({ title: 'Error', description: data.error, variant: 'destructive' });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setCreating(false);
    }
  };

  const filteredRequests = requests.filter(r =>
    !searchQuery ||
    r.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.lastName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (ts: any) => {
    if (!ts) return 'N/A';
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Requests</p>
                <p className="text-3xl font-bold text-kyozo-primary">{requests.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                <Mail className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending Review</p>
                <p className="text-3xl font-bold text-amber-600">{filteredRequests.length}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                <Clock className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white rounded-lg border p-6">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-semibold">Access Requests</h2>
            <p className="text-sm text-muted-foreground">
              People who have applied for platform access. Create an account to approve them.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchRequests} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by email or name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Mail className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No access requests yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRequests.map((req) => {
              const name = [req.firstName, req.lastName].filter(Boolean).join(' ');
              return (
                <div key={req.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-full bg-kyozo-primary/10 flex items-center justify-center font-semibold text-kyozo-primary">
                      {(name || req.email).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      {name && <p className="font-medium">{name}</p>}
                      <p className={name ? 'text-sm text-muted-foreground' : 'font-medium'}>{req.email}</p>
                      {req.message && (
                        <p className="text-xs text-muted-foreground mt-0.5 italic max-w-sm truncate">"{req.message}"</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-muted-foreground hidden md:block">{formatDate(req.createdAt)}</span>
                    <Button size="sm" onClick={() => openCreate(req)}>
                      <UserPlus className="h-4 w-4 mr-2" />
                      Create Account
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Account Dialog */}
      {createDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md shadow-2xl">
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold">Create Account</h2>
              <p className="text-sm text-muted-foreground mt-1 font-mono">{createDialog.request.email}</p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium block mb-1.5">Display Name</label>
                <Input
                  value={createDialog.displayName}
                  onChange={(e) => setCreateDialog(prev => prev ? { ...prev, displayName: e.target.value } : null)}
                />
              </div>
              <div>
                <label className="text-sm font-medium block mb-1.5">Role</label>
                <select
                  value={createDialog.role}
                  onChange={(e) => setCreateDialog(prev => prev ? { ...prev, role: e.target.value } : null)}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                >
                  {ROLES.map(r => <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium block mb-1.5">Temporary Password</label>
                <Input
                  type="text"
                  value={createDialog.password}
                  onChange={(e) => setCreateDialog(prev => prev ? { ...prev, password: e.target.value } : null)}
                  placeholder="Min. 6 characters"
                  className="font-mono"
                />
                <p className="text-xs text-muted-foreground mt-1">Share this with the user — they can change it after signing in.</p>
              </div>
            </div>
            <div className="px-6 pb-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setCreateDialog(null)} disabled={creating}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateAccount}
                disabled={creating || !createDialog.displayName || createDialog.password.length < 6}
              >
                {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <UserPlus className="h-4 w-4 mr-2" />}
                Create Account
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
