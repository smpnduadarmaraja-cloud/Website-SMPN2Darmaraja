import { and, asc, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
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
} from './schema.ts';

async function runQuery<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error(`[DB Error] ${label}:`, error);
    throw new Error('Terjadi kendala saat mengakses basis data. Silakan coba lagi.', {
      cause: error,
    });
  }
}

export async function getSchoolProfile() {
  return runQuery('getSchoolProfile', async () => {
    const rows = await db.select().from(schoolProfile).orderBy(asc(schoolProfile.id)).limit(1);
    return rows[0] ?? null;
  });
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  return runQuery('getSettingsMap', async () => {
    const rows = await db.select().from(websiteSettings);
    const result: Record<string, string> = {};
    for (const r of rows) {
      result[r.key] = r.value ?? '';
    }
    return result;
  });
}

export async function getPublicStats() {
  return runQuery('getPublicStats', async () => {
    const [
      newsCount,
      docCount,
      learningDocCount,
      materialCount,
      mediaCount,
      galleryCount,
      achievementCount,
      teacherCount,
      staffCount,
      announcementCount,
      visitorAgg,
      todayStats,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(news).where(eq(news.status, 'published')),
      db.select({ count: sql<number>`count(*)::int` }).from(downloads).where(eq(downloads.status, 'published')),
      db.select({ count: sql<number>`count(*)::int` }).from(learningDocuments).where(eq(learningDocuments.status, 'published')),
      db.select({ count: sql<number>`count(*)::int` }).from(teachingMaterials).where(eq(teachingMaterials.status, 'published')),
      db.select({ count: sql<number>`count(*)::int` }).from(learningMedia).where(eq(learningMedia.status, 'published')),
      db.select({ count: sql<number>`count(*)::int` }).from(schoolGallery).where(eq(schoolGallery.status, 'published')),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(achievements)
        .where(and(eq(achievements.status, 'published'), eq(achievements.isVerified, true))),
      db.select({ count: sql<number>`count(*)::int` }).from(teachers).where(eq(teachers.status, 'published')),
      db.select({ count: sql<number>`count(*)::int` }).from(educationStaff).where(eq(educationStaff.status, 'published')),
      db.select({ count: sql<number>`count(*)::int` }).from(announcements).where(eq(announcements.status, 'published')),
      db
        .select({
          totalPageViews: sql<number>`coalesce(sum(${visitorStatistics.pageViews}), 0)::int`,
          totalUniqueVisitors: sql<number>`coalesce(sum(${visitorStatistics.uniqueVisitors}), 0)::int`,
        })
        .from(visitorStatistics),
      db
        .select({
          pageViews: visitorStatistics.pageViews,
          uniqueVisitors: visitorStatistics.uniqueVisitors,
        })
        .from(visitorStatistics)
        .where(eq(visitorStatistics.visitDate, new Date().toISOString().slice(0, 10)))
        .limit(1),
    ]);

    return {
      news: newsCount[0]?.count ?? 0,
      documents: (docCount[0]?.count ?? 0) + (learningDocCount[0]?.count ?? 0),
      downloads: docCount[0]?.count ?? 0,
      learningDocuments: learningDocCount[0]?.count ?? 0,
      teachingMaterials: materialCount[0]?.count ?? 0,
      learningMedia: mediaCount[0]?.count ?? 0,
      gallery: galleryCount[0]?.count ?? 0,
      achievements: achievementCount[0]?.count ?? 0,
      teachers: teacherCount[0]?.count ?? 0,
      staff: staffCount[0]?.count ?? 0,
      announcements: announcementCount[0]?.count ?? 0,
      totalPageViews: visitorAgg[0]?.totalPageViews ?? 0,
      totalUniqueVisitors: visitorAgg[0]?.totalUniqueVisitors ?? 0,
      todayPageViews: todayStats[0]?.pageViews ?? 0,
      todayUniqueVisitors: todayStats[0]?.uniqueVisitors ?? 0,
    };
  });
}

