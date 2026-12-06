import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyLocalToken } from '../lib/security.ts';
import { db } from '../db/index.ts';
import { roles, users } from '../db/schema.ts';

export type RoleCode = 'super_admin' | 'admin_website' | 'editor_konten' | 'kontributor';

export interface AuthenticatedUser {
  id: number;
  uid: string | null;
  email: string;
  displayName: string;
  photoUrl: string;
  roleCode: RoleCode;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  adminUser?: AuthenticatedUser;
}

const DEFAULT_OWNER_EMAIL = 'smpnduadarmaraja@gmail.com';

function getOwnerEmail(): string {
  return (process.env.ADMIN_OWNER_EMAIL?.trim() || DEFAULT_OWNER_EMAIL).toLowerCase();
}

async function resolveOrSyncFirebaseUser(
  uid: string,
  email: string,
  name?: string,
  picture?: string
): Promise<AuthenticatedUser | null> {
  const normalizedEmail = email.toLowerCase().trim();
  const isOwner = normalizedEmail === getOwnerEmail();

  try {
    // Check if an account already exists for this email or uid
    const existingByUid = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    let record = existingByUid[0];

    if (!record) {
      const existingByEmail = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);
      record = existingByEmail[0];
    }

    if (!record && !isOwner) {
      // Do not allow uninvited public Google accounts into the school admin dashboard
      return null;
    }

    if (!record && isOwner) {
      const superRole = await db
        .select()
        .from(roles)
        .where(eq(roles.code, 'super_admin'))
        .limit(1);

      const inserted = await db
        .insert(users)
        .values({
          uid,
          email: normalizedEmail,
          displayName: name || 'Super Admin SMPN 2 Darmaraja',
          photoUrl: picture || '',
          roleId: superRole[0]?.id ?? null,
          roleCode: 'super_admin',
          isActive: true,
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.email,
          set: {
            uid,
            displayName: name || 'Super Admin SMPN 2 Darmaraja',
            photoUrl: picture || '',
            roleCode: 'super_admin',
            isActive: true,
            lastLoginAt: new Date(),
            updatedAt: new Date(),
          },
        })
        .returning();
      record = inserted[0];
    } else if (record) {
      const updated = await db
        .update(users)
        .set({
          uid: record.uid || uid,
          displayName: record.displayName || name || normalizedEmail,
          photoUrl: picture || record.photoUrl || '',
          roleCode: isOwner ? 'super_admin' : record.roleCode,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, record.id))
        .returning();
      record = updated[0];
    }

    if (!record || !record.isActive) return null;

    return {
      id: record.id,
      uid: record.uid,
      email: record.email,
      displayName: record.displayName || record.email,
      photoUrl: record.photoUrl || '',
      roleCode: (record.roleCode as RoleCode) || 'kontributor',
      isActive: record.isActive,
    };
  } catch (error) {
    console.error('Failed to sync authenticated user:', error);
    throw new Error('Gagal memverifikasi akun administrator.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Akses ditolak. Silakan login terlebih dahulu.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token autentikasi tidak valid.' });
    return;
  }

  try {
    // Support local operator token (for standalone accounts created by Super Admin)
    if (token.startsWith('local.')) {
      const payload = verifyLocalToken(token);
      if (!payload) {
        res.status(401).json({ error: 'Sesi login telah berakhir. Silakan login ulang.' });
        return;
      }
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, payload.userId))
        .limit(1);
      const record = rows[0];
      if (!record || !record.isActive) {
        res.status(403).json({ error: 'Akun tidak aktif atau tidak memiliki izin akses.' });
        return;
      }
      req.adminUser = {
        id: record.id,
        uid: record.uid,
        email: record.email,
        displayName: record.displayName || record.email,
        photoUrl: record.photoUrl || '',
        roleCode: (record.roleCode as RoleCode) || 'kontributor',
        isActive: record.isActive,
      };
      next();
      return;
    }

    // Standard Firebase Auth Google ID token verification
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) {
      res.status(401).json({ error: 'Akun Google tidak memiliki alamat email terverifikasi.' });
      return;
    }

    const adminUser = await resolveOrSyncFirebaseUser(
      decoded.uid,
      decoded.email,
      decoded.name,
      decoded.picture
    );

    if (!adminUser) {
      res.status(403).json({
        error:
          'Akun ini belum terdaftar sebagai administrator SMP Negeri 2 Darmaraja. Hubungi Super Admin sekolah untuk mendapatkan hak akses.',
      });
      return;
    }

    req.adminUser = adminUser;
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Autentikasi gagal atau token sudah kedaluwarsa.' });
  }
};

export const requireRole = (allowed: RoleCode[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const role = req.adminUser?.roleCode;
    if (!role || !allowed.includes(role)) {
      res.status(403).json({
        error: 'Anda tidak memiliki hak akses untuk melakukan tindakan ini.',
      });
      return;
    }
    next();
  };
};
