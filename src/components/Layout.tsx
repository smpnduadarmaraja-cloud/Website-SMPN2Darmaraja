import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ExternalLink,
  Grid2x2,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext.tsx';
import { DEFAULT_LOGO_URL, safeExternalHref } from '../lib/format.ts';

const PROGRAM_ITEMS = [
  { label: 'Kurikulum', to: '/program-kerja/kurikulum', desc: 'Perencanaan dan evaluasi pembelajaran' },
  { label: 'Kesiswaan', to: '/program-kerja/kesiswaan', desc: 'Pembinaan karakter, OSIS, dan prestasi' },
  { label: 'Sarana dan Prasarana', to: '/program-kerja/sarpras', desc: 'Pengelolaan fasilitas dan lingkungan belajar' },
  { label: 'Hubungan Masyarakat', to: '/program-kerja/humas', desc: 'Komunikasi publik dan kemitraan sekolah' },
];

const DAPODIK_ITEMS = [
  { label: 'Pendidik', to: '/dapodik/pendidik', desc: 'Daftar guru dan mata pelajaran' },
  { label: 'Tenaga Kependidikan', to: '/dapodik/tenaga-kependidikan', desc: 'Staf tata usaha dan layanan sekolah' },
  { label: 'Peserta Didik', to: '/dapodik/peserta-didik', desc: 'Statistik dan rombongan belajar (non-PII)' },
];

