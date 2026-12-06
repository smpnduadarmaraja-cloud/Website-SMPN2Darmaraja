export type RoleCode = 'super_admin' | 'admin_website' | 'editor_konten' | 'kontributor';

export interface AdminUser {
  id: number;
  uid?: string | null;
  email: string;
  displayName: string;
  photoUrl?: string;
  roleCode: RoleCode;
  isActive?: boolean;
  hasLocalPassword?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface RoleRecord {
  id: number;
  code: RoleCode;
  name: string;
  description: string;
}

export interface SchoolProfile {
  id: number;
  name: string;
  shortDescription: string;
  npsn: string;
  accreditation: string;
  educationLevel: string;
  schoolStatus: string;
  address: string;
  village: string;
  district: string;
  regency: string;
  province: string;
  postalCode: string;
  phone: string;
  email: string;
  websiteUrl: string;
  operationalHours: string;
  logoUrl: string;
  heroTitle: string;
  heroSubtitle: string;
  heroTagline: string;
  heroTaglineConfirmed: boolean;
  history: string;
  vision: string;
  mission: string;
  goals: string;
  orgStructureUrl: string;
  orgStructureNotes: string;
  facilitiesSummary: string;
  environmentSummary: string;
  mapLatitude: number | null;
  mapLongitude: number | null;
  mapZoom: number;
  mapPlaceId: string;
  mapQuery: string;
  mapDirections: string;
  socialFacebook: string;
  socialInstagram: string;
  socialYoutube: string;
  socialTiktok: string;
  updatedAt?: string;
}

export interface SchoolLeadership {
  id: number;
  fullName: string;
  nip: string;
  showNip: boolean;
  position: string;
  greetingTitle: string;
  greetingText: string;
  photoUrl: string;
  period: string;
  education: string;
  isCurrent: boolean;
  status: 'published' | 'draft';
  updatedAt?: string;
}

export interface Teacher {
  id: number;
  fullName: string;
  nip: string;
  showNip: boolean;
  position: string;
  subject: string;
  lastEducation: string;
  additionalInfo: string;
  photoUrl: string;
  sortOrder: number;
  status: 'published' | 'draft';
}

export interface EducationStaff {
  id: number;
  fullName: string;
  position: string;
  responsibilities: string;
  photoUrl: string;
  sortOrder: number;
  status: 'published' | 'draft';
}

export interface StudentSummary {
  id: number;
  academicYear: string;
  semester: string;
  gradeLevel: string;
  maleCount: number;
  femaleCount: number;
  totalCount: number;
  classCount: number;
  notes: string;
  status: 'published' | 'draft';
}

export interface ClassGroup {
  id: number;
  summaryId?: number | null;
  academicYear: string;
  gradeLevel: string;
  className: string;
  homeroomTeacherId?: number | null;
  homeroomTeacherName: string;
  maleCount: number;
  femaleCount: number;
  totalCount: number;
  roomName: string;
  status: 'published' | 'draft';
}

export interface WorkProgram {
  id: number;
  department: 'kurikulum' | 'kesiswaan' | 'sarpras' | 'humas';
  title: string;
  academicYear: string;
  overview: string;
  objectives: string;
  actionPlan: string;
  documentationUrl: string;
  documentationCaption: string;
  reportSummary: string;
  documentUrl: string;
  documentName: string;
  sortOrder: number;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface NewsItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  coverImageUrl: string;
  authorName: string;
  publishedAt: string;
  viewsCount: number;
  isFeatured: boolean;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface AnnouncementItem {
  id: number;
  title: string;
  priority: 'umum' | 'penting' | 'mendesak';
  content: string;
  attachmentUrl: string;
  attachmentName: string;
  validFrom: string;
  validUntil: string;
  authorName: string;
  isPinned: boolean;
  publishedAt: string;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface AssessmentItem {
  id: number;
  title: string;
  category: string;
  sectionType:
    | 'informasi'
    | 'jadwal'
    | 'pengumuman'
    | 'tata_tertib'
    | 'ruang'
    | 'dokumen'
    | 'arsip'
    | 'galeri';
  academicYear: string;
  semester: string;
  description: string;
  scheduleDate: string;
  scheduleTime: string;
  roomInfo: string;
  documentUrl: string;
  documentName: string;
  imageUrl: string;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface LearningDocument {
  id: number;
  title: string;
  docType: string;
  subject: string;
  gradeLevel: string;
  semester: string;
  description: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploaderName: string;
  downloadCount: number;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface TeachingMaterial {
  id: number;
  title: string;
  subject: string;
  gradeLevel: string;
  semester: string;
  topic: string;
  description: string;
  fileUrl: string;
  fileName: string;
  fileFormat: string;
  fileSize: number;
  uploaderName: string;
  downloadCount: number;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface LearningMedia {
  id: number;
  title: string;
  mediaType: string;
  subject: string;
  gradeLevel: string;
  semester: string;
  description: string;
  mediaUrl: string;
  externalLink: string;
  thumbnailUrl: string;
  uploaderName: string;
  viewsCount: number;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface ExtracurricularGalleryItem {
  id: number;
  extracurricularId: number;
  title: string;
  caption: string;
  mediaType: 'photo' | 'video';
  mediaUrl: string;
  sortOrder: number;
}

export interface Extracurricular {
  id: number;
  slug: string;
  name: string;
  description: string;
  programsOrTypes: string;
  schedule: string;
  coachName: string;
  location: string;
  achievementsSummary: string;
  coverImageUrl: string;
  isActive: boolean;
  sortOrder: number;
  status: 'published' | 'draft';
  gallery?: ExtracurricularGalleryItem[];
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  mediaType: 'photo' | 'video';
  mediaUrl: string;
  videoEmbedUrl: string;
  caption: string;
  eventDate: string;
  isHeroSlide: boolean;
  sortOrder: number;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface AchievementItem {
  id: number;
  title: string;
  category: string;
  level: string;
  rankOrAward: string;
  recipientName: string;
  eventName: string;
  organizer: string;
  achievementDate: string;
  description: string;
  photoUrl: string;
  certificateUrl: string;
  isVerified: boolean;
  status: 'published' | 'draft';
}

export interface EducationLink {
  id: number;
  name: string;
  shortLabel: string;
  description: string;
  url: string;
  category: string;
  iconName: string;
  isVerified: boolean;
  sortOrder: number;
  status: 'published' | 'draft';
}

export interface DownloadItem {
  id: number;
  title: string;
  category: string;
  description: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  downloadCount: number;
  status: 'published' | 'draft';
  createdAt?: string;
}

export interface MediaFile {
  id: number;
  originalName: string;
  storedName: string;
  mimeType: string;
  fileExt: string;
  sizeBytes: number;
  category: string;
  publicUrl: string;
  altText: string;
  createdAt: string;
}

export interface PublicStats {
  news: number;
  documents: number;
  downloads: number;
  learningDocuments: number;
  teachingMaterials: number;
  learningMedia: number;
  gallery: number;
  achievements: number;
  teachers: number;
  staff: number;
  announcements: number;
  totalPageViews: number;
  totalUniqueVisitors: number;
  todayPageViews: number;
  todayUniqueVisitors: number;
}

export interface HomeData {
  profile: SchoolProfile | null;
  settings: Record<string, string>;
  leadership: SchoolLeadership | null;
  heroSlides: GalleryItem[];
  latestNews: NewsItem[];
  latestAnnouncements: AnnouncementItem[];
  extracurriculars: Extracurricular[];
  gallery: GalleryItem[];
  achievements: AchievementItem[];
  educationLinks: EducationLink[];
  stats: PublicStats;
  learningPreview: {
    documents: LearningDocument[];
    materials: TeachingMaterial[];
    media: LearningMedia[];
  };
}
