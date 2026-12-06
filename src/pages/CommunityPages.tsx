import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Camera,
  Download,
  FileDown,
  Home,
  Play,
  Search,
  Trophy,
} from 'lucide-react';
import { apiGet, apiSend } from '../lib/api.ts';
import { formatBytes, formatDateId, safeExternalHref } from '../lib/format.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { LightboxModal } from '../components/LightboxModal.tsx';
import type {
  AchievementItem,
  AnnouncementItem,
  AssessmentItem,
  DownloadItem,
  Extracurricular,
  GalleryItem,
  LearningDocument,
  LearningMedia,
  NewsItem,
  Teacher,
  TeachingMaterial,
  WorkProgram,
} from '../types.ts';

export function ExtracurricularListPage() {
  const [items, setItems] = useState<Extracurricular[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<Extracurricular[]>('/api/public/extracurriculars')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Ekstrakurikuler' }]}
        kicker="Pengembangan Diri Peserta Didik"
        title="Kegiatan Ekstrakurikuler"
        description="Daftar kategori awal ekstrakurikuler SMP Negeri 2 Darmaraja yang dapat diaktifkan, dinonaktifkan, ditambah, atau diubah oleh administrator sesuai kondisi nyata sekolah."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-lg h-64 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Award className="w-5 h-5" />}
            title="Belum Ada Ekstrakurikuler Aktif"
            description="Administrator dapat menambahkan atau mengaktifkan kegiatan ekstrakurikuler melalui Dashboard Administrator."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((e) => (
              <Link
                key={e.id}
                to={`/ekstrakurikuler/${e.slug}`}
                className="group bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-lg overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="aspect-[16/9] bg-slate-100">
                    <SafeImage
                      src={e.coverImageUrl}
                      alt={e.name}
                      fallbackTitle={e.name}
                      fallbackSubtitle="Foto kegiatan belum diunggah"
                    />
                  </div>
                  <div className="p-5">
                    <h2 className="text-base font-semibold text-[#0B1F3A] group-hover:text-[#1D4ED8]">
                      {e.name}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                      {e.description ||
                        'Deskripsi kegiatan, jadwal latihan, pembina, dan dokumentasi dapat diperbarui oleh administrator.'}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="truncate">
                    Pembina: {e.coachName || 'Belum diisi'}
                  </span>
                  <span className="font-semibold text-[#1D4ED8] shrink-0 ml-2 inline-flex items-center gap-1">
                    Detail <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ExtracurricularDetailPage() {
  const { slug } = useParams();
  const [item, setItem] = useState<Extracurricular | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!slug) return;
    apiGet<Extracurricular>(`/api/public/extracurriculars/${encodeURIComponent(slug)}`)
      .then(setItem)
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const gallery = item?.gallery || [];

  return (
    <div>
      <PageHeader
        breadcrumbs={[
          { label: 'Ekstrakurikuler', to: '/ekstrakurikuler' },
          { label: item?.name || 'Detail' },
        ]}
        kicker="Kegiatan Ekstrakurikuler"
        title={item?.name || 'Detail Ekstrakurikuler'}
        description={
          item?.schedule
            ? `Jadwal kegiatan: ${item.schedule}`
            : 'Informasi resmi kegiatan ekstrakurikuler SMP Negeri 2 Darmaraja.'
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link
          to="/ekstrakurikuler"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Semua Ekstrakurikuler</span>
        </Link>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg h-64 animate-pulse" />
        ) : !item ? (
          <EmptyState
            icon={<Award className="w-5 h-5" />}
            title="Ekstrakurikuler Tidak Ditemukan"
            description="Kategori ekstrakurikuler tidak tersedia atau sedang dinonaktifkan."
            showAdminHint={false}
          />
        ) : (
          <div className="space-y-8">
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              {item.coverImageUrl && (
                <div className="aspect-[16/8]">
                  <SafeImage src={item.coverImageUrl} alt={item.name} loading="eager" />
                </div>
              )}
              <div className="p-7 sm:p-9 space-y-6">
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-6 border-b border-slate-200 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Pembina</dt>
                    <dd className="mt-1 font-semibold text-[#0B1F3A]">
                      {item.coachName || 'Belum diisi administrator'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Jadwal Latihan</dt>
                    <dd className="mt-1 font-semibold text-[#0B1F3A]">
                      {item.schedule || 'Belum diisi administrator'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Lokasi Kegiatan</dt>
                    <dd className="mt-1 font-semibold text-[#0B1F3A]">
                      {item.location || 'Lingkungan sekolah'}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h2 className="text-sm font-semibold text-[#0B1F3A]">Deskripsi Kegiatan</h2>
                  <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {item.description ||
                      'Deskripsi resmi kegiatan ekstrakurikuler ini belum dimasukkan oleh administrator.'}
                  </p>
                </div>

                {item.programsOrTypes && (
                  <div>
                    <h2 className="text-sm font-semibold text-[#0B1F3A]">
                      Program / Jenis Kegiatan
                    </h2>
                    <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {item.programsOrTypes}
                    </p>
                  </div>
                )}

                {item.achievementsSummary && (
                  <div>
                    <h2 className="text-sm font-semibold text-[#0B1F3A]">
                      Prestasi Terkait (Jika Tersedia)
                    </h2>
                    <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {item.achievementsSummary}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] mb-4">
                Dokumentasi Kegiatan
              </h2>
              {gallery.length === 0 ? (
                <EmptyState
                  compact
                  icon={<Camera className="w-5 h-5" />}
                  title="Dokumentasi Belum Diunggah"
                  description="Foto dan video latihan maupun pertunjukan ekstrakurikuler ini dapat ditambahkan melalui Dashboard Administrator."
                />
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {gallery.map((g, idx) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setLightboxIdx(idx)}
                      className="aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 cursor-pointer relative group"
                    >
                      <SafeImage src={g.mediaUrl} alt={g.title} />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2.5 text-left">
                        <p className="text-xs font-medium text-white truncate">{g.title}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <LightboxModal
        items={gallery.map((g) => ({
          id: g.id,
          title: g.title,
          caption: g.caption,
          mediaType: g.mediaType,
          mediaUrl: g.mediaUrl,
        }))}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={setLightboxIdx}
      />
    </div>
  );
}

const GALLERY_CATEGORIES = [
  'Semua',
  'Kegiatan Pembelajaran',
  'Kegiatan Upacara',
  'Kegiatan Ekstrakurikuler',
  'Kegiatan Keagamaan',
  'Kegiatan Kesiswaan',
  'Kegiatan Sekolah',
  'Kegiatan Lomba dan Prestasi',
  'Kegiatan Kunjungan atau Kerja Sama',
];

export function GalleryPage() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Semua');
  const [mediaType, setMediaType] = useState<'all' | 'photo' | 'video'>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    apiGet<GalleryItem[]>('/api/public/gallery')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return items.filter((g) => {
      if (category !== 'Semua' && g.category !== category) return false;
      if (mediaType !== 'all' && g.mediaType !== mediaType) return false;
      return true;
    });
  }, [items, category, mediaType]);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Galeri Kegiatan' }]}
        kicker="Dokumentasi Sekolah"
        title="Galeri Kegiatan Sekolah"
        description="Arsip foto dan video kegiatan SMP Negeri 2 Darmaraja dengan tampilan grid modern dan lightbox."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 mb-8">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {GALLERY_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  category === c
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md shrink-0 self-start">
            {[
              { k: 'all' as const, l: 'Semua' },
              { k: 'photo' as const, l: 'Foto' },
              { k: 'video' as const, l: 'Video' },
            ].map((m) => (
              <button
                key={m.k}
                type="button"
                onClick={() => setMediaType(m.k)}
                className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                  mediaType === m.k ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600'
                }`}
              >
                {m.l}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="aspect-[4/3] bg-white border border-slate-200 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Camera className="w-5 h-5" />}
            title="Belum Ada Media pada Kategori Ini"
            description="Administrator dapat mengunggah foto maupun menambahkan tautan video dokumentasi kegiatan melalui Dashboard Administrator."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group bg-white border border-slate-200 rounded-lg overflow-hidden text-left cursor-pointer hover:border-[#1D4ED8] transition-colors"
              >
                <div className="aspect-[4/3] relative bg-slate-100">
                  <SafeImage
                    src={item.mediaUrl}
                    alt={item.title}
                    fallbackTitle={item.mediaType === 'video' ? 'Video Kegiatan' : 'Foto Kegiatan'}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  {item.mediaType === 'video' && (
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="w-11 h-11 rounded-full bg-white/90 text-[#0B1F3A] flex items-center justify-center">
                        <Play className="w-5 h-5 ml-0.5" />
                      </div>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-medium text-[#1D4ED8] truncate">{item.category}</p>
                  <h2 className="mt-1 text-sm font-semibold text-[#0B1F3A] line-clamp-1">
                    {item.title}
                  </h2>
                  {item.eventDate && (
                    <p className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                      {formatDateId(item.eventDate)}
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <LightboxModal
        items={filtered.map((g) => ({
          id: g.id,
          title: g.title,
          caption: g.caption,
          category: g.category,
          eventDate: g.eventDate,
          mediaType: g.mediaType,
          mediaUrl: g.mediaUrl,
          videoEmbedUrl: g.videoEmbedUrl,
        }))}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={setLightboxIdx}
      />
    </div>
  );
}

const ACHIEVEMENT_CATEGORIES = [
  'Semua',
  'Akademik',
  'Nonakademik',
  'Olahraga',
  'Seni',
  'Guru',
  'Sekolah',
];

export function AchievementsPage() {
  const [items, setItems] = useState<AchievementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Semua');

  useEffect(() => {
    apiGet<AchievementItem[]>('/api/public/achievements')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => items.filter((a) => category === 'Semua' || a.category === category),
    [items, category]
  );

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Prestasi' }]}
        kicker="Penghargaan Resmi Terverifikasi"
        title="Prestasi Sekolah dan Peserta Didik"
        description="Hanya menampilkan prestasi akademik, nonakademik, olahraga, seni, guru, dan sekolah yang data serta dokumentasinya telah diverifikasi oleh administrator."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-5 border-b border-slate-200 mb-8">
          {ACHIEVEMENT_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                category === c
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg h-56 animate-pulse" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Trophy className="w-5 h-5" />}
            title="Belum Ada Prestasi Terverifikasi"
            description="Prestasi baru akan tampil pada halaman ini setelah dimasukkan, dilengkapi dokumentasi, dan diberi status terverifikasi oleh administrator."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((a) => {
              const certHref = safeExternalHref(a.certificateUrl);
              return (
                <article
                  key={a.id}
                  className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {a.photoUrl && (
                      <div className="aspect-[16/10]">
                        <SafeImage src={a.photoUrl} alt={a.title} />
                      </div>
                    )}
                    <div className="p-6">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#A17D23]">{a.category}</span>
                        {a.level && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Tingkat {a.level}</span>
                          </>
                        )}
                        {a.achievementDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatDateId(a.achievementDate)}
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="mt-2 font-serif text-lg font-semibold text-[#0B1F3A]">
                        {a.title}
                      </h2>
                      {a.rankOrAward && (
                        <p className="mt-1 text-sm font-semibold text-[#1D4ED8]">
                          {a.rankOrAward}
                        </p>
                      )}
                      <dl className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs text-slate-600">
                        {a.recipientName && (
                          <div>
                            <span className="text-slate-400">Penerima: </span>
                            <span className="font-medium text-slate-800">{a.recipientName}</span>
                          </div>
                        )}
                        {a.eventName && (
                          <div>
                            <span className="text-slate-400">Kegiatan: </span>
                            <span>{a.eventName}</span>
                          </div>
                        )}
                        {a.organizer && (
                          <div>
                            <span className="text-slate-400">Penyelenggara: </span>
                            <span>{a.organizer}</span>
                          </div>
                        )}
                      </dl>
                      {a.description && (
                        <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                          {a.description}
                        </p>
                      )}
                    </div>
                  </div>
                  {certHref && (
                    <div className="px-6 py-3.5 border-t border-slate-100">
                      <a
                        href={certHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Lihat Bukti / Piagam</span>
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

const DOWNLOAD_CATEGORIES = [
  'Semua',
  'Dokumen Sekolah',
  'Kalender Pendidikan',
  'Informasi Akademik',
  'Formulir',
  'Panduan',
  'Dokumen Publik Lainnya',
];

export function DownloadsPage() {
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');

  useEffect(() => {
    apiGet<DownloadItem[]>('/api/public/downloads')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((d) => {
      if (category !== 'Semua' && d.category !== category) return false;
      if (q && !d.title.toLowerCase().includes(q) && !d.description.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [items, category, query]);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Download Center' }]}
        kicker="Pusat Unduhan Resmi"
        title="Download Center"
        description="Dokumen publik sekolah, kalender pendidikan, informasi akademik, formulir, dan panduan resmi SMP Negeri 2 Darmaraja."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 mb-8">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {DOWNLOAD_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  category === c
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari dokumen..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg h-48 animate-pulse" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileDown className="w-5 h-5" />}
            title="Belum Ada Dokumen di Download Center"
            description="Unggah kalender pendidikan, formulir, panduan, dan dokumen publik sekolah melalui Dashboard Administrator."
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {filtered.map((doc) => {
              const href = safeExternalHref(doc.fileUrl);
              return (
                <div
                  key={doc.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#1D4ED8]">{doc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{doc.fileType}</span>
                      {doc.fileSize > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{formatBytes(doc.fileSize)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{doc.downloadCount} unduhan</span>
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-[#0B1F3A]">{doc.title}</h2>
                    {doc.description && (
                      <p className="mt-1 text-sm text-slate-600">{doc.description}</p>
                    )}
                  </div>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => apiSend(`/api/public/track-download/download/${doc.id}`, 'POST').catch(() => {})}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface SearchResults {
  news: NewsItem[];
  announcements: AnnouncementItem[];
  documents: LearningDocument[];
  teachingMaterials: TeachingMaterial[];
  learningMedia: LearningMedia[];
  downloads: DownloadItem[];
  teachers: Teacher[];
  workPrograms: WorkProgram[];
  extracurriculars: Extracurricular[];
  assessments: AssessmentItem[];
}

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const qParam = params.get('q') || '';
  const [input, setInput] = useState(qParam);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setInput(qParam);
    if (!qParam.trim()) {
      setResults(null);
      return;
    }
    setLoading(true);
    apiGet<SearchResults>(`/api/public/search?q=${encodeURIComponent(qParam.trim())}`)
      .then(setResults)
      .finally(() => setLoading(false));
  }, [qParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setParams(input.trim() ? { q: input.trim() } : {});
  };

  const totalMatches = results
    ? results.news.length +
      results.announcements.length +
      results.documents.length +
      results.teachingMaterials.length +
      results.learningMedia.length +
      results.downloads.length +
      results.teachers.length +
      results.workPrograms.length +
      results.extracurriculars.length +
      results.assessments.length
    : 0;

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Pencarian' }]}
        kicker="Pencarian Website"
        title="Cari Informasi Sekolah"
        description="Temukan berita, pengumuman, dokumen, bahan ajar, media pembelajaran, data pendidik, program kerja, asesmen, dan ekstrakurikuler."
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <form onSubmit={handleSubmit} className="flex gap-2 mb-8">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Masukkan kata kunci pencarian..."
              className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122C52] rounded-md cursor-pointer"
          >
            Cari
          </button>
        </form>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 animate-pulse h-40" />
        ) : !qParam.trim() ? (
          <p className="text-sm text-slate-500">
            Ketik kata kunci di atas untuk menelusuri seluruh konten publik SMP Negeri 2 Darmaraja.
          </p>
        ) : totalMatches === 0 ? (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title={`Tidak ada hasil untuk "${qParam}"`}
            description="Periksa ejaan kata kunci atau coba istilah yang lebih umum."
            showAdminHint={false}
          />
        ) : (
          <div className="space-y-8">
            <p className="text-sm text-slate-600">
              Ditemukan <strong className="font-mono tabular-nums">{totalMatches}</strong> hasil
              untuk &ldquo;{qParam}&rdquo;.
            </p>

            {results!.news.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-sm font-semibold text-[#0B1F3A] pb-3 border-b border-slate-100">
                  Berita ({results!.news.length})
                </h2>
                <ul className="divide-y divide-slate-100 mt-1">
                  {results!.news.map((n) => (
                    <li key={n.id} className="py-3">
                      <Link to={`/berita/${n.slug}`} className="text-sm font-semibold text-[#1D4ED8] hover:underline">
                        {n.title}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">{n.category} · {formatDateId(n.publishedAt)}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results!.announcements.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-sm font-semibold text-[#0B1F3A] pb-3 border-b border-slate-100">
                  Pengumuman ({results!.announcements.length})
                </h2>
                <ul className="divide-y divide-slate-100 mt-1">
                  {results!.announcements.map((a) => (
                    <li key={a.id} className="py-3">
                      <Link to="/pengumuman" className="text-sm font-semibold text-[#1D4ED8] hover:underline">
                        {a.title}
                      </Link>
                      <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{a.content}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(results!.documents.length > 0 ||
              results!.teachingMaterials.length > 0 ||
              results!.learningMedia.length > 0 ||
              results!.downloads.length > 0) && (
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-sm font-semibold text-[#0B1F3A] pb-3 border-b border-slate-100">
                  Dokumen, Perangkat & Bahan Ajar
                </h2>
                <ul className="divide-y divide-slate-100 mt-1 text-sm">
                  {results!.documents.map((d) => (
                    <li key={`doc-${d.id}`} className="py-3">
                      <Link to="/sumber-belajar?tab=perangkat" className="font-semibold text-[#1D4ED8] hover:underline">
                        {d.title}
                      </Link>
                      <p className="text-xs text-slate-500">Perangkat · {d.docType} · {d.subject}</p>
                    </li>
                  ))}
                  {results!.teachingMaterials.map((m) => (
                    <li key={`mat-${m.id}`} className="py-3">
                      <Link to="/sumber-belajar?tab=bahan" className="font-semibold text-[#1D4ED8] hover:underline">
                        {m.title}
                      </Link>
                      <p className="text-xs text-slate-500">Bahan Ajar · Kelas {m.gradeLevel} · {m.subject}</p>
                    </li>
                  ))}
                  {results!.learningMedia.map((m) => (
                    <li key={`med-${m.id}`} className="py-3">
                      <Link to="/sumber-belajar?tab=media" className="font-semibold text-[#1D4ED8] hover:underline">
                        {m.title}
                      </Link>
                      <p className="text-xs text-slate-500">Media · {m.mediaType} · {m.subject}</p>
                    </li>
                  ))}
                  {results!.downloads.map((d) => (
                    <li key={`dl-${d.id}`} className="py-3">
                      <Link to="/unduhan" className="font-semibold text-[#1D4ED8] hover:underline">
                        {d.title}
                      </Link>
                      <p className="text-xs text-slate-500">Download Center · {d.category}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results!.teachers.length > 0 && (
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-sm font-semibold text-[#0B1F3A] pb-3 border-b border-slate-100">
                  Pendidik ({results!.teachers.length})
                </h2>
                <ul className="divide-y divide-slate-100 mt-1 text-sm">
                  {results!.teachers.map((t) => (
                    <li key={t.id} className="py-3">
                      <Link to="/dapodik/pendidik" className="font-semibold text-[#1D4ED8] hover:underline">
                        {t.fullName}
                      </Link>
                      <p className="text-xs text-slate-500">{t.position} · {t.subject}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(results!.workPrograms.length > 0 ||
              results!.extracurriculars.length > 0 ||
              results!.assessments.length > 0) && (
              <section className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-sm font-semibold text-[#0B1F3A] pb-3 border-b border-slate-100">
                  Kegiatan, Program Kerja & Asesmen
                </h2>
                <ul className="divide-y divide-slate-100 mt-1 text-sm">
                  {results!.workPrograms.map((w) => (
                    <li key={`wp-${w.id}`} className="py-3">
                      <Link to={`/program-kerja/${w.department}`} className="font-semibold text-[#1D4ED8] hover:underline">
                        {w.title}
                      </Link>
                      <p className="text-xs text-slate-500 capitalize">Program Kerja {w.department}</p>
                    </li>
                  ))}
                  {results!.extracurriculars.map((e) => (
                    <li key={`ek-${e.id}`} className="py-3">
                      <Link to={`/ekstrakurikuler/${e.slug}`} className="font-semibold text-[#1D4ED8] hover:underline">
                        {e.name}
                      </Link>
                      <p className="text-xs text-slate-500">Ekstrakurikuler</p>
                    </li>
                  ))}
                  {results!.assessments.map((a) => (
                    <li key={`as-${a.id}`} className="py-3">
                      <Link to="/asesmen" className="font-semibold text-[#1D4ED8] hover:underline">
                        {a.title}
                      </Link>
                      <p className="text-xs text-slate-500">{a.category}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center">
      <p className="font-mono text-sm font-semibold text-[#1D4ED8]">404</p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
        Halaman Tidak Ditemukan
      </h1>
      <p className="mt-3 text-sm text-slate-600 leading-relaxed">
        Tautan yang Anda buka tidak tersedia atau telah dipindahkan. Gunakan menu navigasi atau
        kembali ke halaman utama SMP Negeri 2 Darmaraja.
      </p>
      <div className="mt-8 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122C52] rounded-md"
        >
          <Home className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </Link>
        <Link
          to="/pencarian"
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:border-[#1D4ED8] rounded-md"
        >
          <Search className="w-4 h-4" />
          <span>Cari Halaman</span>
        </Link>
      </div>
    </div>
  );
}