const QUICK_ACCESS_ITEMS = [
  { label: 'Profil Sekolah Lengkap', to: '/profil' },
  { label: 'Berita & Informasi', to: '/berita' },
  { label: 'Pengumuman Sekolah', to: '/pengumuman' },
  { label: 'Pusat Sumber Belajar', to: '/sumber-belajar' },
  { label: 'Ekstrakurikuler', to: '/ekstrakurikuler' },
  { label: 'Galeri Kegiatan', to: '/galeri' },
  { label: 'Prestasi Terverifikasi', to: '/prestasi' },
  { label: 'Download Center', to: '/unduhan' },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { profile, educationLinks } = useSite();
  const location = useLocation();
  const navigate = useNavigate();

  const [openMenu, setOpenMenu] = useState<'program' | 'dapodik' | 'quick' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/pencarian?q=${encodeURIComponent(q)}` : '/pencarian');
  };

  const logoSrc = profile?.logoUrl || DEFAULT_LOGO_URL;
  const schoolName = profile?.name || 'SMP Negeri 2 Darmaraja';
  const currentYear = new Date().getFullYear();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const verifiedLinks = educationLinks.filter((l) => safeExternalHref(l.url)).slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Header — Clean single-row 3-zone top bar */}
      <header
        ref={navRef}
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand lockup */}
          <Link
            to="/"
            className="flex items-center gap-3 shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
            aria-label="Beranda SMP Negeri 2 Darmaraja"
          >
            <img
              src={logoSrc}
              alt="Logo Resmi SMP Negeri 2 Darmaraja"
              className="w-10 h-10 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="font-semibold text-[15px] sm:text-base tracking-tight text-[#0B1F3A] group-hover:text-[#1D4ED8] transition-colors whitespace-nowrap">
              SMP Negeri 2 Darmaraja
            </span>
          </Link>

          {/* Zone 2: 5 Primary Navigation Items (Section C verbatim) */}
          <nav
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-700"
            aria-label="Navigasi Utama"
          >
            <Link
              to="/"
              className={`py-2 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                isActive('/')
                  ? 'text-[#0B1F3A] border-[#C8A23E] font-semibold'
                  : 'border-transparent hover:text-[#1D4ED8]'
              }`}
            >
              Home
            </Link>

            {/* Dropdown: Program Kerja */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'program' ? null : 'program')}
                aria-expanded={openMenu === 'program'}
                className={`py-2 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  isActive('/program-kerja')
                    ? 'text-[#0B1F3A] border-[#C8A23E] font-semibold'
                    : 'border-transparent hover:text-[#1D4ED8]'
                }`}
              >
                <span>Program Kerja</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openMenu === 'program' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {openMenu === 'program' && (
                <div className="absolute left-0 top-full mt-2 w-72 bg-white border border-slate-200 rounded-lg shadow-lg py-2 z-50">
                  {PROGRAM_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="block px-4 py-2.5 hover:bg-slate-50 transition-colors"
                    >
                      <div className="text-sm font-medium text-[#0B1F3A]">{item.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Dropdown: Dapodik */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'dapodik' ? null : 'dapodik')}
                aria-expanded={openMenu === 'dapodik'}
                className={`py-2 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                  isActive('/dapodik')
                    ? 'text-[#0B1F3A] border-[#C8A23E] font-semibold'
                    : 'border-transparent hover:text-[#1D4ED8]'
                }`}
              >
                <span>Dapodik</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    openMenu === 'dapodik' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {openMenu === 'dapodik' && (
                <div className="absolute left-0 top-full mt-2 w-72 bg-white border border-slate-200 rounded-lg shadow-lg py-2 z-50">
                  {DAPODIK_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="block px-4 py-2.5 hover:bg-slate-50 transition-colors"
                    >
                      <div className="text-sm font-medium text-[#0B1F3A]">{item.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/asesmen"
              className={`py-2 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                isActive('/asesmen')
                  ? 'text-[#0B1F3A] border-[#C8A23E] font-semibold'
                  : 'border-transparent hover:text-[#1D4ED8]'
              }`}
            >
              Asesmen
            </Link>

            <Link
              to="/lokasi"
              className={`py-2 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                isActive('/lokasi')
                  ? 'text-[#0B1F3A] border-[#C8A23E] font-semibold'
                  : 'border-transparent hover:text-[#1D4ED8]'
              }`}
            >
              Lokasi
            </Link>
          </nav>

          {/* Zone 3: Search + Quick Access + Mobile Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cari di website"
              className="w-10 h-10 inline-flex items-center justify-center rounded-md text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'quick' ? null : 'quick')}
                aria-expanded={openMenu === 'quick'}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122C52] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Akses Cepat</span>
              </button>
              {openMenu === 'quick' && (
                <div className="absolute right-0 top-full mt-2 w-60 bg-white border border-slate-200 rounded-lg shadow-lg py-2 z-50">
                  {QUICK_ACCESS_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3A] transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <div className="my-1.5 border-t border-slate-100" />
                  <Link
                    to="/admin"
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1D4ED8] hover:bg-blue-50/70 transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Login Administrator</span>
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden w-11 h-11 inline-flex items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white max-h-[80vh] overflow-y-auto">
            <div className="px-4 py-4 space-y-4">
              <Link
                to="/"
                className="block py-2 text-sm font-semibold text-[#0B1F3A] border-b border-slate-100"
              >
                Home
              </Link>
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1.5">Program Kerja</p>
                <div className="space-y-1 pl-2">
                  {PROGRAM_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="block py-2 text-sm text-slate-700 hover:text-[#1D4ED8]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1.5">Dapodik</p>
                <div className="space-y-1 pl-2">
                  {DAPODIK_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="block py-2 text-sm text-slate-700 hover:text-[#1D4ED8]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="border-t border-slate-100 pt-2 space-y-1">
                <Link to="/asesmen" className="block py-2 text-sm font-medium text-[#0B1F3A]">
                  Asesmen
                </Link>
                <Link to="/lokasi" className="block py-2 text-sm font-medium text-[#0B1F3A]">
                  Lokasi
                </Link>
              </div>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-500 mb-1.5">Akses Cepat</p>
                <div className="grid grid-cols-2 gap-1">
                  {QUICK_ACCESS_ITEMS.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="py-1.5 text-xs text-slate-700 hover:text-[#1D4ED8]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
                <Link
                  to="/admin"
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md"
                >
                  <Lock className="w-4 h-4" />
                  <span>Login Administrator</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Search overlay modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061325]/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-lg shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleSearchSubmit} className="flex items-center px-4 border-b border-slate-200">
              <Search className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari berita, pengumuman, dokumen, bahan ajar, guru, atau kegiatan..."
                className="w-full px-3 py-4 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md shrink-0 cursor-pointer"
              >
                Cari
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Tutup pencarian"
                className="ml-2 p-2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
            <div className="px-4 py-3 bg-slate-50 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <span>Ruang lingkup:</span>
              <span>Berita</span>
              <span aria-hidden="true">·</span>
              <span>Pengumuman</span>
              <span aria-hidden="true">·</span>
              <span>Dokumen & Bahan Ajar</span>
              <span aria-hidden="true">·</span>
              <span>Pendidik</span>
              <span aria-hidden="true">·</span>
              <span>Kegiatan</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Official Footer (Section H verbatim) */}
      <footer className="bg-[#0B1F3A] text-slate-200 border-t border-[#C8A23E]/40 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* School Identity */}
            <div className="lg:col-span-4">
              <div className="flex items-start gap-3.5">
                <img
                  src={logoSrc}
                  alt="Logo Resmi SMP Negeri 2 Darmaraja"
                  className="w-12 h-12 object-contain shrink-0 bg-white/5 p-1 rounded"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight">{schoolName}</h2>
                  <p className="text-xs text-[#DFBE63] mt-0.5">
                    {profile?.educationLevel || 'Sekolah Menengah Pertama'} · {profile?.schoolStatus || 'Negeri'}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate-300 leading-relaxed flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#DFBE63] mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {profile?.address ||
                    'Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Provinsi Jawa Barat.'}
                </span>
              </p>
              <div className="mt-4 space-y-2 text-sm text-slate-300">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#DFBE63] shrink-0" aria-hidden="true" />
                  <span>{profile?.phone || 'Nomor telepon resmi belum diisi administrator'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#DFBE63] shrink-0" aria-hidden="true" />
                  <span>{profile?.email || 'Email resmi belum diisi administrator'}</span>
                </div>
              </div>
            </div>

            {/* Quick Navigation */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-semibold text-white mb-4 pb-2 border-b border-white/10">
                Navigasi Cepat
              </h3>
              <ul className="grid grid-cols-1 gap-2 text-sm text-slate-300">
                <li><Link to="/profil" className="hover:text-[#DFBE63] transition-colors">Profil Sekolah</Link></li>
                <li><Link to="/program-kerja/kurikulum" className="hover:text-[#DFBE63] transition-colors">Program Kerja Kurikulum</Link></li>
                <li><Link to="/dapodik/pendidik" className="hover:text-[#DFBE63] transition-colors">Data Pendidik & Tendik</Link></li>
                <li><Link to="/dapodik/peserta-didik" className="hover:text-[#DFBE63] transition-colors">Statistik Peserta Didik</Link></li>
                <li><Link to="/asesmen" className="hover:text-[#DFBE63] transition-colors">Asesmen Sekolah</Link></li>
                <li><Link to="/sumber-belajar" className="hover:text-[#DFBE63] transition-colors">Pusat Sumber Belajar</Link></li>
                <li><Link to="/unduhan" className="hover:text-[#DFBE63] transition-colors">Download Center</Link></li>
                <li><Link to="/lokasi" className="hover:text-[#DFBE63] transition-colors">Lokasi & Kontak</Link></li>
              </ul>
            </div>

            {/* Official Links */}
            <div className="lg:col-span-3">
              <h3 className="text-sm font-semibold text-white mb-4 pb-2 border-b border-white/10">
                Tautan Lembaga Pendidikan
              </h3>
              <ul className="space-y-2 text-sm text-slate-300">
                {verifiedLinks.length > 0 ? (
                  verifiedLinks.map((link) => {
                    const href = safeExternalHref(link.url)!;
                    return (
                      <li key={link.id}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 hover:text-[#DFBE63] transition-colors"
                        >
                          <span className="truncate">{link.shortLabel || link.name}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-70" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })
                ) : (
                  <li className="text-slate-400 text-xs">
                    Belum ada tautan lembaga terverifikasi.
                  </li>
                )}
              </ul>
            </div>

            {/* Social Media & Portal */}
            <div className="lg:col-span-2">
              <h3 className="text-sm font-semibold text-white mb-4 pb-2 border-b border-white/10">
                Media Sosial Resmi
              </h3>
              <ul className="space-y-2 text-sm text-slate-300">
                {safeExternalHref(profile?.socialFacebook) && (
                  <li>
                    <a href={safeExternalHref(profile?.socialFacebook)!} target="_blank" rel="noopener noreferrer" className="hover:text-[#DFBE63]">
                      Facebook
                    </a>
                  </li>
                )}
                {safeExternalHref(profile?.socialInstagram) && (
                  <li>
                    <a href={safeExternalHref(profile?.socialInstagram)!} target="_blank" rel="noopener noreferrer" className="hover:text-[#DFBE63]">
                      Instagram
                    </a>
                  </li>
                )}
                {safeExternalHref(profile?.socialYoutube) && (
                  <li>
                    <a href={safeExternalHref(profile?.socialYoutube)!} target="_blank" rel="noopener noreferrer" className="hover:text-[#DFBE63]">
                      YouTube
                    </a>
                  </li>
                )}
                {safeExternalHref(profile?.socialTiktok) && (
                  <li>
                    <a href={safeExternalHref(profile?.socialTiktok)!} target="_blank" rel="noopener noreferrer" className="hover:text-[#DFBE63]">
                      TikTok
                    </a>
                  </li>
                )}
                {!safeExternalHref(profile?.socialFacebook) &&
                  !safeExternalHref(profile?.socialInstagram) &&
                  !safeExternalHref(profile?.socialYoutube) &&
                  !safeExternalHref(profile?.socialTiktok) && (
                    <li className="text-xs text-slate-400 leading-relaxed">
                      Tautan media sosial resmi belum ditambahkan administrator.
                    </li>
                  )}
              </ul>
              <div className="mt-6 pt-4 border-t border-white/10">
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-[#DFBE63] transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Dashboard Administrator</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>© {currentYear} SMP Negeri 2 Darmaraja. Hak Cipta Dilindungi.</p>
            <p>
              Integrasi peta tunduk pada{' '}
              <a
                href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-slate-200"
              >
                Ketentuan Layanan Google Maps
              </a>
              .
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