export async function recordVisit(dateKey: string, visitorHash: string) {
  return runQuery('recordVisit', async () => {
    const existing = await db
      .select()
      .from(visitorStatistics)
      .where(eq(visitorStatistics.visitDate, dateKey))
      .limit(1);

    if (!existing[0]) {
      await db
        .insert(visitorStatistics)
        .values({
          visitDate: dateKey,
          pageViews: 1,
          uniqueVisitors: 1,
          visitorHashesJson: JSON.stringify([visitorHash]),
        })
        .onConflictDoNothing();
      return { recorded: true };
    }

    const row = existing[0];
    let hashes: string[] = [];
    try {
      const parsed = JSON.parse(row.visitorHashesJson);
      if (Array.isArray(parsed)) hashes = parsed;
    } catch {
      hashes = [];
    }

    const isNew = !hashes.includes(visitorHash);
    if (isNew && hashes.length < 5000) {
      hashes.push(visitorHash);
    }

    await db
      .update(visitorStatistics)
      .set({
        pageViews: sql`${visitorStatistics.pageViews} + 1`,
        uniqueVisitors: isNew
          ? sql`${visitorStatistics.uniqueVisitors} + 1`
          : row.uniqueVisitors,
        visitorHashesJson: isNew ? JSON.stringify(hashes) : row.visitorHashesJson,
        updatedAt: new Date(),
      })
      .where(eq(visitorStatistics.id, row.id));

    return { recorded: true, isNew };
  });
}

export async function getPublicHomeData() {
  return runQuery('getPublicHomeData', async () => {
    const [
      profile,
      settings,
      leadershipRows,
      heroSlides,
      latestNews,
      latestAnnouncements,
      extracurricularList,
      galleryItems,
      achievementList,
      linksList,
      stats,
      recentDocs,
      recentMaterials,
      recentMedia,
    ] = await Promise.all([
      getSchoolProfile(),
      getSettingsMap(),
      db
        .select()
        .from(schoolLeadership)
        .where(and(eq(schoolLeadership.status, 'published'), eq(schoolLeadership.isCurrent, true)))
        .orderBy(desc(schoolLeadership.updatedAt))
        .limit(1),
      db
        .select()
        .from(schoolGallery)
        .where(and(eq(schoolGallery.status, 'published'), eq(schoolGallery.isHeroSlide, true)))
        .orderBy(asc(schoolGallery.sortOrder), desc(schoolGallery.createdAt))
        .limit(8),
      db
        .select()
        .from(news)
        .where(eq(news.status, 'published'))
        .orderBy(desc(news.isFeatured), desc(news.publishedAt), desc(news.createdAt))
        .limit(6),
      db
        .select()
        .from(announcements)
        .where(eq(announcements.status, 'published'))
        .orderBy(desc(announcements.isPinned), desc(announcements.createdAt))
        .limit(5),
      db
        .select()
        .from(extracurriculars)
        .where(and(eq(extracurriculars.status, 'published'), eq(extracurriculars.isActive, true)))
        .orderBy(asc(extracurriculars.sortOrder), asc(extracurriculars.id)),
      db
        .select()
        .from(schoolGallery)
        .where(eq(schoolGallery.status, 'published'))
        .orderBy(desc(schoolGallery.createdAt))
        .limit(8),
      db
        .select()
        .from(achievements)
        .where(and(eq(achievements.status, 'published'), eq(achievements.isVerified, true)))
        .orderBy(desc(achievements.achievementDate), desc(achievements.createdAt))
        .limit(6),
      db
        .select()
        .from(educationLinks)
        .where(eq(educationLinks.status, 'published'))
        .orderBy(asc(educationLinks.sortOrder), asc(educationLinks.id)),
      getPublicStats(),
      db
        .select()
        .from(learningDocuments)
        .where(eq(learningDocuments.status, 'published'))
        .orderBy(desc(learningDocuments.createdAt))
        .limit(3),
      db
        .select()
        .from(teachingMaterials)
        .where(eq(teachingMaterials.status, 'published'))
        .orderBy(desc(teachingMaterials.createdAt))
        .limit(3),
      db
        .select()
        .from(learningMedia)
        .where(eq(learningMedia.status, 'published'))
        .orderBy(desc(learningMedia.createdAt))
        .limit(3),
    ]);

    const rawLeader = leadershipRows[0] ?? null;
    const leadership = rawLeader
      ? {
          ...rawLeader,
          nip: rawLeader.showNip ? rawLeader.nip : '',
        }
      : null;

    return {
      profile,
      settings,
      leadership,
      heroSlides,
      latestNews,
      latestAnnouncements,
      extracurriculars: extracurricularList,
      gallery: galleryItems,
      achievements: achievementList,
      educationLinks: linksList,
      stats,
      learningPreview: {
        documents: recentDocs,
        materials: recentMaterials,
        media: recentMedia,
      },
    };
  });
}

