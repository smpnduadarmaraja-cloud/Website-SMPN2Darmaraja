import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  achievements,
  announcements,
  assessments,
  classGroups,
  downloads,
  educationLinks,
  educationStaff,
  extracurricularGallery,
  extracurriculars,
  learningDocuments,
  learningMedia,
  mediaFiles,
  news,
  roles,
  schoolGallery,
  schoolLeadership,
  schoolProfile,
  studentsSummary,
  teachers,
  teachingMaterials,
  users,
  visitorStatistics,
  websiteSettings,
  workPrograms,
} from './src/db/schema.ts';
import {
  getAdminBackupSnapshot,
  getPublicHomeData,
  getPublicStats,
  getSchoolProfile,
  getSettingsMap,
  recordVisit,
  runQuery,
  searchPublicSite,
} from './src/db/repository.ts';
import {
  hashPassword,
  hashVisitorFingerprint,
  sanitizeUrl,
  signLocalToken,
  slugify,
  verifyPassword,
} from './src/lib/security.ts';
import { requireAuth, requireRole, type AuthRequest } from './src/middleware/auth.ts';

const ROOT_DIR = process.cwd();
const UPLOAD_DIR = path.resolve(ROOT_DIR, 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIMES: Record<string, { ext: string; maxBytes: number; kind: string }> = {
  'image/jpeg': { ext: '.jpg', maxBytes: 8 * 1024 * 1024, kind: 'image' },
  'image/png': { ext: '.png', maxBytes: 8 * 1024 * 1024, kind: 'image' },
  'image/webp': { ext: '.webp', maxBytes: 8 * 1024 * 1024, kind: 'image' },
  'image/gif': { ext: '.gif', maxBytes: 5 * 1024 * 1024, kind: 'image' },
  'application/pdf': { ext: '.pdf', maxBytes: 25 * 1024 * 1024, kind: 'document' },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: '.docx',
    maxBytes: 25 * 1024 * 1024,
    kind: 'document',
  },
  'application/msword': { ext: '.doc', maxBytes: 25 * 1024 * 1024, kind: 'document' },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': {
    ext: '.pptx',
    maxBytes: 30 * 1024 * 1024,
    kind: 'document',
  },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    ext: '.xlsx',
    maxBytes: 20 * 1024 * 1024,
    kind: 'document',
  },
  'video/mp4': { ext: '.mp4', maxBytes: 50 * 1024 * 1024, kind: 'video' },
  'video/webm': { ext: '.webm', maxBytes: 50 * 1024 * 1024, kind: 'video' },
  'audio/mpeg': { ext: '.mp3', maxBytes: 20 * 1024 * 1024, kind: 'audio' },
  'audio/mp4': { ext: '.m4a', maxBytes: 20 * 1024 * 1024, kind: 'audio' },
  'audio/wav': { ext: '.wav', maxBytes: 20 * 1024 * 1024, kind: 'audio' },
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const spec = ALLOWED_MIMES[file.mimetype];
    const ext = spec ? spec.ext : '.bin';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES[file.mimetype]) {
      cb(null, true);
    } else {
      cb(
        new Error(
          'Tipe file tidak diizinkan. Format didukung: JPG, PNG, WEBP, PDF, DOCX, PPTX, XLSX, MP4, WEBM, MP3, WAV.'
        )
      );
    }
  },
});

