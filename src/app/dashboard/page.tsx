'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { isAllowedAdmin } from '@/lib/auth-config';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { UsersTab } from '@/components/admin/users-tab';
import { MembersTab } from '@/components/admin/members-tab';
import { CommunitiesTab } from '@/components/admin/communities-tab';
import { TemplatesTab } from '@/components/admin/templates-tab';
import { AssetsTab } from '@/components/admin/assets-tab';
import { WaitlistTab } from '@/components/admin/waitlist-tab';
import { 
  Users, 
  UserCheck, 
  Building2, 
  FileText, 
  Image, 
  LogOut,
  Loader2,
  ClipboardList
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || !isAllowedAdmin(user.email)) {
        router.push('/');
      } else {
        setUserEmail(user.email);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const handleSignOut = async () => {
    await auth.signOut();
    router.push('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-kyozo-background">
        <Loader2 className="h-8 w-8 animate-spin text-kyozo-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-kyozo-background">
      {/* Header */}
      <header className="bg-white border-b border-border sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <img src="/logo.svg" alt="Kyozo" className="h-8" />
              <span className="text-lg font-semibold text-kyozo-primary">Admin Portal</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">{userEmail}</span>
              <Button variant="ghost" size="sm" onClick={handleSignOut}>
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-kyozo-primary">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Manage users, communities, and platform content
          </p>
        </div>

        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="bg-white border">
            <TabsTrigger value="users" className="gap-2">
              <Users className="h-4 w-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="members" className="gap-2">
              <UserCheck className="h-4 w-4" />
              Members
            </TabsTrigger>
            <TabsTrigger value="communities" className="gap-2">
              <Building2 className="h-4 w-4" />
              Communities
            </TabsTrigger>
            <TabsTrigger value="templates" className="gap-2">
              <FileText className="h-4 w-4" />
              Templates
            </TabsTrigger>
            <TabsTrigger value="assets" className="gap-2">
              <Image className="h-4 w-4" />
              Assets
            </TabsTrigger>
            <TabsTrigger value="waitlist" className="gap-2">
              <ClipboardList className="h-4 w-4" />
              Waitlist
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <UsersTab />
          </TabsContent>

          <TabsContent value="members">
            <MembersTab />
          </TabsContent>

          <TabsContent value="communities">
            <CommunitiesTab />
          </TabsContent>

          <TabsContent value="templates">
            <TemplatesTab />
          </TabsContent>

          <TabsContent value="assets">
            <AssetsTab />
          </TabsContent>

          <TabsContent value="waitlist">
            <WaitlistTab />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
