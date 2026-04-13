import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/admin-firebase';
import { isAllowedAdmin } from '@/lib/auth-config';

async function verifyAdmin(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  if (!token) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!isAllowedAdmin(decoded.email)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const caller = await verifyAdmin(request);
  if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { email, displayName, password, role } = await request.json();
  if (!email || !displayName || !password || !role) {
    return NextResponse.json({ error: 'email, displayName, password, and role are required' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
  }

  try {
    const user = await adminAuth.createUser({ email, displayName, password, emailVerified: false });

    const existing = await adminDb.collection('workspaceMembers').where('userId', '==', user.uid).limit(1).get();
    if (!existing.empty) {
      await existing.docs[0].ref.update({ role, status: 'active', updatedAt: new Date() });
    } else {
      await adminDb.collection('workspaceMembers').add({
        userId: user.uid,
        email: email.toLowerCase(),
        displayName,
        role,
        status: 'active',
        invitedBy: caller.email || 'admin-portal',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    return NextResponse.json({ success: true, uid: user.uid, message: `Account created for ${email}` });
  } catch (error: any) {
    if (error.code === 'auth/email-already-exists') {
      return NextResponse.json({ error: 'A Firebase account already exists for this email. Use the Users tab to manage their access instead.' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