function parseId(raw: string): number | null {
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function enforceContributorStatus(req: AuthRequest, requested?: string): 'published' | 'draft' {
  if (req.adminUser?.roleCode === 'kontributor') return 'draft';
  return requested === 'draft' ? 'draft' : 'published';
}

function safeFilePathInUploads(storedName: string): string | null {
  const cleanName = path.basename(storedName);
  const resolved = path.resolve(UPLOAD_DIR, cleanName);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) return null;
  return resolved;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Basic security headers (iFrame compatible — no X-Frame-Options: DENY)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Serve uploaded assets with safe inline/download defaults
  app.use(
    '/uploads',
    express.static(UPLOAD_DIR, {
      index: false,
      maxAge: '7d',
      setHeaders: (res, filePath) => {
        const ext = path.extname(filePath).toLowerCase();
        if (!['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mp3', '.m4a', '.wav', '.pdf'].includes(ext)) {
          res.setHeader('Content-Disposition', 'attachment');
        }
      },
    })
  );

  // =========================================================================
  // PUBLIC ROUTES (Read-Only, Published Only, PII-Protected)
  // =========================================================================

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'smpn2-darmaraja' });
  });

  app.get('/api/public/home', async (_req, res) => {
    try {
      const data = await getPublicHomeData();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat data beranda.' });
    }
  });

  app.get('/api/public/profile', async (_req, res) => {
    try {
      const [profile, settings, leadershipRows, stats] = await Promise.all([
        getSchoolProfile(),
        getSettingsMap(),
        runQuery('publicLeadership', () =>
          db
            .select()
            .from(schoolLeadership)
            .where(eq(schoolLeadership.status, 'published'))
            .orderBy(desc(schoolLeadership.isCurrent), desc(schoolLeadership.updatedAt))
        ),
        getPublicStats(),
      ]);
      res.json({
        profile,
        settings,
        leadership: leadershipRows.map((l) => ({ ...l, nip: l.showNip ? l.nip : '' })),
        stats,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat profil sekolah.' });
    }
  });

  app.post('/api/public/visit', async (req, res) => {
    try {
      const dateKey = new Date().toISOString().slice(0, 10);
      const ip = (req.ip || req.socket.remoteAddress || 'unknown').toString();
      const ua = (req.headers['user-agent'] || 'unknown').toString().slice(0, 200);
      const hash = hashVisitorFingerprint(ip, ua, dateKey);
      const result = await recordVisit(dateKey, hash);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: 'Gagal mencatat statistik kunjungan.' });
    }
  });

  app.get('/api/public/stats', async (_req, res) => {
    try {
      const stats = await getPublicStats();
      res.json(stats);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat statistik.' });
    }
  });

  app.get('/api/public/work-programs/:department', async (req, res) => {
    try {
      const dept = req.params.department.toLowerCase();
      if (!['kurikulum', 'kesiswaan', 'sarpras', 'humas'].includes(dept)) {
        res.status(400).json({ error: 'Bidang program kerja tidak valid.' });
        return;
      }
      const rows = await runQuery('publicWorkPrograms', () =>
        db
          .select()
          .from(workPrograms)
          .where(and(eq(workPrograms.department, dept), eq(workPrograms.status, 'published')))
          .orderBy(asc(workPrograms.sortOrder), desc(workPrograms.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat program kerja.' });
    }
  });

  app.get('/api/public/teachers', async (_req, res) => {
    try {
      const rows = await runQuery('publicTeachers', () =>
        db
          .select()
          .from(teachers)
          .where(eq(teachers.status, 'published'))
          .orderBy(asc(teachers.sortOrder), asc(teachers.fullName))
      );
      // Strip NIP if showNip is false (privacy protection)
      res.json(rows.map((t) => ({ ...t, nip: t.showNip ? t.nip : '' })));
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat data pendidik.' });
    }
  });

  app.get('/api/public/education-staff', async (_req, res) => {
    try {
      const rows = await runQuery('publicStaff', () =>
        db
          .select()
          .from(educationStaff)
          .where(eq(educationStaff.status, 'published'))
          .orderBy(asc(educationStaff.sortOrder), asc(educationStaff.fullName))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat data tenaga kependidikan.' });
    }
  });

  app.get('/api/public/students', async (_req, res) => {
    try {
      const [summaries, groups] = await Promise.all([
        runQuery('publicStudentsSummary', () =>
          db
            .select()
            .from(studentsSummary)
            .where(eq(studentsSummary.status, 'published'))
            .orderBy(desc(studentsSummary.academicYear), asc(studentsSummary.gradeLevel))
        ),
        runQuery('publicClassGroups', () =>
          db
            .select()
            .from(classGroups)
            .where(eq(classGroups.status, 'published'))
            .orderBy(desc(classGroups.academicYear), asc(classGroups.gradeLevel), asc(classGroups.className))
        ),
      ]);
      res.json({ summaries, classGroups: groups });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat statistik peserta didik.' });
    }
  });

  app.get('/api/public/assessments', async (_req, res) => {
    try {
      const rows = await runQuery('publicAssessments', () =>
        db
          .select()
          .from(assessments)
          .where(eq(assessments.status, 'published'))
          .orderBy(desc(assessments.scheduleDate), desc(assessments.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat data asesmen.' });
    }
  });

  app.get('/api/public/news', async (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const rows = await runQuery('publicNews', () =>
        db
          .select()
          .from(news)
          .where(
            category && category !== 'Semua'
              ? and(eq(news.status, 'published'), eq(news.category, category))
              : eq(news.status, 'published')
          )
          .orderBy(desc(news.isFeatured), desc(news.publishedAt), desc(news.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat berita.' });
    }
  });

  app.get('/api/public/news/:slugOrId', async (req, res) => {
    try {
      const param = req.params.slugOrId;
      const numericId = /^\d+$/.test(param) ? Number.parseInt(param, 10) : null;
      const rows = await runQuery('publicNewsDetail', () =>
        db
          .select()
          .from(news)
          .where(
            and(
              eq(news.status, 'published'),
              numericId ? eq(news.id, numericId) : eq(news.slug, param)
            )
          )
          .limit(1)
      );
      const item = rows[0];
      if (!item) {
        res.status(404).json({ error: 'Berita tidak ditemukan.' });
        return;
      }
      await db
        .update(news)
        .set({ viewsCount: sql`${news.viewsCount} + 1` })
        .where(eq(news.id, item.id));
      res.json({ ...item, viewsCount: item.viewsCount + 1 });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat detail berita.' });
    }
  });

  app.get('/api/public/announcements', async (_req, res) => {
    try {
      const rows = await runQuery('publicAnnouncements', () =>
        db
          .select()
          .from(announcements)
          .where(eq(announcements.status, 'published'))
          .orderBy(desc(announcements.isPinned), desc(announcements.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat pengumuman.' });
    }
  });

  app.get('/api/public/learning-hub', async (_req, res) => {
    try {
      const [docs, materials, media] = await Promise.all([
        runQuery('publicLearningDocs', () =>
          db
            .select()
            .from(learningDocuments)
            .where(eq(learningDocuments.status, 'published'))
            .orderBy(desc(learningDocuments.createdAt))
        ),
        runQuery('publicTeachingMaterials', () =>
          db
            .select()
            .from(teachingMaterials)
            .where(eq(teachingMaterials.status, 'published'))
            .orderBy(desc(teachingMaterials.createdAt))
        ),
        runQuery('publicLearningMedia', () =>
          db
            .select()
            .from(learningMedia)
            .where(eq(learningMedia.status, 'published'))
            .orderBy(desc(learningMedia.createdAt))
        ),
      ]);
      res.json({ documents: docs, materials, media });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat sumber belajar.' });
    }
  });

  app.post('/api/public/track-download/:type/:id', async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) {
        res.status(400).json({ error: 'ID tidak valid.' });
        return;
      }
      const { type } = req.params;
      if (type === 'learning-document') {
        await db
          .update(learningDocuments)
          .set({ downloadCount: sql`${learningDocuments.downloadCount} + 1` })
          .where(eq(learningDocuments.id, id));
      } else if (type === 'teaching-material') {
        await db
          .update(teachingMaterials)
          .set({ downloadCount: sql`${teachingMaterials.downloadCount} + 1` })
          .where(eq(teachingMaterials.id, id));
      } else if (type === 'learning-media') {
        await db
          .update(learningMedia)
          .set({ viewsCount: sql`${learningMedia.viewsCount} + 1` })
          .where(eq(learningMedia.id, id));
      } else if (type === 'download') {
        await db
          .update(downloads)
          .set({ downloadCount: sql`${downloads.downloadCount} + 1` })
          .where(eq(downloads.id, id));
      }
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Gagal mencatat unduhan.' });
    }
  });

  app.get('/api/public/extracurriculars', async (_req, res) => {
    try {
      const rows = await runQuery('publicEkskul', () =>
        db
          .select()
          .from(extracurriculars)
          .where(and(eq(extracurriculars.status, 'published'), eq(extracurriculars.isActive, true)))
          .orderBy(asc(extracurriculars.sortOrder), asc(extracurriculars.id))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat ekstrakurikuler.' });
    }
  });

  app.get('/api/public/extracurriculars/:slugOrId', async (req, res) => {
    try {
      const param = req.params.slugOrId;
      const numericId = /^\d+$/.test(param) ? Number.parseInt(param, 10) : null;
      const rows = await runQuery('publicEkskulDetail', () =>
        db
          .select()
          .from(extracurriculars)
          .where(
            and(
              eq(extracurriculars.status, 'published'),
              numericId ? eq(extracurriculars.id, numericId) : eq(extracurriculars.slug, param)
            )
          )
          .limit(1)
      );
      const item = rows[0];
      if (!item) {
        res.status(404).json({ error: 'Ekstrakurikuler tidak ditemukan.' });
        return;
      }
      const gallery = await runQuery('publicEkskulGallery', () =>
        db
          .select()
          .from(extracurricularGallery)
          .where(eq(extracurricularGallery.extracurricularId, item.id))
          .orderBy(asc(extracurricularGallery.sortOrder), desc(extracurricularGallery.createdAt))
      );
      res.json({ ...item, gallery });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat detail ekstrakurikuler.' });
    }
  });

  app.get('/api/public/gallery', async (_req, res) => {
    try {
      const rows = await runQuery('publicGallery', () =>
        db
          .select()
          .from(schoolGallery)
          .where(eq(schoolGallery.status, 'published'))
          .orderBy(desc(schoolGallery.eventDate), desc(schoolGallery.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat galeri.' });
    }
  });

  app.get('/api/public/achievements', async (_req, res) => {
    try {
      // Strictly verified AND published achievements
      const rows = await runQuery('publicAchievements', () =>
        db
          .select()
          .from(achievements)
          .where(and(eq(achievements.status, 'published'), eq(achievements.isVerified, true)))
          .orderBy(desc(achievements.achievementDate), desc(achievements.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat prestasi.' });
    }
  });

  app.get('/api/public/education-links', async (_req, res) => {
    try {
      const rows = await runQuery('publicLinks', () =>
        db
          .select()
          .from(educationLinks)
          .where(eq(educationLinks.status, 'published'))
          .orderBy(asc(educationLinks.sortOrder), asc(educationLinks.id))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat tautan pendidikan.' });
    }
  });

  app.get('/api/public/downloads', async (_req, res) => {
    try {
      const rows = await runQuery('publicDownloads', () =>
        db
          .select()
          .from(downloads)
          .where(eq(downloads.status, 'published'))
          .orderBy(desc(downloads.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat pusat unduhan.' });
    }
  });

  app.get('/api/public/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : '';
      const result = await searchPublicSite(q);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal melakukan pencarian.' });
    }
  });

  // =========================================================================
  // OPTIONAL LOCAL OPERATOR AUTH (for accounts explicitly assigned password by Super Admin)
  // =========================================================================
  app.post('/api/auth/local-login', async (req, res) => {
    try {
      const schema = z.object({
        email: z.string().email().max(160),
        password: z.string().min(8).max(128),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Format email atau kata sandi tidak valid.' });
        return;
      }
      const email = parsed.data.email.toLowerCase().trim();
      const rows = await runQuery('localLogin', () =>
        db.select().from(users).where(eq(users.email, email)).limit(1)
      );
      const user = rows[0];
      if (!user || !user.isActive || !user.passwordHash) {
        res.status(401).json({ error: 'Email atau kata sandi salah, atau akun belum memiliki kata sandi operator.' });
        return;
      }
      if (!verifyPassword(parsed.data.password, user.passwordHash)) {
        res.status(401).json({ error: 'Email atau kata sandi salah.' });
        return;
      }
      await db
        .update(users)
        .set({ lastLoginAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, user.id));

      const token = signLocalToken({
        userId: user.id,
        email: user.email,
        roleCode: user.roleCode,
      });

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName || user.email,
          photoUrl: user.photoUrl || '',
          roleCode: user.roleCode,
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: 'Gagal memproses login.' });
    }
  });

  // =========================================================================
  // PROTECTED ADMIN ROUTES (/api/admin/*) — Strictly authenticated + RBAC
  // =========================================================================

  app.get('/api/admin/me', requireAuth, async (req: AuthRequest, res) => {
    res.json({ user: req.adminUser });
  });

  app.get('/api/admin/overview', requireAuth, async (_req, res) => {
    try {
      const [stats, recentVisits, draftNews, unverifiedAchievements, recentFiles] =
        await Promise.all([
          getPublicStats(),
          runQuery('adminVisits', () =>
            db
              .select({
                visitDate: visitorStatistics.visitDate,
                pageViews: visitorStatistics.pageViews,
                uniqueVisitors: visitorStatistics.uniqueVisitors,
              })
              .from(visitorStatistics)
              .orderBy(desc(visitorStatistics.visitDate))
              .limit(14)
          ),
          runQuery('draftNews', () =>
            db.select({ count: sql<number>`count(*)::int` }).from(news).where(eq(news.status, 'draft'))
          ),
          runQuery('unverifiedAch', () =>
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(achievements)
              .where(eq(achievements.isVerified, false))
          ),
          runQuery('recentFiles', () =>
            db.select().from(mediaFiles).orderBy(desc(mediaFiles.createdAt)).limit(6)
          ),
        ]);

      res.json({
        stats,
        draftNewsCount: draftNews[0]?.count ?? 0,
        unverifiedAchievementsCount: unverifiedAchievements[0]?.count ?? 0,
        visitorTrend: recentVisits.reverse(),
        recentFiles,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat ringkasan dashboard.' });
    }
  });

  // --- FILE UPLOAD & MANAGEMENT ---
  app.get('/api/admin/files', requireAuth, async (_req, res) => {
    try {
      const rows = await runQuery('listFiles', () =>
        db.select().from(mediaFiles).orderBy(desc(mediaFiles.createdAt))
      );
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal memuat daftar file.' });
    }
  });

  app.post('/api/admin/files/upload', requireAuth, (req: AuthRequest, res) => {
    upload.single('file')(req, res, async (uploadErr: any) => {
      if (uploadErr) {
        res.status(400).json({ error: uploadErr.message || 'Gagal mengunggah file.' });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Tidak ada file yang dikirim.' });
        return;
      }
      const spec = ALLOWED_MIMES[req.file.mimetype];
      if (spec && req.file.size > spec.maxBytes) {
        const target = safeFilePathInUploads(req.file.filename);
        if (target && fs.existsSync(target)) fs.unlinkSync(target);
        res.status(400).json({
          error: `Ukuran file melebihi batas maksimum (${Math.round(spec.maxBytes / 1024 / 1024)} MB).`,
        });
        return;
      }
      try {
        const category = typeof req.body.category === 'string' ? req.body.category.slice(0, 60) : 'umum';
        const altText = typeof req.body.altText === 'string' ? req.body.altText.slice(0, 200) : '';
        const publicUrl = `/uploads/${req.file.filename}`;
        const inserted = await runQuery('insertMediaFile', () =>
          db
            .insert(mediaFiles)
            .values({
              originalName: req.file!.originalname.slice(0, 200),
              storedName: req.file!.filename,
              mimeType: req.file!.mimetype,
              fileExt: (spec?.ext || path.extname(req.file!.filename)).replace('.', '').toUpperCase(),
              sizeBytes: req.file!.size,
              category,
              publicUrl,
              altText,
              uploadedBy: req.adminUser?.id ?? null,
            })
            .returning()
        );
        res.status(201).json(inserted[0]);
      } catch (err: any) {
        res.status(500).json({ error: err.message || 'Gagal menyimpan metadata file.' });
      }
    });
  });

  app.put(
    '/api/admin/files/:id',
    requireAuth,
    requireRole(['super_admin', 'admin_website', 'editor_konten']),
    async (req, res) => {
      try {
        const id = parseId(req.params.id);
        if (!id) {
          res.status(400).json({ error: 'ID file tidak valid.' });
          return;
        }
        const { category, altText } = req.body;
        const updated = await runQuery('updateFile', () =>
          db
            .update(mediaFiles)
            .set({
              category: typeof category === 'string' ? category.slice(0, 60) : undefined,
              altText: typeof altText === 'string' ? altText.slice(0, 200) : undefined,
            })
            .where(eq(mediaFiles.id, id))
            .returning()
        );
        res.json(updated[0] ?? null);
      } catch (err: any) {
        res.status(500).json({ error: err.message });
      }
    }
  );

  app.delete(
    '/api/admin/files/:id',
    requireAuth,
    requireRole(['super_admin', 'admin_website']),
    async (req, res) => {
      try {
        const id = parseId(req.params.id);
        if (!id) {
          res.status(400).json({ error: 'ID file tidak valid.' });
          return;
        }
        const rows = await db.select().from(mediaFiles).where(eq(mediaFiles.id, id)).limit(1);
        const fileRow = rows[0];
        if (!fileRow) {
          res.status(404).json({ error: 'File tidak ditemukan.' });
          return;
        }
        const safePath = safeFilePathInUploads(fileRow.storedName);
        if (safePath && fs.existsSync(safePath)) {
          fs.unlinkSync(safePath);
        }
        await db.delete(mediaFiles).where(eq(mediaFiles.id, id));
        res.json({ ok: true });
      } catch (err: any) {
        res.status(500).json({ error: err.message || 'Gagal menghapus file.' });
      }
    }
  );

  // --- SCHOOL PROFILE ---
  app.get('/api/admin/profile', requireAuth, async (_req, res) => {
    try {
      res.json(await getSchoolProfile());
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put(
    '/api/admin/profile',
    requireAuth,
    requireRole(['super_admin', 'admin_website']),
    async (req, res) => {
      try {
        const b = req.body || {};
        const current = await getSchoolProfile();
        const payload = {
          name: typeof b.name === 'string' && b.name.trim() ? b.name.trim().slice(0, 150) : 'SMP NEGERI 2 DARMARAJA',
          shortDescription: String(b.shortDescription ?? '').slice(0, 600),
          npsn: String(b.npsn ?? '').slice(0, 30),
          accreditation: String(b.accreditation ?? '').slice(0, 50),
          educationLevel: String(b.educationLevel ?? '').slice(0, 80),
          schoolStatus: String(b.schoolStatus ?? '').slice(0, 40),
          address: String(b.address ?? '').slice(0, 400),
          village: String(b.village ?? '').slice(0, 80),
          district: String(b.district ?? '').slice(0, 80),
          regency: String(b.regency ?? '').slice(0, 80),
          province: String(b.province ?? '').slice(0, 80),
          postalCode: String(b.postalCode ?? '').slice(0, 15),
          phone: String(b.phone ?? '').slice(0, 50),
          email: String(b.email ?? '').slice(0, 120),
          websiteUrl: sanitizeUrl(b.websiteUrl),
          operationalHours: String(b.operationalHours ?? '').slice(0, 200),
          logoUrl:
            sanitizeUrl(b.logoUrl) ||
            '/assets/aistudio/duraja-01-removebg-preview_2b169c86.png',
          heroTitle: String(b.heroTitle ?? '').slice(0, 180),
          heroSubtitle: String(b.heroSubtitle ?? '').slice(0, 180),
          heroTagline: String(b.heroTagline ?? '').slice(0, 240),
          heroTaglineConfirmed: Boolean(b.heroTaglineConfirmed),
          history: String(b.history ?? ''),
          vision: String(b.vision ?? ''),
          mission: String(b.mission ?? ''),
          goals: String(b.goals ?? ''),
          orgStructureUrl: sanitizeUrl(b.orgStructureUrl),
          orgStructureNotes: String(b.orgStructureNotes ?? ''),
          facilitiesSummary: String(b.facilitiesSummary ?? ''),
          environmentSummary: String(b.environmentSummary ?? ''),
          mapLatitude:
            b.mapLatitude === '' || b.mapLatitude === null || b.mapLatitude === undefined
              ? null
              : Number(b.mapLatitude),
          mapLongitude:
            b.mapLongitude === '' || b.mapLongitude === null || b.mapLongitude === undefined
              ? null
              : Number(b.mapLongitude),
          mapZoom: Number.isFinite(Number(b.mapZoom)) ? Math.min(20, Math.max(5, Number(b.mapZoom))) : 16,
          mapPlaceId: String(b.mapPlaceId ?? '').slice(0, 200),
          mapQuery: String(b.mapQuery ?? '').slice(0, 300),
          mapDirections: String(b.mapDirections ?? ''),
          socialFacebook: sanitizeUrl(b.socialFacebook),
          socialInstagram: sanitizeUrl(b.socialInstagram),
          socialYoutube: sanitizeUrl(b.socialYoutube),
          socialTiktok: sanitizeUrl(b.socialTiktok),
          updatedAt: new Date(),
        };

        if (payload.mapLatitude !== null && (!Number.isFinite(payload.mapLatitude) || payload.mapLatitude < -90 || payload.mapLatitude > 90)) {
          res.status(400).json({ error: 'Koordinat latitude tidak valid.' });
          return;
        }
        if (payload.mapLongitude !== null && (!Number.isFinite(payload.mapLongitude) || payload.mapLongitude < -180 || payload.mapLongitude > 180)) {
          res.status(400).json({ error: 'Koordinat longitude tidak valid.' });
          return;
        }

        const result = current
          ? await db.update(schoolProfile).set(payload).where(eq(schoolProfile.id, current.id)).returning()
          : await db.insert(schoolProfile).values(payload).returning();

        res.json(result[0]);
      } catch (err: any) {
        res.status(500).json({ error: err.message || 'Gagal memperbarui profil sekolah.' });
      }
    }
  );

  // --- LEADERSHIP ---
  app.get('/api/admin/leadership', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(schoolLeadership).orderBy(desc(schoolLeadership.isCurrent), desc(schoolLeadership.updatedAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/leadership', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.fullName || !String(b.fullName).trim()) {
        res.status(400).json({ error: 'Nama kepala sekolah wajib diisi.' });
        return;
      }
      if (b.isCurrent) {
        await db.update(schoolLeadership).set({ isCurrent: false });
      }
      const inserted = await db
        .insert(schoolLeadership)
        .values({
          fullName: String(b.fullName).trim().slice(0, 150),
          nip: String(b.nip ?? '').slice(0, 40),
          showNip: Boolean(b.showNip),
          position: String(b.position ?? 'Kepala Sekolah').slice(0, 100),
          greetingTitle: String(b.greetingTitle ?? 'Sambutan Kepala Sekolah').slice(0, 180),
          greetingText: String(b.greetingText ?? ''),
          photoUrl: sanitizeUrl(b.photoUrl),
          period: String(b.period ?? '').slice(0, 80),
          education: String(b.education ?? '').slice(0, 120),
          isCurrent: Boolean(b.isCurrent ?? true),
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(inserted[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/leadership/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      if (b.isCurrent) {
        await db.update(schoolLeadership).set({ isCurrent: false });
      }
      const updated = await db
        .update(schoolLeadership)
        .set({
          fullName: String(b.fullName ?? '').trim().slice(0, 150),
          nip: String(b.nip ?? '').slice(0, 40),
          showNip: Boolean(b.showNip),
          position: String(b.position ?? 'Kepala Sekolah').slice(0, 100),
          greetingTitle: String(b.greetingTitle ?? 'Sambutan Kepala Sekolah').slice(0, 180),
          greetingText: String(b.greetingText ?? ''),
          photoUrl: sanitizeUrl(b.photoUrl),
          period: String(b.period ?? '').slice(0, 80),
          education: String(b.education ?? '').slice(0, 120),
          isCurrent: Boolean(b.isCurrent),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(schoolLeadership.id, id))
        .returning();
      res.json(updated[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/leadership/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(schoolLeadership).where(eq(schoolLeadership.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- TEACHERS (Pendidik) ---
  app.get('/api/admin/teachers', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(teachers).orderBy(asc(teachers.sortOrder), asc(teachers.fullName)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/teachers', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.fullName?.trim()) return void res.status(400).json({ error: 'Nama pendidik wajib diisi.' });
      const rows = await db
        .insert(teachers)
        .values({
          fullName: String(b.fullName).trim().slice(0, 150),
          nip: String(b.nip ?? '').slice(0, 40),
          showNip: Boolean(b.showNip),
          position: String(b.position ?? '').slice(0, 120),
          subject: String(b.subject ?? '').slice(0, 120),
          lastEducation: String(b.lastEducation ?? '').slice(0, 120),
          additionalInfo: String(b.additionalInfo ?? '').slice(0, 600),
          photoUrl: sanitizeUrl(b.photoUrl),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/teachers/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(teachers)
        .set({
          fullName: String(b.fullName ?? '').trim().slice(0, 150),
          nip: String(b.nip ?? '').slice(0, 40),
          showNip: Boolean(b.showNip),
          position: String(b.position ?? '').slice(0, 120),
          subject: String(b.subject ?? '').slice(0, 120),
          lastEducation: String(b.lastEducation ?? '').slice(0, 120),
          additionalInfo: String(b.additionalInfo ?? '').slice(0, 600),
          photoUrl: sanitizeUrl(b.photoUrl),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(teachers.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/teachers/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(teachers).where(eq(teachers.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- EDUCATION STAFF (Tenaga Kependidikan) ---
  app.get('/api/admin/education-staff', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(educationStaff).orderBy(asc(educationStaff.sortOrder), asc(educationStaff.fullName)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/education-staff', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.fullName?.trim()) return void res.status(400).json({ error: 'Nama tenaga kependidikan wajib diisi.' });
      const rows = await db
        .insert(educationStaff)
        .values({
          fullName: String(b.fullName).trim().slice(0, 150),
          position: String(b.position ?? '').slice(0, 120),
          responsibilities: String(b.responsibilities ?? '').slice(0, 600),
          photoUrl: sanitizeUrl(b.photoUrl),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/education-staff/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(educationStaff)
        .set({
          fullName: String(b.fullName ?? '').trim().slice(0, 150),
          position: String(b.position ?? '').slice(0, 120),
          responsibilities: String(b.responsibilities ?? '').slice(0, 600),
          photoUrl: sanitizeUrl(b.photoUrl),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(educationStaff.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/education-staff/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(educationStaff).where(eq(educationStaff.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- STUDENTS SUMMARY & CLASS GROUPS (Strictly Aggregate — Zero PII) ---
  app.get('/api/admin/students-summary', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(studentsSummary).orderBy(desc(studentsSummary.academicYear), asc(studentsSummary.gradeLevel)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/students-summary', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const male = Math.max(0, Number(b.maleCount) || 0);
      const female = Math.max(0, Number(b.femaleCount) || 0);
      const total = male + female > 0 ? male + female : Math.max(0, Number(b.totalCount) || 0);
      const rows = await db
        .insert(studentsSummary)
        .values({
          academicYear: String(b.academicYear || '').trim().slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 20),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 15),
          maleCount: male,
          femaleCount: female,
          totalCount: total,
          classCount: Math.max(0, Number(b.classCount) || 0),
          notes: String(b.notes ?? '').slice(0, 400),
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/students-summary/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const male = Math.max(0, Number(b.maleCount) || 0);
      const female = Math.max(0, Number(b.femaleCount) || 0);
      const total = male + female > 0 ? male + female : Math.max(0, Number(b.totalCount) || 0);
      const rows = await db
        .update(studentsSummary)
        .set({
          academicYear: String(b.academicYear || '').trim().slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 20),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 15),
          maleCount: male,
          femaleCount: female,
          totalCount: total,
          classCount: Math.max(0, Number(b.classCount) || 0),
          notes: String(b.notes ?? '').slice(0, 400),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(studentsSummary.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/students-summary/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(studentsSummary).where(eq(studentsSummary.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/admin/class-groups', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(classGroups).orderBy(desc(classGroups.academicYear), asc(classGroups.gradeLevel), asc(classGroups.className)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/class-groups', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      const male = Math.max(0, Number(b.maleCount) || 0);
      const female = Math.max(0, Number(b.femaleCount) || 0);
      const rows = await db
        .insert(classGroups)
        .values({
          academicYear: String(b.academicYear || '').trim().slice(0, 30),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 15),
          className: String(b.className || '').trim().slice(0, 50),
          homeroomTeacherId: b.homeroomTeacherId ? Number(b.homeroomTeacherId) : null,
          homeroomTeacherName: String(b.homeroomTeacherName ?? '').slice(0, 150),
          maleCount: male,
          femaleCount: female,
          totalCount: male + female > 0 ? male + female : Math.max(0, Number(b.totalCount) || 0),
          roomName: String(b.roomName ?? '').slice(0, 60),
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/class-groups/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const male = Math.max(0, Number(b.maleCount) || 0);
      const female = Math.max(0, Number(b.femaleCount) || 0);
      const rows = await db
        .update(classGroups)
        .set({
          academicYear: String(b.academicYear || '').trim().slice(0, 30),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 15),
          className: String(b.className || '').trim().slice(0, 50),
          homeroomTeacherId: b.homeroomTeacherId ? Number(b.homeroomTeacherId) : null,
          homeroomTeacherName: String(b.homeroomTeacherName ?? '').slice(0, 150),
          maleCount: male,
          femaleCount: female,
          totalCount: male + female > 0 ? male + female : Math.max(0, Number(b.totalCount) || 0),
          roomName: String(b.roomName ?? '').slice(0, 60),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(classGroups.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/class-groups/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(classGroups).where(eq(classGroups.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- WORK PROGRAMS ---
  app.get('/api/admin/work-programs', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(workPrograms).orderBy(asc(workPrograms.department), asc(workPrograms.sortOrder), desc(workPrograms.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/work-programs', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Judul program kerja wajib diisi.' });
      const rows = await db
        .insert(workPrograms)
        .values({
          department: ['kurikulum', 'kesiswaan', 'sarpras', 'humas'].includes(b.department)
            ? b.department
            : 'kurikulum',
          title: String(b.title).trim().slice(0, 200),
          academicYear: String(b.academicYear ?? '').slice(0, 30),
          overview: String(b.overview ?? ''),
          objectives: String(b.objectives ?? ''),
          actionPlan: String(b.actionPlan ?? ''),
          documentationUrl: sanitizeUrl(b.documentationUrl),
          documentationCaption: String(b.documentationCaption ?? '').slice(0, 240),
          reportSummary: String(b.reportSummary ?? ''),
          documentUrl: sanitizeUrl(b.documentUrl),
          documentName: String(b.documentName ?? '').slice(0, 200),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
          createdBy: req.adminUser?.id ?? null,
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/work-programs/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(workPrograms)
        .set({
          department: ['kurikulum', 'kesiswaan', 'sarpras', 'humas'].includes(b.department)
            ? b.department
            : 'kurikulum',
          title: String(b.title ?? '').trim().slice(0, 200),
          academicYear: String(b.academicYear ?? '').slice(0, 30),
          overview: String(b.overview ?? ''),
          objectives: String(b.objectives ?? ''),
          actionPlan: String(b.actionPlan ?? ''),
          documentationUrl: sanitizeUrl(b.documentationUrl),
          documentationCaption: String(b.documentationCaption ?? '').slice(0, 240),
          reportSummary: String(b.reportSummary ?? ''),
          documentUrl: sanitizeUrl(b.documentUrl),
          documentName: String(b.documentName ?? '').slice(0, 200),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(workPrograms.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/work-programs/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(workPrograms).where(eq(workPrograms.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- NEWS ---
  app.get('/api/admin/news', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(news).orderBy(desc(news.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/news', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Judul berita wajib diisi.' });
      const baseSlug = slugify(String(b.title));
      const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
      const rows = await db
        .insert(news)
        .values({
          title: String(b.title).trim().slice(0, 220),
          slug,
          category: String(b.category || 'Berita Sekolah').slice(0, 60),
          summary: String(b.summary ?? '').slice(0, 500),
          content: String(b.content ?? ''),
          coverImageUrl: sanitizeUrl(b.coverImageUrl),
          authorName: String(b.authorName || req.adminUser?.displayName || 'Administrator Sekolah').slice(0, 120),
          authorId: req.adminUser?.id ?? null,
          publishedAt: String(b.publishedAt || new Date().toISOString().slice(0, 10)).slice(0, 30),
          isFeatured: Boolean(b.isFeatured),
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/news/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(news)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          category: String(b.category || 'Berita Sekolah').slice(0, 60),
          summary: String(b.summary ?? '').slice(0, 500),
          content: String(b.content ?? ''),
          coverImageUrl: sanitizeUrl(b.coverImageUrl),
          authorName: String(b.authorName ?? '').slice(0, 120),
          publishedAt: String(b.publishedAt ?? '').slice(0, 30),
          isFeatured: Boolean(b.isFeatured),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(news.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/news/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(news).where(eq(news.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- ANNOUNCEMENTS ---
  app.get('/api/admin/announcements', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(announcements).orderBy(desc(announcements.isPinned), desc(announcements.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/announcements', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Judul pengumuman wajib diisi.' });
      const priority = ['umum', 'penting', 'mendesak'].includes(b.priority) ? b.priority : 'umum';
      const rows = await db
        .insert(announcements)
        .values({
          title: String(b.title).trim().slice(0, 220),
          priority,
          content: String(b.content ?? ''),
          attachmentUrl: sanitizeUrl(b.attachmentUrl),
          attachmentName: String(b.attachmentName ?? '').slice(0, 200),
          validFrom: String(b.validFrom ?? '').slice(0, 30),
          validUntil: String(b.validUntil ?? '').slice(0, 30),
          authorName: String(b.authorName || req.adminUser?.displayName || '').slice(0, 120),
          authorId: req.adminUser?.id ?? null,
          isPinned: Boolean(b.isPinned),
          publishedAt: String(b.publishedAt || new Date().toISOString().slice(0, 10)).slice(0, 30),
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/announcements/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const priority = ['umum', 'penting', 'mendesak'].includes(b.priority) ? b.priority : 'umum';
      const rows = await db
        .update(announcements)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          priority,
          content: String(b.content ?? ''),
          attachmentUrl: sanitizeUrl(b.attachmentUrl),
          attachmentName: String(b.attachmentName ?? '').slice(0, 200),
          validFrom: String(b.validFrom ?? '').slice(0, 30),
          validUntil: String(b.validUntil ?? '').slice(0, 30),
          authorName: String(b.authorName ?? '').slice(0, 120),
          isPinned: Boolean(b.isPinned),
          publishedAt: String(b.publishedAt ?? '').slice(0, 30),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(announcements.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/announcements/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(announcements).where(eq(announcements.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- ASSESSMENTS ---
  app.get('/api/admin/assessments', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(assessments).orderBy(desc(assessments.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/assessments', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Judul asesmen wajib diisi.' });
      const rows = await db
        .insert(assessments)
        .values({
          title: String(b.title).trim().slice(0, 220),
          category: String(b.category || 'Asesmen Sumatif').trim().slice(0, 100),
          sectionType: String(b.sectionType || 'informasi').slice(0, 40),
          academicYear: String(b.academicYear ?? '').slice(0, 30),
          semester: String(b.semester ?? '').slice(0, 30),
          description: String(b.description ?? ''),
          scheduleDate: String(b.scheduleDate ?? '').slice(0, 60),
          scheduleTime: String(b.scheduleTime ?? '').slice(0, 60),
          roomInfo: String(b.roomInfo ?? '').slice(0, 160),
          documentUrl: sanitizeUrl(b.documentUrl),
          documentName: String(b.documentName ?? '').slice(0, 200),
          imageUrl: sanitizeUrl(b.imageUrl),
          status: enforceContributorStatus(req, b.status),
          createdBy: req.adminUser?.id ?? null,
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/assessments/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(assessments)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          category: String(b.category || 'Asesmen Sumatif').trim().slice(0, 100),
          sectionType: String(b.sectionType || 'informasi').slice(0, 40),
          academicYear: String(b.academicYear ?? '').slice(0, 30),
          semester: String(b.semester ?? '').slice(0, 30),
          description: String(b.description ?? ''),
          scheduleDate: String(b.scheduleDate ?? '').slice(0, 60),
          scheduleTime: String(b.scheduleTime ?? '').slice(0, 60),
          roomInfo: String(b.roomInfo ?? '').slice(0, 160),
          documentUrl: sanitizeUrl(b.documentUrl),
          documentName: String(b.documentName ?? '').slice(0, 200),
          imageUrl: sanitizeUrl(b.imageUrl),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(assessments.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/assessments/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(assessments).where(eq(assessments.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- LEARNING DOCUMENTS (Perangkat Pembelajaran) ---
  app.get('/api/admin/learning-documents', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(learningDocuments).orderBy(desc(learningDocuments.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/learning-documents', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Nama dokumen wajib diisi.' });
      const rows = await db
        .insert(learningDocuments)
        .values({
          title: String(b.title).trim().slice(0, 220),
          docType: String(b.docType || 'Modul Ajar').slice(0, 60),
          subject: String(b.subject ?? '').slice(0, 100),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 30),
          description: String(b.description ?? '').slice(0, 800),
          fileUrl: sanitizeUrl(b.fileUrl),
          fileName: String(b.fileName ?? '').slice(0, 200),
          fileType: String(b.fileType || 'PDF').slice(0, 20),
          fileSize: Number(b.fileSize) || 0,
          uploaderName: String(b.uploaderName || req.adminUser?.displayName || '').slice(0, 120),
          uploaderId: req.adminUser?.id ?? null,
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/learning-documents/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(learningDocuments)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          docType: String(b.docType || 'Modul Ajar').slice(0, 60),
          subject: String(b.subject ?? '').slice(0, 100),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 30),
          description: String(b.description ?? '').slice(0, 800),
          fileUrl: sanitizeUrl(b.fileUrl),
          fileName: String(b.fileName ?? '').slice(0, 200),
          fileType: String(b.fileType || 'PDF').slice(0, 20),
          fileSize: Number(b.fileSize) || 0,
          uploaderName: String(b.uploaderName ?? '').slice(0, 120),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(learningDocuments.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/learning-documents/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(learningDocuments).where(eq(learningDocuments.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- TEACHING MATERIALS (Bahan Ajar) ---
  app.get('/api/admin/teaching-materials', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(teachingMaterials).orderBy(desc(teachingMaterials.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/teaching-materials', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Nama bahan ajar wajib diisi.' });
      const rows = await db
        .insert(teachingMaterials)
        .values({
          title: String(b.title).trim().slice(0, 220),
          subject: String(b.subject ?? '').slice(0, 100),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 30),
          topic: String(b.topic ?? '').slice(0, 160),
          description: String(b.description ?? '').slice(0, 800),
          fileUrl: sanitizeUrl(b.fileUrl),
          fileName: String(b.fileName ?? '').slice(0, 200),
          fileFormat: String(b.fileFormat || 'PDF').slice(0, 20),
          fileSize: Number(b.fileSize) || 0,
          uploaderName: String(b.uploaderName || req.adminUser?.displayName || '').slice(0, 120),
          uploaderId: req.adminUser?.id ?? null,
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/teaching-materials/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(teachingMaterials)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          subject: String(b.subject ?? '').slice(0, 100),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 30),
          topic: String(b.topic ?? '').slice(0, 160),
          description: String(b.description ?? '').slice(0, 800),
          fileUrl: sanitizeUrl(b.fileUrl),
          fileName: String(b.fileName ?? '').slice(0, 200),
          fileFormat: String(b.fileFormat || 'PDF').slice(0, 20),
          fileSize: Number(b.fileSize) || 0,
          uploaderName: String(b.uploaderName ?? '').slice(0, 120),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(teachingMaterials.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/teaching-materials/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(teachingMaterials).where(eq(teachingMaterials.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- LEARNING MEDIA (Media Pembelajaran) ---
  app.get('/api/admin/learning-media', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(learningMedia).orderBy(desc(learningMedia.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/learning-media', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Nama media pembelajaran wajib diisi.' });
      const rows = await db
        .insert(learningMedia)
        .values({
          title: String(b.title).trim().slice(0, 220),
          mediaType: String(b.mediaType || 'Video Pembelajaran').slice(0, 60),
          subject: String(b.subject ?? '').slice(0, 100),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 30),
          description: String(b.description ?? '').slice(0, 800),
          mediaUrl: sanitizeUrl(b.mediaUrl),
          externalLink: sanitizeUrl(b.externalLink),
          thumbnailUrl: sanitizeUrl(b.thumbnailUrl),
          uploaderName: String(b.uploaderName || req.adminUser?.displayName || '').slice(0, 120),
          uploaderId: req.adminUser?.id ?? null,
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/learning-media/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(learningMedia)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          mediaType: String(b.mediaType || 'Video Pembelajaran').slice(0, 60),
          subject: String(b.subject ?? '').slice(0, 100),
          gradeLevel: String(b.gradeLevel || 'VII').slice(0, 30),
          semester: String(b.semester || 'Ganjil').slice(0, 30),
          description: String(b.description ?? '').slice(0, 800),
          mediaUrl: sanitizeUrl(b.mediaUrl),
          externalLink: sanitizeUrl(b.externalLink),
          thumbnailUrl: sanitizeUrl(b.thumbnailUrl),
          uploaderName: String(b.uploaderName ?? '').slice(0, 120),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(learningMedia.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/learning-media/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(learningMedia).where(eq(learningMedia.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- EXTRACURRICULARS & GALLERY ---
  app.get('/api/admin/extracurriculars', requireAuth, async (_req, res) => {
    try {
      const items = await db.select().from(extracurriculars).orderBy(asc(extracurriculars.sortOrder), asc(extracurriculars.id));
      const galleries = await db.select().from(extracurricularGallery).orderBy(asc(extracurricularGallery.sortOrder));
      res.json(
        items.map((e) => ({
          ...e,
          gallery: galleries.filter((g) => g.extracurricularId === e.id),
        }))
      );
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/extracurriculars', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.name?.trim()) return void res.status(400).json({ error: 'Nama ekstrakurikuler wajib diisi.' });
      const slug = `${slugify(String(b.name))}-${Date.now().toString(36).slice(-3)}`;
      const rows = await db
        .insert(extracurriculars)
        .values({
          slug,
          name: String(b.name).trim().slice(0, 140),
          description: String(b.description ?? ''),
          programsOrTypes: String(b.programsOrTypes ?? ''),
          schedule: String(b.schedule ?? '').slice(0, 180),
          coachName: String(b.coachName ?? '').slice(0, 140),
          location: String(b.location ?? '').slice(0, 140),
          achievementsSummary: String(b.achievementsSummary ?? ''),
          coverImageUrl: sanitizeUrl(b.coverImageUrl),
          isActive: Boolean(b.isActive ?? true),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/extracurriculars/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(extracurriculars)
        .set({
          name: String(b.name ?? '').trim().slice(0, 140),
          description: String(b.description ?? ''),
          programsOrTypes: String(b.programsOrTypes ?? ''),
          schedule: String(b.schedule ?? '').slice(0, 180),
          coachName: String(b.coachName ?? '').slice(0, 140),
          location: String(b.location ?? '').slice(0, 140),
          achievementsSummary: String(b.achievementsSummary ?? ''),
          coverImageUrl: sanitizeUrl(b.coverImageUrl),
          isActive: Boolean(b.isActive ?? true),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(extracurriculars.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/extracurriculars/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(extracurriculars).where(eq(extracurriculars.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/extracurriculars/:id/gallery', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const mediaUrl = sanitizeUrl(b.mediaUrl);
      if (!mediaUrl) return void res.status(400).json({ error: 'URL media wajib diisi dan valid.' });
      const rows = await db
        .insert(extracurricularGallery)
        .values({
          extracurricularId: id,
          title: String(b.title || 'Dokumentasi Kegiatan').slice(0, 180),
          caption: String(b.caption ?? '').slice(0, 400),
          mediaType: b.mediaType === 'video' ? 'video' : 'photo',
          mediaUrl,
          sortOrder: Number(b.sortOrder) || 0,
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/extracurricular-gallery/:itemId', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const itemId = parseId(req.params.itemId);
      if (!itemId) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(extracurricularGallery).where(eq(extracurricularGallery.id, itemId));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- SCHOOL GALLERY (includes Hero Slides) ---
  app.get('/api/admin/gallery', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(schoolGallery).orderBy(desc(schoolGallery.isHeroSlide), asc(schoolGallery.sortOrder), desc(schoolGallery.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/gallery', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Judul galeri wajib diisi.' });
      const rows = await db
        .insert(schoolGallery)
        .values({
          title: String(b.title).trim().slice(0, 200),
          category: String(b.category || 'Kegiatan Sekolah').slice(0, 80),
          mediaType: b.mediaType === 'video' ? 'video' : 'photo',
          mediaUrl: sanitizeUrl(b.mediaUrl),
          videoEmbedUrl: sanitizeUrl(b.videoEmbedUrl),
          caption: String(b.caption ?? '').slice(0, 500),
          eventDate: String(b.eventDate ?? '').slice(0, 30),
          isHeroSlide: Boolean(b.isHeroSlide),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
          uploaderId: req.adminUser?.id ?? null,
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/gallery/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(schoolGallery)
        .set({
          title: String(b.title ?? '').trim().slice(0, 200),
          category: String(b.category || 'Kegiatan Sekolah').slice(0, 80),
          mediaType: b.mediaType === 'video' ? 'video' : 'photo',
          mediaUrl: sanitizeUrl(b.mediaUrl),
          videoEmbedUrl: sanitizeUrl(b.videoEmbedUrl),
          caption: String(b.caption ?? '').slice(0, 500),
          eventDate: String(b.eventDate ?? '').slice(0, 30),
          isHeroSlide: Boolean(b.isHeroSlide),
          sortOrder: Number(b.sortOrder) || 0,
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(schoolGallery.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/gallery/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(schoolGallery).where(eq(schoolGallery.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- ACHIEVEMENTS (Requires isVerified = true by Admin to appear publicly) ---
  app.get('/api/admin/achievements', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(achievements).orderBy(desc(achievements.achievementDate), desc(achievements.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/achievements', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Judul prestasi wajib diisi.' });
      const canVerify = ['super_admin', 'admin_website'].includes(req.adminUser?.roleCode || '');
      const rows = await db
        .insert(achievements)
        .values({
          title: String(b.title).trim().slice(0, 220),
          category: String(b.category || 'Akademik').slice(0, 40),
          level: String(b.level ?? '').slice(0, 60),
          rankOrAward: String(b.rankOrAward ?? '').slice(0, 80),
          recipientName: String(b.recipientName ?? '').slice(0, 180),
          eventName: String(b.eventName ?? '').slice(0, 180),
          organizer: String(b.organizer ?? '').slice(0, 160),
          achievementDate: String(b.achievementDate ?? '').slice(0, 30),
          description: String(b.description ?? ''),
          photoUrl: sanitizeUrl(b.photoUrl),
          certificateUrl: sanitizeUrl(b.certificateUrl),
          isVerified: canVerify ? Boolean(b.isVerified) : false,
          status: enforceContributorStatus(req, b.status),
          createdBy: req.adminUser?.id ?? null,
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/achievements/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const canVerify = ['super_admin', 'admin_website'].includes(req.adminUser?.roleCode || '');
      const rows = await db
        .update(achievements)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          category: String(b.category || 'Akademik').slice(0, 40),
          level: String(b.level ?? '').slice(0, 60),
          rankOrAward: String(b.rankOrAward ?? '').slice(0, 80),
          recipientName: String(b.recipientName ?? '').slice(0, 180),
          eventName: String(b.eventName ?? '').slice(0, 180),
          organizer: String(b.organizer ?? '').slice(0, 160),
          achievementDate: String(b.achievementDate ?? '').slice(0, 30),
          description: String(b.description ?? ''),
          photoUrl: sanitizeUrl(b.photoUrl),
          certificateUrl: sanitizeUrl(b.certificateUrl),
          ...(canVerify ? { isVerified: Boolean(b.isVerified) } : {}),
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(achievements.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/achievements/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(achievements).where(eq(achievements.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- EDUCATION LINKS ---
  app.get('/api/admin/education-links', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(educationLinks).orderBy(asc(educationLinks.sortOrder), asc(educationLinks.id)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/education-links', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const b = req.body || {};
      if (!b.name?.trim()) return void res.status(400).json({ error: 'Nama lembaga/tautan wajib diisi.' });
      const cleanUrl = sanitizeUrl(b.url);
      const rows = await db
        .insert(educationLinks)
        .values({
          name: String(b.name).trim().slice(0, 180),
          shortLabel: String(b.shortLabel ?? '').slice(0, 60),
          description: String(b.description ?? '').slice(0, 350),
          url: cleanUrl,
          category: String(b.category || 'Lembaga Pendidikan').slice(0, 60),
          iconName: String(b.iconName || 'globe').slice(0, 30),
          isVerified: Boolean(b.isVerified && cleanUrl),
          sortOrder: Number(b.sortOrder) || 0,
          status: b.status === 'draft' ? 'draft' : 'published',
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/education-links/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const cleanUrl = sanitizeUrl(b.url);
      const rows = await db
        .update(educationLinks)
        .set({
          name: String(b.name ?? '').trim().slice(0, 180),
          shortLabel: String(b.shortLabel ?? '').slice(0, 60),
          description: String(b.description ?? '').slice(0, 350),
          url: cleanUrl,
          category: String(b.category || 'Lembaga Pendidikan').slice(0, 60),
          iconName: String(b.iconName || 'globe').slice(0, 30),
          isVerified: Boolean(b.isVerified && cleanUrl),
          sortOrder: Number(b.sortOrder) || 0,
          status: b.status === 'draft' ? 'draft' : 'published',
          updatedAt: new Date(),
        })
        .where(eq(educationLinks.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/education-links/:id', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(educationLinks).where(eq(educationLinks.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- DOWNLOAD CENTER ---
  app.get('/api/admin/downloads', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(downloads).orderBy(desc(downloads.createdAt)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/downloads', requireAuth, async (req: AuthRequest, res) => {
    try {
      const b = req.body || {};
      if (!b.title?.trim()) return void res.status(400).json({ error: 'Judul dokumen wajib diisi.' });
      const rows = await db
        .insert(downloads)
        .values({
          title: String(b.title).trim().slice(0, 220),
          category: String(b.category || 'Dokumen Sekolah').slice(0, 80),
          description: String(b.description ?? '').slice(0, 600),
          fileUrl: sanitizeUrl(b.fileUrl),
          fileName: String(b.fileName ?? '').slice(0, 200),
          fileType: String(b.fileType || 'PDF').slice(0, 20),
          fileSize: Number(b.fileSize) || 0,
          status: enforceContributorStatus(req, b.status),
          uploaderId: req.adminUser?.id ?? null,
        })
        .returning();
      res.status(201).json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/downloads/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const rows = await db
        .update(downloads)
        .set({
          title: String(b.title ?? '').trim().slice(0, 220),
          category: String(b.category || 'Dokumen Sekolah').slice(0, 80),
          description: String(b.description ?? '').slice(0, 600),
          fileUrl: sanitizeUrl(b.fileUrl),
          fileName: String(b.fileName ?? '').slice(0, 200),
          fileType: String(b.fileType || 'PDF').slice(0, 20),
          fileSize: Number(b.fileSize) || 0,
          status: enforceContributorStatus(req, b.status),
          updatedAt: new Date(),
        })
        .where(eq(downloads.id, id))
        .returning();
      res.json(rows[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/downloads/:id', requireAuth, requireRole(['super_admin', 'admin_website', 'editor_konten']), async (req, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      await db.delete(downloads).where(eq(downloads.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- WEBSITE SETTINGS ---
  app.get('/api/admin/settings', requireAuth, async (_req, res) => {
    try {
      res.json(await db.select().from(websiteSettings).orderBy(asc(websiteSettings.groupName), asc(websiteSettings.key)));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/admin/settings', requireAuth, requireRole(['super_admin', 'admin_website']), async (req, res) => {
    try {
      const entries = req.body?.settings;
      if (!entries || typeof entries !== 'object') {
        res.status(400).json({ error: 'Payload pengaturan tidak valid.' });
        return;
      }
      for (const [key, value] of Object.entries(entries)) {
        const cleanKey = String(key).trim().slice(0, 80);
        const cleanVal = String(value ?? '').slice(0, 500);
        if (!cleanKey) continue;
        await db
          .insert(websiteSettings)
          .values({ key: cleanKey, value: cleanVal, groupName: 'tampilan' })
          .onConflictDoUpdate({
            target: websiteSettings.key,
            set: { value: cleanVal, updatedAt: new Date() },
          });
      }
      res.json(await getSettingsMap());
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- USERS & ROLES (SUPER ADMIN ONLY) ---
  app.get('/api/admin/users', requireAuth, requireRole(['super_admin']), async (_req, res) => {
    try {
      const [roleList, userList] = await Promise.all([
        db.select().from(roles).orderBy(asc(roles.id)),
        db
          .select({
            id: users.id,
            email: users.email,
            displayName: users.displayName,
            photoUrl: users.photoUrl,
            roleCode: users.roleCode,
            isActive: users.isActive,
            hasLocalPassword: sql<boolean>`(${users.passwordHash} IS NOT NULL AND ${users.passwordHash} <> '')`,
            lastLoginAt: users.lastLoginAt,
            createdAt: users.createdAt,
          })
          .from(users)
          .orderBy(asc(users.id)),
      ]);
      res.json({ roles: roleList, users: userList });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/admin/users', requireAuth, requireRole(['super_admin']), async (req, res) => {
    try {
      const schema = z.object({
        email: z.string().email().max(160),
        displayName: z.string().max(120).optional(),
        roleCode: z.enum(['super_admin', 'admin_website', 'editor_konten', 'kontributor']),
        password: z.string().min(8).max(128).optional().or(z.literal('')),
        isActive: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Data pengguna tidak valid (email harus valid, kata sandi opsional min. 8 karakter).' });
        return;
      }
      const roleRow = await db.select().from(roles).where(eq(roles.code, parsed.data.roleCode)).limit(1);
      const passwordHash = parsed.data.password ? hashPassword(parsed.data.password) : null;
      const inserted = await db
        .insert(users)
        .values({
          email: parsed.data.email.toLowerCase().trim(),
          displayName: parsed.data.displayName?.trim() || parsed.data.email,
          roleId: roleRow[0]?.id ?? null,
          roleCode: parsed.data.roleCode,
          passwordHash,
          isActive: parsed.data.isActive ?? true,
        })
        .returning({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          roleCode: users.roleCode,
          isActive: users.isActive,
        });
      res.status(201).json(inserted[0]);
    } catch (err: any) {
      res.status(400).json({ error: 'Gagal menambahkan pengguna (email mungkin sudah terdaftar).' });
    }
  });

  app.put('/api/admin/users/:id', requireAuth, requireRole(['super_admin']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      const b = req.body || {};
      const allowedRoles = ['super_admin', 'admin_website', 'editor_konten', 'kontributor'];
      const roleCode = allowedRoles.includes(b.roleCode) ? b.roleCode : 'kontributor';
      const roleRow = await db.select().from(roles).where(eq(roles.code, roleCode)).limit(1);

      const updateValues: Record<string, any> = {
        displayName: String(b.displayName ?? '').trim().slice(0, 120),
        roleId: roleRow[0]?.id ?? null,
        roleCode,
        isActive: Boolean(b.isActive ?? true),
        updatedAt: new Date(),
      };
      if (typeof b.password === 'string' && b.password.length >= 8) {
        updateValues.passwordHash = hashPassword(b.password);
      }

      // Prevent Super Admin from disabling themselves accidentally
      if (req.adminUser?.id === id && (!updateValues.isActive || roleCode !== 'super_admin')) {
        res.status(400).json({ error: 'Anda tidak dapat menonaktifkan atau menurunkan peran akun Anda sendiri.' });
        return;
      }

      const updated = await db
        .update(users)
        .set(updateValues)
        .where(eq(users.id, id))
        .returning({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          roleCode: users.roleCode,
          isActive: users.isActive,
        });
      res.json(updated[0]);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/admin/users/:id', requireAuth, requireRole(['super_admin']), async (req: AuthRequest, res) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return void res.status(400).json({ error: 'ID tidak valid.' });
      if (req.adminUser?.id === id) {
        res.status(400).json({ error: 'Anda tidak dapat menghapus akun Anda sendiri.' });
        return;
      }
      await db.delete(users).where(eq(users.id, id));
      res.json({ ok: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // --- DATABASE BACKUP (JSON EXPORT - SUPER ADMIN ONLY) ---
  app.get('/api/admin/backup', requireAuth, requireRole(['super_admin']), async (_req, res) => {
    try {
      const snapshot = await getAdminBackupSnapshot();
      const dateStr = new Date().toISOString().slice(0, 10);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="backup-smpn2-darmaraja-${dateStr}.json"`);
      res.send(JSON.stringify(snapshot, null, 2));
    } catch (err: any) {
      res.status(500).json({ error: err.message || 'Gagal mengekspor cadangan data.' });
    }
  });

  // 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // =========================================================================
  // VITE MIDDLEWARE (DEV) OR STATIC DIST (PRODUCTION)
  // =========================================================================
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server SMP Negeri 2 Darmaraja berjalan di http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
