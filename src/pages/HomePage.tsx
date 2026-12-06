import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Database,
  ExternalLink,
  FileText,
  Film,
  Flag,
  FlaskConical,
  Globe,
  HeartPulse,
  Home,
  Landmark,
  MapPin,
  Megaphone,
  Music,
  Newspaper,
  Shield,
  Trophy,
  UserSquare2,
  Users,
} from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import {
  DEFAULT_LOGO_URL,
  PRIORITY_LABELS,
  formatDateId,
  safeExternalHref,
} from '../lib/format.ts';
import { EmptyState } from '../components/EmptyState.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { LightboxModal } from '../components/LightboxModal.tsx';
import type { HomeData } from '../types.ts';

const NEWS_CATEGORIES = [
  'Semua',
  'Berita Sekolah',
  'Pengumuman',
  'Kegiatan Sekolah',
  'Prestasi',
  'Informasi Pendidikan',
];

const DEFAULT_HERO_SLOTS = [
  {
    key: 'gedung',
    label: 'Slide 01 · Foto Gedung Sekolah',
    note: 'Slot foto utama gedung SMP Negeri 2 Darmaraja — unggah foto resmi melalui Dashboard Administrator.',
  },
  {
    key: 'lingkungan',
    label: 'Slide 02 · Foto Lingkungan Sekolah',
    note: 'Slot foto lingkungan dan halaman belajar sekolah — unggah foto resmi melalui Dashboard Administrator.',
  },
  {
    key: 'kegiatan',
    label: 'Slide 03 · Foto Kegiatan Sekolah',
    note: 'Slot dokumentasi kegiatan pembelajaran dan kesiswaan — unggah foto resmi melalui Dashboard Administrator.',
  },
];

function getLinkIcon(iconName: string) {
  switch (iconName) {
    case 'landmark':
      return <Landmark className="w-5 h-5" />;
    case 'building':
      return <Building2 className="w-5 h-5" />;
    case 'shield':
      return <Shield className="w-5 h-5" />;
    case 'database':
      return <Database className="w-5 h-5" />;
    case 'home':
      return <Home className="w-5 h-5" />;
    case 'book-open':
      return <BookOpen className="w-5 h-5" />;
    case 'award':
      return <Award className="w-5 h-5" />;
    case 'bar-chart':
      return <BarChart3 className="w-5 h-5" />;
    case 'users':
      return <Users className="w-5 h-5" />;
    default:
      return <Globe className="w-5 h-5" />;
  }
}

function getEkskulIcon(slug: string, name: string) {
  const key = `${slug} ${name}`.toLowerCase();
  if (key.includes('pramuka')) return <Compass className="w-6 h-6" />;
  if (key.includes('paskib')) return <Flag className="w-6 h-6" />;
  if (key.includes('uks') || key.includes('kesehatan')) return <HeartPulse className="w-6 h-6" />;
  if (key.includes('olahraga')) return <Trophy className="w-6 h-6" />;
  if (key.includes('seni') || key.includes('tari') || key.includes('musik')) return <Music className="w-6 h-6" />;
  if (key.includes('kir') || key.includes('ilmiah')) return <FlaskConical className="w-6 h-6" />;
  return <Award className="w-6 h-6" />;
}

