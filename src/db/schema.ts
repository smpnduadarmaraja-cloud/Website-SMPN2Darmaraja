import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. roles (RBAC)
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // super_admin | admin_website | editor_konten | kontributor
  name: text('name').notNull(),
  description: text('description').default(''),
  permissionsJson: text('permissions_json').default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. users
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Firebase Auth UID
  email: text('email').notNull().unique(),
  displayName: text('display_name').default(''),
  photoUrl: text('photo_url').default(''),
  passwordHash: text('password_hash'), // Optional scrypt hash for standalone operator accounts
  roleId: integer('role_id').references(() => roles.id),
  roleCode: text('role_code').notNull().default('kontributor'),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 3. school_profile
export const schoolProfile = pgTable('school_profile', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().default('SMP NEGERI 2 DARMARAJA'),
  shortDescription: text('short_description').default(''),
  npsn: text('npsn').default(''),
  accreditation: text('accreditation').default(''),
  educationLevel: text('education_level').default('SMP / Sekolah Menengah Pertama'),
  schoolStatus: text('school_status').default('Negeri'),
  address: text('address')
    .notNull()
    .default(
      'Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Provinsi Jawa Barat'
    ),
  village: text('village').default('Desa Neglasari'),
  district: text('district').default('Kecamatan Darmaraja'),
  regency: text('regency').default('Kabupaten Sumedang'),
  province: text('province').default('Provinsi Jawa Barat'),
  postalCode: text('postal_code').default(''),
  phone: text('phone').default(''),
  email: text('email').default(''),
  websiteUrl: text('website_url').default(''),
  operationalHours: text('operational_hours').default(''),
  logoUrl: text('logo_url').default(
    '/assets/aistudio/duraja-01-removebg-preview_2b169c86.png'
  ),
  heroTitle: text('hero_title').default('SELAMAT DATANG DI WEBSITE RESMI'),
  heroSubtitle: text('hero_subtitle').default('SMP NEGERI 2 DARMARAJA'),
  heroTagline: text('hero_tagline').default(
    'Berkarakter, Berprestasi, dan Berwawasan Lingkungan'
  ),
  heroTaglineConfirmed: boolean('hero_tagline_confirmed').notNull().default(false),
  history: text('history').default(''),
  vision: text('vision').default(''),
  mission: text('mission').default(''),
  goals: text('goals').default(''),
  orgStructureUrl: text('org_structure_url').default(''),
  orgStructureNotes: text('org_structure_notes').default(''),
  facilitiesSummary: text('facilities_summary').default(''),
  environmentSummary: text('environment_summary').default(''),
  mapLatitude: doublePrecision('map_latitude'),
  mapLongitude: doublePrecision('map_longitude'),
  mapZoom: integer('map_zoom').default(16),
  mapPlaceId: text('map_place_id').default(''),
  mapQuery: text('map_query').default(
    'SMP Negeri 2 Darmaraja, Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Jawa Barat'
  ),
  mapDirections: text('map_directions').default(''),
  socialFacebook: text('social_facebook').default(''),
  socialInstagram: text('social_instagram').default(''),
  socialYoutube: text('social_youtube').default(''),
  socialTiktok: text('social_tiktok').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. school_leadership
export const schoolLeadership = pgTable('school_leadership', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  nip: text('nip').default(''),
  showNip: boolean('show_nip').notNull().default(false),
  position: text('position').notNull().default('Kepala Sekolah'),
  greetingTitle: text('greeting_title').default('Sambutan Kepala Sekolah'),
  greetingText: text('greeting_text').default(''),
  photoUrl: text('photo_url').default(''),
  period: text('period').default(''),
  education: text('education').default(''),
  isCurrent: boolean('is_current').notNull().default(true),
  status: text('status').notNull().default('draft'), // published | draft
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 5. teachers (Pendidik — no personal PII like NIK/phone/home address exposed publicly)
export const teachers = pgTable('teachers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  nip: text('nip').default(''),
  showNip: boolean('show_nip').notNull().default(false),
  position: text('position').default(''),
  subject: text('subject').default(''),
  lastEducation: text('last_education').default(''),
  additionalInfo: text('additional_info').default(''),
  photoUrl: text('photo_url').default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 6. education_staff (Tenaga Kependidikan)
export const educationStaff = pgTable('education_staff', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  position: text('position').default(''),
  responsibilities: text('responsibilities').default(''),
  photoUrl: text('photo_url').default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. students_summary (STRICTLY aggregate statistics — zero student PII)
export const studentsSummary = pgTable('students_summary', {
  id: serial('id').primaryKey(),
  academicYear: text('academic_year').notNull(),
  semester: text('semester').default('Ganjil'),
  gradeLevel: text('grade_level').notNull(), // VII | VIII | IX
  maleCount: integer('male_count').notNull().default(0),
  femaleCount: integer('female_count').notNull().default(0),
  totalCount: integer('total_count').notNull().default(0),
  classCount: integer('class_count').notNull().default(0),
  notes: text('notes').default(''),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 8. class_groups (Rombongan Belajar — strictly aggregate counts)
export const classGroups = pgTable('class_groups', {
  id: serial('id').primaryKey(),
  summaryId: integer('summary_id').references(() => studentsSummary.id, {
    onDelete: 'set null',
  }),
  academicYear: text('academic_year').notNull(),
  gradeLevel: text('grade_level').notNull(), // VII | VIII | IX
  className: text('class_name').notNull(),
  homeroomTeacherId: integer('homeroom_teacher_id').references(() => teachers.id, {
    onDelete: 'set null',
  }),
  homeroomTeacherName: text('homeroom_teacher_name').default(''),
  maleCount: integer('male_count').notNull().default(0),
  femaleCount: integer('female_count').notNull().default(0),
  totalCount: integer('total_count').notNull().default(0),
  roomName: text('room_name').default(''),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 9. work_programs (Kurikulum, Kesiswaan, Sarpras, Humas)
export const workPrograms = pgTable('work_programs', {
  id: serial('id').primaryKey(),
  department: text('department').notNull(), // kurikulum | kesiswaan | sarpras | humas
  title: text('title').notNull(),
  academicYear: text('academic_year').default(''),
  overview: text('overview').default(''),
  objectives: text('objectives').default(''),
  actionPlan: text('action_plan').default(''),
  documentationUrl: text('documentation_url').default(''),
  documentationCaption: text('documentation_caption').default(''),
  reportSummary: text('report_summary').default(''),
  documentUrl: text('document_url').default(''),
  documentName: text('document_name').default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 10. news
export const news = pgTable('news', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull().default('Berita Sekolah'),
  summary: text('summary').default(''),
  content: text('content').notNull().default(''),
  coverImageUrl: text('cover_image_url').default(''),
  authorName: text('author_name').default('Tim Humas SMPN 2 Darmaraja'),
  authorId: integer('author_id').references(() => users.id, { onDelete: 'set null' }),
  publishedAt: text('published_at').default(''),
  viewsCount: integer('views_count').notNull().default(0),
  isFeatured: boolean('is_featured').notNull().default(false),
  status: text('status').notNull().default('draft'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 11. announcements
export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  priority: text('priority').notNull().default('umum'), // umum | penting | mendesak
  content: text('content').notNull().default(''),
  attachmentUrl: text('attachment_url').default(''),
  attachmentName: text('attachment_name').default(''),
  validFrom: text('valid_from').default(''),
  validUntil: text('valid_until').default(''),
  authorName: text('author_name').default(''),
  authorId: integer('author_id').references(() => users.id, { onDelete: 'set null' }),
  isPinned: boolean('is_pinned').notNull().default(false),
  publishedAt: text('published_at').default(''),
  status: text('status').notNull().default('draft'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. assessments
export const assessments = pgTable('assessments', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('Asesmen Sumatif'),
  sectionType: text('section_type').notNull().default('informasi'), // informasi | jadwal | pengumuman | tata_tertib | ruang | dokumen | arsip | galeri
  academicYear: text('academic_year').default(''),
  semester: text('semester').default(''),
  description: text('description').default(''),
  scheduleDate: text('schedule_date').default(''),
  scheduleTime: text('schedule_time').default(''),
  roomInfo: text('room_info').default(''),
  documentUrl: text('document_url').default(''),
  documentName: text('document_name').default(''),
  imageUrl: text('image_url').default(''),
  status: text('status').notNull().default('published'),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 13. learning_documents (Perangkat Pembelajaran: CP, ATP, KKTP, Prota, Promes, Modul Ajar)
export const learningDocuments = pgTable('learning_documents', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  docType: text('doc_type').notNull().default('Modul Ajar'),
  subject: text('subject').default(''),
  gradeLevel: text('grade_level').default('VII'),
  semester: text('semester').default('Ganjil'),
  description: text('description').default(''),
  fileUrl: text('file_url').default(''),
  fileName: text('file_name').default(''),
  fileType: text('file_type').default('PDF'),
  fileSize: integer('file_size').default(0),
  uploaderName: text('uploader_name').default(''),
  uploaderId: integer('uploader_id').references(() => users.id, { onDelete: 'set null' }),
  downloadCount: integer('download_count').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 14. teaching_materials (Bahan Ajar: PDF, DOCX, PPTX, XLSX)
export const teachingMaterials = pgTable('teaching_materials', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  subject: text('subject').default(''),
  gradeLevel: text('grade_level').notNull().default('VII'),
  semester: text('semester').default('Ganjil'),
  topic: text('topic').default(''),
  description: text('description').default(''),
  fileUrl: text('file_url').default(''),
  fileName: text('file_name').default(''),
  fileFormat: text('file_format').default('PDF'),
  fileSize: integer('file_size').default(0),
  uploaderName: text('uploader_name').default(''),
  uploaderId: integer('uploader_id').references(() => users.id, { onDelete: 'set null' }),
  downloadCount: integer('download_count').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 15. learning_media (Media Pembelajaran)
export const learningMedia = pgTable('learning_media', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  mediaType: text('media_type').notNull().default('Video Pembelajaran'),
  subject: text('subject').default(''),
  gradeLevel: text('grade_level').default('VII'),
  semester: text('semester').default('Ganjil'),
  description: text('description').default(''),
  mediaUrl: text('media_url').default(''),
  externalLink: text('external_link').default(''),
  thumbnailUrl: text('thumbnail_url').default(''),
  uploaderName: text('uploader_name').default(''),
  uploaderId: integer('uploader_id').references(() => users.id, { onDelete: 'set null' }),
  viewsCount: integer('views_count').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 16. extracurriculars
export const extracurriculars = pgTable('extracurriculars', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').default(''),
  programsOrTypes: text('programs_or_types').default(''),
  schedule: text('schedule').default(''),
  coachName: text('coach_name').default(''),
  location: text('location').default(''),
  achievementsSummary: text('achievements_summary').default(''),
  coverImageUrl: text('cover_image_url').default(''),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 17. extracurricular_gallery
export const extracurricularGallery = pgTable('extracurricular_gallery', {
  id: serial('id').primaryKey(),
  extracurricularId: integer('extracurricular_id')
    .references(() => extracurriculars.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  caption: text('caption').default(''),
  mediaType: text('media_type').notNull().default('photo'), // photo | video
  mediaUrl: text('media_url').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 18. school_gallery
export const schoolGallery = pgTable('school_gallery', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('Kegiatan Sekolah'),
  mediaType: text('media_type').notNull().default('photo'), // photo | video
  mediaUrl: text('media_url').default(''),
  videoEmbedUrl: text('video_embed_url').default(''),
  caption: text('caption').default(''),
  eventDate: text('event_date').default(''),
  isHeroSlide: boolean('is_hero_slide').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('published'),
  uploaderId: integer('uploader_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 19. achievements (Only displayed publicly when isVerified = true & status = 'published')
export const achievements = pgTable('achievements', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('Akademik'), // Akademik | Nonakademik | Olahraga | Seni | Guru | Sekolah
  level: text('level').default(''),
  rankOrAward: text('rank_or_award').default(''),
  recipientName: text('recipient_name').default(''),
  eventName: text('event_name').default(''),
  organizer: text('organizer').default(''),
  achievementDate: text('achievement_date').default(''),
  description: text('description').default(''),
  photoUrl: text('photo_url').default(''),
  certificateUrl: text('certificate_url').default(''),
  isVerified: boolean('is_verified').notNull().default(false),
  status: text('status').notNull().default('draft'),
  createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 20. education_links (Tautan Lembaga Pendidikan Resmi)
export const educationLinks = pgTable('education_links', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  shortLabel: text('short_label').default(''),
  description: text('description').default(''),
  url: text('url').default(''), // Empty until verified official URL is supplied by admin
  category: text('category').default('Lembaga Pemerintah'),
  iconName: text('icon_name').default('globe'),
  isVerified: boolean('is_verified').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
  status: text('status').notNull().default('published'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 21. downloads (Download Center)
export const downloads = pgTable('downloads', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('Dokumen Sekolah'),
  description: text('description').default(''),
  fileUrl: text('file_url').default(''),
  fileName: text('file_name').default(''),
  fileType: text('file_type').default('PDF'),
  fileSize: integer('file_size').default(0),
  downloadCount: integer('download_count').notNull().default(0),
  status: text('status').notNull().default('published'),
  uploaderId: integer('uploader_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 22. media_files (File management registry)
export const mediaFiles = pgTable('media_files', {
  id: serial('id').primaryKey(),
  originalName: text('original_name').notNull(),
  storedName: text('stored_name').notNull().unique(),
  mimeType: text('mime_type').notNull(),
  fileExt: text('file_ext').default(''),
  sizeBytes: integer('size_bytes').notNull().default(0),
  category: text('category').notNull().default('umum'),
  publicUrl: text('public_url').notNull(),
  altText: text('alt_text').default(''),
  uploadedBy: integer('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 23. website_settings
export const websiteSettings = pgTable('website_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: text('value').default(''),
  groupName: text('group_name').default('tampilan'),
  description: text('description').default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 24. visitor_statistics (Real visitor counts — zero fabricated numbers)
export const visitorStatistics = pgTable('visitor_statistics', {
  id: serial('id').primaryKey(),
  visitDate: text('visit_date').notNull().unique(), // YYYY-MM-DD
  pageViews: integer('page_views').notNull().default(0),
  uniqueVisitors: integer('unique_visitors').notNull().default(0),
  visitorHashesJson: text('visitor_hashes_json').notNull().default('[]'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// === RELATIONS ===
export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
  news: many(news),
  announcements: many(announcements),
  workPrograms: many(workPrograms),
  mediaFiles: many(mediaFiles),
}));

export const studentsSummaryRelations = relations(studentsSummary, ({ many }) => ({
  classGroups: many(classGroups),
}));

export const classGroupsRelations = relations(classGroups, ({ one }) => ({
  summary: one(studentsSummary, {
    fields: [classGroups.summaryId],
    references: [studentsSummary.id],
  }),
  homeroomTeacher: one(teachers, {
    fields: [classGroups.homeroomTeacherId],
    references: [teachers.id],
  }),
}));

export const extracurricularsRelations = relations(extracurriculars, ({ many }) => ({
  gallery: many(extracurricularGallery),
}));

export const extracurricularGalleryRelations = relations(
  extracurricularGallery,
  ({ one }) => ({
    extracurricular: one(extracurriculars, {
      fields: [extracurricularGallery.extracurricularId],
      references: [extracurriculars.id],
    }),
  })
);