export async function searchPublicSite(rawQuery: string) {
  return runQuery('searchPublicSite', async () => {
    const q = rawQuery.trim();
    if (!q) {
      return {
        news: [],
        announcements: [],
        documents: [],
        teachingMaterials: [],
        learningMedia: [],
        downloads: [],
        teachers: [],
        workPrograms: [],
        extracurriculars: [],
        assessments: [],
      };
    }
    const pattern = `%${q}%`;

    const [
      newsRows,
      annRows,
      docRows,
      matRows,
      medRows,
      dlRows,
      teacherRows,
      programRows,
      ekskulRows,
      assessRows,
    ] = await Promise.all([
      db
        .select()
        .from(news)
        .where(
          and(
            eq(news.status, 'published'),
            or(ilike(news.title, pattern), ilike(news.summary, pattern), ilike(news.content, pattern))
          )
        )
        .orderBy(desc(news.createdAt))
        .limit(20),
      db
        .select()
        .from(announcements)
        .where(
          and(
            eq(announcements.status, 'published'),
            or(ilike(announcements.title, pattern), ilike(announcements.content, pattern))
          )
        )
        .orderBy(desc(announcements.createdAt))
        .limit(20),
      db
        .select()
        .from(learningDocuments)
        .where(
          and(
            eq(learningDocuments.status, 'published'),
            or(
              ilike(learningDocuments.title, pattern),
              ilike(learningDocuments.subject, pattern),
              ilike(learningDocuments.docType, pattern),
              ilike(learningDocuments.description, pattern)
            )
          )
        )
        .limit(20),
      db
        .select()
        .from(teachingMaterials)
        .where(
          and(
            eq(teachingMaterials.status, 'published'),
            or(
              ilike(teachingMaterials.title, pattern),
              ilike(teachingMaterials.subject, pattern),
              ilike(teachingMaterials.topic, pattern),
              ilike(teachingMaterials.description, pattern)
            )
          )
        )
        .limit(20),
      db
        .select()
        .from(learningMedia)
        .where(
          and(
            eq(learningMedia.status, 'published'),
            or(
              ilike(learningMedia.title, pattern),
              ilike(learningMedia.subject, pattern),
              ilike(learningMedia.description, pattern)
            )
          )
        )
        .limit(20),
      db
        .select()
        .from(downloads)
        .where(
          and(
            eq(downloads.status, 'published'),
            or(ilike(downloads.title, pattern), ilike(downloads.description, pattern))
          )
        )
        .limit(20),
      db
        .select()
        .from(teachers)
        .where(
          and(
            eq(teachers.status, 'published'),
            or(
              ilike(teachers.fullName, pattern),
              ilike(teachers.subject, pattern),
              ilike(teachers.position, pattern)
            )
          )
        )
        .limit(20),
      db
        .select()
        .from(workPrograms)
        .where(
          and(
            eq(workPrograms.status, 'published'),
            or(ilike(workPrograms.title, pattern), ilike(workPrograms.overview, pattern))
          )
        )
        .limit(20),
      db
        .select()
        .from(extracurriculars)
        .where(
          and(
            eq(extracurriculars.status, 'published'),
            eq(extracurriculars.isActive, true),
            or(
              ilike(extracurriculars.name, pattern),
              ilike(extracurriculars.description, pattern),
              ilike(extracurriculars.coachName, pattern)
            )
          )
        )
        .limit(10),
      db
        .select()
        .from(assessments)
        .where(
          and(
            eq(assessments.status, 'published'),
            or(
              ilike(assessments.title, pattern),
              ilike(assessments.category, pattern),
              ilike(assessments.description, pattern)
            )
          )
        )
        .limit(20),
    ]);

    return {
      news: newsRows,
      announcements: annRows,
      documents: docRows,
      teachingMaterials: matRows,
      learningMedia: medRows,
      downloads: dlRows,
      teachers: teacherRows.map((t) => ({ ...t, nip: t.showNip ? t.nip : '' })),
      workPrograms: programRows,
      extracurriculars: ekskulRows,
      assessments: assessRows,
    };
  });
}