export function HomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [newsCategory, setNewsCategory] = useState('Semua');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    apiGet<HomeData>('/api/public/home')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Gagal memuat beranda.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const slidesCount =
    data?.heroSlides && data.heroSlides.length > 0
      ? data.heroSlides.length
      : DEFAULT_HERO_SLOTS.length;

  useEffect(() => {
    const ms = Math.max(3000, Number(data?.settings?.hero_autoplay_ms) || 6000);
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slidesCount);
    }, ms);
    return () => window.clearInterval(timer);
  }, [slidesCount, data?.settings?.hero_autoplay_ms]);

  const profile = data?.profile;
  const leadership = data?.leadership;
  const stats = data?.stats;
  const logoSrc = profile?.logoUrl || DEFAULT_LOGO_URL;
  const hasRealHeroSlides = Boolean(data?.heroSlides && data.heroSlides.length > 0);
  const activeRealSlide = hasRealHeroSlides ? data!.heroSlides[slideIdx % data!.heroSlides.length] : null;
  const activeDefaultSlot = DEFAULT_HERO_SLOTS[slideIdx % DEFAULT_HERO_SLOTS.length];

  const filteredNews = (data?.latestNews || []).filter(
    (item) => newsCategory === 'Semua' || item.category === newsCategory
  );
  const leadNews = filteredNews[0] || null;
  const secondaryNews = filteredNews.slice(1, 5);

  const urgentAnnouncements = (data?.latestAnnouncements || []).filter(
    (a) => a.priority === 'mendesak' || a.priority === 'penting' || a.isPinned
  );

  return (
    <div>
      {/* 1. Urgent / Important Announcement Bar (only when published items exist) */}
      {data?.settings?.announcement_ticker_enabled !== 'false' &&
        urgentAnnouncements.length > 0 && (
          <div className="bg-[#F8F1DA] border-b border-[#C8A23E]/40 text-[#0B1F3A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <Megaphone className="w-4 h-4 text-[#A17D23] shrink-0" aria-hidden="true" />
                <span className="font-semibold shrink-0">
                  {PRIORITY_LABELS[urgentAnnouncements[0].priority]?.label || 'Pengumuman'}:
                </span>
                <span className="truncate text-slate-800">{urgentAnnouncements[0].title}</span>
              </div>
              <Link
                to="/pengumuman"
                className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] whitespace-nowrap shrink-0"
              >
                Lihat Semua Pengumuman
              </Link>
            </div>
          </div>
        )}

      {/* 2. Full-Width Hero Slideshow Section */}
      <section className="relative bg-[#0B1F3A] text-white overflow-hidden">
        {hasRealHeroSlides && activeRealSlide?.mediaUrl ? (
          <>
            <img
              src={activeRealSlide.mediaUrl}
              alt={activeRealSlide.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#061325]/92 via-[#0B1F3A]/78 to-[#0B1F3A]/45" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#061325] via-[#0B1F3A] to-[#122C52] hero-architectural-grid">
            {/* Subtle architectural framing lines */}
            <svg
              aria-hidden="true"
              className="absolute right-0 top-0 h-full w-1/2 opacity-[0.07] text-[#DFBE63]"
              viewBox="0 0 600 500"
              fill="none"
            >
              <circle cx="440" cy="250" r="220" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="440" cy="250" r="155" stroke="currentColor" strokeWidth="1" />
              <line x1="80" y1="0" x2="600" y2="500" stroke="currentColor" strokeWidth="0.8" />
              <line x1="220" y1="0" x2="220" y2="500" stroke="currentColor" strokeWidth="0.6" />
            </svg>
          </div>
        )}

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-8">
              <p className="text-xs sm:text-sm font-medium tracking-wider text-[#DFBE63]">
                {profile?.heroTitle || 'SELAMAT DATANG DI WEBSITE RESMI'}
              </p>
              <h1 className="mt-3 font-serif text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.12] text-white max-w-3xl">
                {profile?.heroSubtitle || 'SMP NEGERI 2 DARMARAJA'}
              </h1>
              <p className="mt-5 font-serif italic text-lg sm:text-xl text-slate-200 max-w-2xl leading-relaxed">
                &ldquo;
                {profile?.heroTagline ||
                  'Berkarakter, Berprestasi, dan Berwawasan Lingkungan'}
                &rdquo;
              </p>
              {!profile?.heroTaglineConfirmed &&
                data?.settings?.show_hero_tagline_notice !== 'false' && (
                  <p className="mt-1.5 text-xs text-slate-400">
                    Catatan: Kalimat semboyan awal dapat diubah dan dikonfirmasi administrator
                    sebelum ditetapkan sebagai slogan resmi sekolah.
                  </p>
                )}

              <p className="mt-5 flex items-start gap-2 text-sm text-slate-300 max-w-xl">
                <MapPin className="w-4 h-4 text-[#DFBE63] mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {profile?.address ||
                    'Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Provinsi Jawa Barat'}
                </span>
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/profil"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B1F3A] bg-[#DFBE63] hover:bg-[#C8A23E] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Profil Sekolah</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/program-kerja/kurikulum"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Program Sekolah</span>
                </Link>
                <Link
                  to="/berita"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Informasi Terbaru</span>
                </Link>
              </div>
            </div>

            {/* Right visual anchor: Official Crest & Slide Frame */}
            <div className="lg:col-span-4 flex flex-col items-center lg:items-end">
              <div className="w-full max-w-sm border border-white/15 bg-[#061325]/55 backdrop-blur-xs rounded-lg p-7 text-center">
                <img
                  src={logoSrc}
                  alt="Logo Resmi SMP Negeri 2 Darmaraja"
                  className="w-28 h-28 sm:w-32 sm:h-32 object-contain mx-auto drop-shadow-md"
                  referrerPolicy="no-referrer"
                />
                <div className="mt-5 pt-4 border-t border-white/15">
                  <p className="text-xs font-medium text-[#DFBE63]">
                    {hasRealHeroSlides && activeRealSlide
                      ? activeRealSlide.category
                      : activeDefaultSlot.label}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                    {hasRealHeroSlides && activeRealSlide
                      ? activeRealSlide.caption || activeRealSlide.title
                      : activeDefaultSlot.note}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Slideshow Controls */}
          <div className="mt-12 pt-5 border-t border-white/15 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {Array.from({ length: slidesCount }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Pilih slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx % slidesCount
                      ? 'w-8 bg-[#DFBE63]'
                      : 'w-2.5 bg-white/30 hover:bg-white/55'
                  }`}
                />
              ))}
              <span className="ml-2 text-xs font-mono tabular-nums text-slate-300">
                {String((slideIdx % slidesCount) + 1).padStart(2, '0')} /{' '}
                {String(slidesCount).padStart(2, '0')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev - 1 + slidesCount) % slidesCount)}
                aria-label="Slide sebelumnya"
                className="w-9 h-9 rounded-md border border-white/25 hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((prev) => (prev + 1) % slidesCount)}
                aria-label="Slide berikutnya"
                className="w-9 h-9 rounded-md border border-white/25 hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Operational Utility Strip — Real counts from PostgreSQL */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="pt-2 sm:pt-0 sm:px-4 first:sm:pl-0">
              <p className="text-xs text-slate-500">Status & Jenjang</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0B1F3A]">
                {profile?.schoolStatus || 'Negeri'} · SMP
              </p>
            </div>
            <div className="pt-2 sm:pt-0 sm:px-4">
              <p className="text-xs text-slate-500">Tahun Pelajaran Aktif</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0B1F3A] font-mono tabular-nums">
                {data?.settings?.academic_year_active || 'Belum ditetapkan'}
              </p>
            </div>
            <div className="pt-2 sm:pt-0 sm:px-4">
              <p className="text-xs text-slate-500">NPSN / Akreditasi</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0B1F3A] font-mono tabular-nums">
                {profile?.npsn || 'Belum diisi'} / {profile?.accreditation || '—'}
              </p>
            </div>
            <div className="pt-2 sm:pt-0 sm:px-4">
              <p className="text-xs text-slate-500">Wilayah Administrasi</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0B1F3A]">
                Darmaraja, Kab. Sumedang
              </p>
            </div>
          </div>
        </div>
      </section>

      {error && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          <div className="border border-red-200 bg-red-50 text-red-900 rounded-lg px-5 py-4 text-sm">
            {error}
          </div>
        </div>
      )}

      {/* 3. Sambutan Kepala Sekolah & 4. Profil Singkat Sekolah */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Sambutan Kepala Sekolah */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
                Sambutan Pimpinan
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
                {leadership?.greetingTitle || 'Sambutan Kepala Sekolah'}
              </h2>
              <div className="mt-4 h-px bg-slate-200" />

              {loading ? (
                <div className="mt-6 space-y-3 animate-pulse">
                  <div className="h-4 bg-slate-100 rounded w-3/4" />
                  <div className="h-4 bg-slate-100 rounded w-full" />
                  <div className="h-4 bg-slate-100 rounded w-5/6" />
                </div>
              ) : leadership ? (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                  <div className="sm:col-span-4">
                    <div className="aspect-[3/4] rounded-md overflow-hidden border border-slate-200 bg-slate-50">
                      <SafeImage
                        src={leadership.photoUrl}
                        alt={`Foto ${leadership.fullName}`}
                        fallbackTitle="Foto Kepala Sekolah"
                        fallbackSubtitle="Belum diunggah"
                      />
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-semibold text-[#0B1F3A]">{leadership.fullName}</p>
                      <p className="text-xs text-slate-600">{leadership.position}</p>
                      {leadership.nip && (
                        <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                          NIP. {leadership.nip}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-8">
                    <div className="font-serif text-[15px] text-slate-700 leading-[1.85] whitespace-pre-line">
                      {leadership.greetingText || 'Teks sambutan belum ditambahkan.'}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                  <div className="sm:col-span-4 aspect-[3/4] rounded-md border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center p-4 text-center">
                    <UserSquare2 className="w-8 h-8 text-slate-400 mb-2" aria-hidden="true" />
                    <span className="text-xs font-medium text-slate-600">
                      Foto Kepala Sekolah
                    </span>
                    <span className="text-[11px] text-slate-500 mt-1">
                      Menunggu unggahan admin
                    </span>
                  </div>
                  <div className="sm:col-span-8">
                    <p className="text-sm font-semibold text-[#0B1F3A]">
                      Data Kepala Sekolah Belum Dimasukkan
                    </p>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      Sesuai prinsip integritas data sekolah, nama kepala sekolah, foto resmi,
                      jabatan, dan teks sambutan tidak dikarang. Administrator dapat menambahkan dan
                      mempublikasikan sambutan resmi melalui halaman Dashboard Administrator.
                    </p>
                    <Link
                      to="/admin"
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                    >
                      <span>Isi Sambutan di Administrator</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Profil Singkat Sekolah */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-7 sm:p-9 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
                Identitas Lembaga
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
                Profil Singkat Sekolah
              </h2>
              <div className="mt-4 h-px bg-slate-200" />

              <dl className="mt-5 divide-y divide-slate-100 text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">Nama Sekolah</dt>
                  <dd className="font-medium text-[#0B1F3A] text-right">
                    {profile?.name || 'SMP NEGERI 2 DARMARAJA'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">NPSN</dt>
                  <dd className="font-mono tabular-nums text-slate-800 text-right">
                    {profile?.npsn || 'Belum diisi'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">Akreditasi</dt>
                  <dd className="text-slate-800 text-right">
                    {profile?.accreditation || 'Belum diisi'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500 shrink-0">Alamat</dt>
                  <dd className="text-slate-800 text-right">
                    Jl. Pataruman, Ds. Neglasari, Kec. Darmaraja, Kab. Sumedang, Jawa Barat
                  </dd>
                </div>
              </dl>

              <div className="mt-5 pt-4 border-t border-slate-200 space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#0B1F3A]">Sejarah Singkat</h3>
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {profile?.history || 'Informasi sejarah sekolah belum diisi oleh administrator.'}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#0B1F3A]">Visi & Misi</h3>
                  <p className="mt-1 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {profile?.vision || 'Visi, misi, dan tujuan resmi sekolah belum diisi oleh administrator.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 pt-4 border-t border-slate-100">
              <Link
                to="/profil"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122C52] rounded-md transition-colors whitespace-nowrap"
              >
                <span>Selengkapnya</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Informasi, Berita Terbaru & Pengumuman */}
      <section className="bg-white border-y border-slate-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
                Publikasi Resmi
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
                Informasi dan Berita Terbaru
              </h2>
            </div>
            <Link
              to="/berita"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] whitespace-nowrap"
            >
              <span>Arsip Berita</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Interactive Filter Controls */}
          <div className="mt-6 flex items-center gap-1.5 overflow-x-auto pb-2" role="tablist" aria-label="Filter kategori berita">
            {NEWS_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={newsCategory === cat}
                onClick={() => setNewsCategory(cat)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  newsCategory === cat
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Berita Column */}
            <div className="lg:col-span-8">
              {filteredNews.length === 0 ? (
                <EmptyState
                  icon={<Newspaper className="w-5 h-5" />}
                  title="Belum Ada Berita Dipublikasikan"
                  description={
                    newsCategory === 'Semua'
                      ? 'Berita sekolah, laporan kegiatan, prestasi, dan informasi pendidikan akan tampil di sini setelah dipublikasikan oleh administrator.'
                      : `Belum ada berita yang dipublikasikan pada kategori "${newsCategory}".`
                  }
                />
              ) : (
                <div className="space-y-8">
                  {/* Lead Story */}
                  {leadNews && (
                    <article className="border border-slate-200 rounded-lg overflow-hidden bg-white grid grid-cols-1 md:grid-cols-12">
                      <div className="md:col-span-5 aspect-[4/3] md:aspect-auto">
                        <SafeImage
                          src={leadNews.coverImageUrl}
                          alt={leadNews.title}
                          fallbackTitle={leadNews.category}
                        />
                      </div>
                      <div className="md:col-span-7 p-6 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-[#1D4ED8]">{leadNews.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatDateId(leadNews.publishedAt || leadNews.createdAt)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{leadNews.authorName || 'Administrator'}</span>
                          </div>
                          <h3 className="mt-2.5 font-serif text-xl sm:text-2xl font-semibold text-[#0B1F3A] leading-snug">
                            <Link to={`/berita/${leadNews.slug}`} className="hover:text-[#1D4ED8] transition-colors">
                              {leadNews.title}
                            </Link>
                          </h3>
                          {leadNews.summary && (
                            <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-3">
                              {leadNews.summary}
                            </p>
                          )}
                        </div>
                        <div className="mt-5">
                          <Link
                            to={`/berita/${leadNews.slug}`}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                          >
                            <span>Baca Selengkapnya</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  )}

                  {/* Secondary Stories */}
                  {secondaryNews.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {secondaryNews.map((item) => (
                        <article
                          key={item.id}
                          className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col"
                        >
                          <div className="aspect-[16/10]">
                            <SafeImage
                              src={item.coverImageUrl}
                              alt={item.title}
                              fallbackTitle={item.category}
                            />
                          </div>
                          <div className="p-5 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span className="font-medium text-[#1D4ED8]">{item.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatDateId(item.publishedAt || item.createdAt)}
                                </span>
                              </div>
                              <h3 className="mt-2 text-base font-semibold text-[#0B1F3A] leading-snug line-clamp-2">
                                <Link to={`/berita/${item.slug}`} className="hover:text-[#1D4ED8]">
                                  {item.title}
                                </Link>
                              </h3>
                              {item.summary && (
                                <p className="mt-2 text-sm text-slate-600 line-clamp-2">
                                  {item.summary}
                                </p>
                              )}
                            </div>
                            <Link
                              to={`/berita/${item.slug}`}
                              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                            >
                              <span>Baca Selengkapnya</span>
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Pengumuman Sidebar */}
            <aside className="lg:col-span-4">
              <div className="border border-slate-200 rounded-lg bg-[#F8FAFC] p-6 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <h3 className="text-base font-semibold text-[#0B1F3A]">Pengumuman Sekolah</h3>
                    <Link
                      to="/pengumuman"
                      className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                    >
                      Semua
                    </Link>
                  </div>

                  {(data?.latestAnnouncements || []).length === 0 ? (
                    <div className="py-10 text-center">
                      <Megaphone className="w-7 h-7 text-slate-400 mx-auto mb-2.5" aria-hidden="true" />
                      <p className="text-sm font-medium text-slate-700">Belum ada pengumuman</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Pengumuman umum, penting, dan mendesak akan ditampilkan di sini.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-200 mt-2">
                      {data!.latestAnnouncements.map((ann) => {
                        const p = PRIORITY_LABELS[ann.priority] || PRIORITY_LABELS.umum;
                        return (
                          <li key={ann.id} className="py-4">
                            <div className="flex items-center gap-2 text-xs">
                              <span className={`font-semibold ${p.textClass}`}>{p.label}</span>
                              <span className="text-slate-400" aria-hidden="true">·</span>
                              <span className="text-slate-500 font-mono tabular-nums">
                                {formatDateId(ann.publishedAt || ann.createdAt)}
                              </span>
                            </div>
                            <Link
                              to="/pengumuman"
                              className="mt-1 block text-sm font-semibold text-[#0B1F3A] hover:text-[#1D4ED8] leading-snug"
                            >
                              {ann.title}
                            </Link>
                            {ann.content && (
                              <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                                {ann.content}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200">
                  <Link
                    to="/unduhan"
                    className="w-full inline-flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-md transition-colors"
                  >
                    <span>Buka Download Center</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 6. PUSAT SUMBER BELAJAR DIGITAL */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
              Layanan Pembelajaran
            </p>
            <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
              Pusat Sumber Belajar Digital
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Repositori terstruktur perangkat pembelajaran guru, bahan ajar kelas VII–IX, serta
              media pembelajaran interaktif yang dikelola langsung oleh administrator dan pendidik
              berwenang.
            </p>
          </div>
          <Link
            to="/sumber-belajar"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] whitespace-nowrap"
          >
            <span>Buka Semua Sumber Belajar</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* A. Perangkat Pembelajaran */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-md bg-[#0B1F3A] text-[#DFBE63] flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {stats?.learningDocuments ?? 0} dokumen
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#0B1F3A]">
                A. Perangkat Pembelajaran
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Capaian Pembelajaran (CP), Alur Tujuan Pembelajaran (ATP), KKTP, Program Tahunan,
                Program Semester, Modul Ajar, dan rencana pembelajaran lainnya.
              </p>

              {(data?.learningPreview.documents.length || 0) > 0 && (
                <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                  {data!.learningPreview.documents.map((doc) => (
                    <li key={doc.id} className="truncate">
                      <span className="font-medium text-[#1D4ED8]">{doc.docType}</span> · {doc.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link
              to="/sumber-belajar?tab=perangkat"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
            >
              <span>Akses Perangkat</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* B. Bahan Ajar */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-md bg-[#1D4ED8] text-white flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {stats?.teachingMaterials ?? 0} file
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#0B1F3A]">B. Bahan Ajar</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Materi pembelajaran terkelompok menurut mata pelajaran, Kelas VII, VIII, IX, dan
                semester. Mendukung format PDF, DOCX, PPTX, dan XLSX.
              </p>

              {(data?.learningPreview.materials.length || 0) > 0 && (
                <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                  {data!.learningPreview.materials.map((mat) => (
                    <li key={mat.id} className="truncate">
                      <span className="font-medium text-[#1D4ED8]">Kls {mat.gradeLevel}</span> ·{' '}
                      {mat.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link
              to="/sumber-belajar?tab=bahan"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
            >
              <span>Akses Bahan Ajar</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* C. Media Pembelajaran */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-md bg-[#0B1F3A] text-white flex items-center justify-center">
                  <Film className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {stats?.learningMedia ?? 0} media
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#0B1F3A]">C. Media Pembelajaran</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Video pembelajaran, presentasi, gambar edukasi, infografis, audio pembelajaran,
                serta tautan sumber belajar interaktif yang diverifikasi.
              </p>

              {(data?.learningPreview.media.length || 0) > 0 && (
                <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                  {data!.learningPreview.media.map((med) => (
                    <li key={med.id} className="truncate">
                      <span className="font-medium text-[#1D4ED8]">{med.mediaType}</span> ·{' '}
                      {med.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link
              to="/sumber-belajar?tab=media"
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
            >
              <span>Akses Media</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. EKSTRAKURIKULER */}
      <section className="bg-white border-y border-slate-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
                Pengembangan Diri & Bakat
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
                Kegiatan Ekstrakurikuler SMP Negeri 2 Darmaraja
              </h2>
              <p className="mt-2 text-xs text-slate-500">
                Kategori awal ekstrakurikuler yang dapat diaktifkan, dinonaktifkan, ditambah, atau
                diperbarui oleh administrator sesuai kondisi nyata sekolah.
              </p>
            </div>
            <Link
              to="/ekstrakurikuler"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] whitespace-nowrap"
            >
              <span>Semua Ekstrakurikuler</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(data?.extracurriculars || []).map((ekskul) => (
              <Link
                key={ekskul.id}
                to={`/ekstrakurikuler/${ekskul.slug}`}
                className="group border border-slate-200 rounded-lg overflow-hidden bg-white hover:border-[#1D4ED8] transition-colors flex flex-col"
              >
                <div className="aspect-[16/9] bg-[#0B1F3A] relative overflow-hidden">
                  {ekskul.coverImageUrl ? (
                    <SafeImage
                      src={ekskul.coverImageUrl}
                      alt={ekskul.name}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0B1F3A] to-[#1B3D6E] text-white/90 px-4 text-center hero-architectural-grid">
                      <div className="w-12 h-12 rounded-lg bg-white/10 text-[#DFBE63] flex items-center justify-center mb-2.5">
                        {getEkskulIcon(ekskul.slug, ekskul.name)}
                      </div>
                      <span className="text-[11px] text-slate-300">
                        Foto kegiatan belum diunggah
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-base font-semibold text-[#0B1F3A] group-hover:text-[#1D4ED8] transition-colors">
                      {ekskul.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {ekskul.description ||
                        'Deskripsi kegiatan, jadwal latihan, dan pembina dapat dilengkapi melalui halaman administrator.'}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span className="truncate">
                      {ekskul.schedule || 'Jadwal belum diisi'}
                    </span>
                    <span className="font-semibold text-[#1D4ED8] shrink-0 ml-2">Detail</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Galeri Kegiatan Sekolah & 9. Prestasi Terverifikasi */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-20">
        {/* Galeri */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
                Dokumentasi Visual
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
                Galeri Kegiatan Sekolah
              </h2>
            </div>
            <Link
              to="/galeri"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] whitespace-nowrap"
            >
              <span>Lihat Galeri Lengkap</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8">
            {(data?.gallery || []).length === 0 ? (
              <EmptyState
                icon={<Camera className="w-5 h-5" />}
                title="Galeri Dokumentasi Masih Kosong"
                description="Foto dan video kegiatan pembelajaran, upacara, ekstrakurikuler, keagamaan, lomba, dan kerja sama sekolah akan tampil dalam grid lightbox setelah diunggah administrator."
              />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {data!.gallery.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxIdx(idx)}
                    className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <SafeImage
                      src={item.mediaUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-3">
                      <p className="text-xs font-semibold text-white line-clamp-1">{item.title}</p>
                      <p className="text-[11px] text-slate-200 line-clamp-1">{item.category}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Prestasi Terverifikasi */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
                Penghargaan Terverifikasi
              </p>
              <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
                Prestasi Sekolah dan Peserta Didik
              </h2>
            </div>
            <Link
              to="/prestasi"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] whitespace-nowrap"
            >
              <span>Daftar Prestasi</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8">
            {(data?.achievements || []).length === 0 ? (
              <EmptyState
                icon={<Trophy className="w-5 h-5" />}
                title="Belum Ada Data Prestasi Terverifikasi"
                description="Prestasi akademik, nonakademik, olahraga, seni, guru, dan sekolah hanya ditampilkan di halaman publik apabila data serta dokumentasi telah dimasukkan dan diverifikasi oleh administrator."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {data!.achievements.map((ach) => (
                  <article
                    key={ach.id}
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col"
                  >
                    {ach.photoUrl && (
                      <div className="aspect-[16/10]">
                        <SafeImage src={ach.photoUrl} alt={ach.title} />
                      </div>
                    )}
                    <div className="p-5 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#A17D23]">{ach.category}</span>
                        {ach.level && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{ach.level}</span>
                          </>
                        )}
                        {ach.achievementDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatDateId(ach.achievementDate)}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-[#0B1F3A]">{ach.title}</h3>
                      {ach.rankOrAward && (
                        <p className="mt-1 text-sm font-medium text-[#1D4ED8]">{ach.rankOrAward}</p>
                      )}
                      {ach.recipientName && (
                        <p className="mt-2 text-xs text-slate-600">
                          Penerima: {ach.recipientName}
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 10. TAUTAN PENDIDIKAN DAN LAYANAN RESMI */}
      <section className="bg-white border-y border-slate-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
              Direktori Resmi
            </p>
            <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#0B1F3A]">
              Tautan Pendidikan dan Layanan Resmi
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Hanya tautan resmi lembaga pendidikan yang telah diverifikasi yang dapat diklik.
              Administrator dapat menambah, mengubah, mengurutkan, atau memperbarui URL kapan saja.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(data?.educationLinks || []).map((link) => {
              const href = safeExternalHref(link.url);
              if (href) {
                return (
                  <a
                    key={link.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group border border-slate-200 hover:border-[#1D4ED8] rounded-lg p-5 bg-[#F8FAFC] hover:bg-white transition-colors flex items-start gap-4"
                  >
                    <div className="w-10 h-10 rounded-md bg-[#0B1F3A] text-[#DFBE63] flex items-center justify-center shrink-0">
                      {getLinkIcon(link.iconName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#0B1F3A] group-hover:text-[#1D4ED8] leading-snug">
                          {link.name}
                        </h3>
                        <ExternalLink
                          className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      </div>
                      {link.description && (
                        <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                          {link.description}
                        </p>
                      )}
                      <p className="mt-2 text-[11px] font-mono text-slate-500 truncate">{href}</p>
                    </div>
                  </a>
                );
              }
              return (
                <div
                  key={link.id}
                  className="border border-dashed border-slate-300 rounded-lg p-5 bg-slate-50/70 flex items-start gap-4"
                >
                  <div className="w-10 h-10 rounded-md bg-slate-200 text-slate-500 flex items-center justify-center shrink-0">
                    {getLinkIcon(link.iconName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-slate-700 leading-snug">
                      {link.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {link.description || 'Alamat URL resmi belum dikonfirmasi administrator.'}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-amber-800">
                      Menunggu tautan resmi dari administrator
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. Statistik Website (Nyata dari PostgreSQL) */}
      {data?.settings?.show_visitor_stats !== 'false' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
          <div className="bg-[#0B1F3A] text-white rounded-lg border border-[#C8A23E]/30 p-7 sm:p-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-6 border-b border-white/15">
              <div>
                <p className="text-xs font-medium text-[#DFBE63]">Pencatatan Sistem</p>
                <h2 className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-white">
                  Statistik Website Sekolah
                </h2>
              </div>
              <p className="text-xs text-slate-300">
                Dihitung langsung dari basis data dan pencatatan kunjungan nyata.
              </p>
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
              <div>
                <p className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-white">
                  {stats?.news ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-300">Berita Terbit</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-white">
                  {stats?.documents ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-300">Dokumen & Perangkat</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-white">
                  {stats?.teachingMaterials ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-300">Bahan Ajar</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-white">
                  {stats?.gallery ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-300">Galeri Kegiatan</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-[#DFBE63]">
                  {stats?.totalUniqueVisitors ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Pengunjung Unik ·{' '}
                  <span className="font-mono tabular-nums">{stats?.totalPageViews ?? 0}</span> tayang
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Lightbox Modal for Gallery Preview */}
      <LightboxModal
        items={(data?.gallery || []).map((g) => ({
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