export async function getAdminBackupSnapshot() {
  return runQuery('getAdminBackupSnapshot', async () => {
    const [
      profileData,
      leadershipData,
      teacherData,
      staffData,
      studentSummaryData,
      classGroupData,
      workProgramData,
      newsData,
      announcementData,
      assessmentData,
      learningDocData,
      teachingMatData,
      learningMediaData,
      ekskulData,
      ekskulGalleryData,
      schoolGalleryData,
      achievementData,
      linkData,
      downloadData,
      rolesData,
      usersData,
      mediaFilesData,
      settingsData,
      visitorData,
    ] = await Promise.all([
      db.select().from(schoolProfile),
      db.select().from(schoolLeadership),
      db.select().from(teachers),
      db.select().from(educationStaff),
      db.select().from(studentsSummary),
      db.select().from(classGroups),
      db.select().from(workPrograms),
      db.select().from(news),
      db.select().from(announcements),
      db.select().from(assessments),
      db.select().from(learningDocuments),
      db.select().from(teachingMaterials),
      db.select().from(learningMedia),
      db.select().from(extracurriculars),
      db.select().from(extracurricularGallery),
      db.select().from(schoolGallery),
      db.select().from(achievements),
      db.select().from(educationLinks),
      db.select().from(downloads),
      db.select().from(roles),
      db
        .select({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          roleCode: users.roleCode,
          isActive: users.isActive,
          createdAt: users.createdAt,
        })
        .from(users),
      db.select().from(mediaFiles),
      db.select().from(websiteSettings),
      db
        .select({
          id: visitorStatistics.id,
          visitDate: visitorStatistics.visitDate,
          pageViews: visitorStatistics.pageViews,
          uniqueVisitors: visitorStatistics.uniqueVisitors,
        })
        .from(visitorStatistics),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      institution: 'SMP NEGERI 2 DARMARAJA',
      schemaVersion: '1.0',
      tables: {
        school_profile: profileData,
        school_leadership: leadershipData,
        teachers: teacherData,
        education_staff: staffData,
        students_summary: studentSummaryData,
        class_groups: classGroupData,
        work_programs: workProgramData,
        news: newsData,
        announcements: announcementData,
        assessments: assessmentData,
        learning_documents: learningDocData,
        teaching_materials: teachingMatData,
        learning_media: learningMediaData,
        extracurriculars: ekskulData,
        extracurricular_gallery: ekskulGalleryData,
        school_gallery: schoolGalleryData,
        achievements: achievementData,
        education_links: linkData,
        downloads: downloadData,
        roles: rolesData,
        users: usersData,
        media_files: mediaFilesData,
        website_settings: settingsData,
        visitor_statistics: visitorData,
      },
    };
  });
}

export { runQuery };
