import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  BookOpen,
  Building2,
  Camera,
  ClipboardCheck,
  ClipboardList,
  DatabaseBackup,
  ExternalLink,
  FileDown,
  FileText,
  Film,
  FolderOpen,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  Newspaper,
  Palette,
  Plus,
  Shield,
  Trash2,
  Trophy,
  UserCheck,
  UserSquare2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useSite } from '../../context/SiteContext.tsx';
import { apiGet, apiSend } from '../../lib/api.ts';
import { DEFAULT_LOGO_URL, ROLE_LABELS, formatDateId } from '../../lib/format.ts';
import { FileUploadField, GenericCrudManager } from './AdminHelpers.tsx';
import {
  BackupView,
  MediaFilesManager,
  ProfileSettingsEditor,
  UsersRolesManager,
  WebsiteAppearanceView,
} from './ProfileSettingsViews.tsx';
import type { PublicStats } from '../../types.ts';

type AdminTab =
  | 'overview'
  | 'identity'
  | 'profile_page'
  | 'leadership'
  | 'teachers'
  | 'staff'
  | 'students_summary'
  | 'class_groups'
  | 'work_programs'
  | 'news'
  | 'announcements'
  | 'assessments'
  | 'learning_docs'
  | 'teaching_materials'
  | 'learning_media'
  | 'extracurriculars'
  | 'gallery'
  | 'achievements'
  | 'education_links'
  | 'downloads'
  | 'contact_map'
  | 'appearance'
  | 'files'
  | 'users'
  | 'backup';

function EkskulGallerySubManager({
  ekskul,
  getToken,
  onReload,
}: {
  ekskul: any;
  getToken: () => Promise<string | null>;
  onReload: () => void;
}) {
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const items = ekskul.gallery || [];

  const add = async () => {
    if (!mediaUrl.trim()) return;
    setBusy(true);
    try {
      const token = await getToken();
      await apiSend(
        `/api/admin/extracurriculars/${ekskul.id}/gallery`,
        'POST',
        { title: title || ekskul.name, mediaUrl, mediaType: 'photo' },
        token
      );
      setTitle('');
      setMediaUrl('');
      onReload();
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: number) => {
    const token = await getToken();
    await apiSend(`/api/admin/extracurricular-gallery/${id}`, 'DELETE', undefined, token);
    onReload();
  };

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-[#0B1F3A]">
        Galeri Dokumentasi {ekskul.name} ({items.length})
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Judul foto dokumentasi"
          className="px-3 py-2 text-xs border border-slate-300 rounded-md"
        />
        <button
          type="button"
          onClick={add}
          disabled={busy || !mediaUrl}
          className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah ke Galeri Ekskul</span>
        </button>
      </div>
      <FileUploadField
        label="Foto Dokumentasi"
        value={mediaUrl}
        onChange={(url) => setMediaUrl(url)}
        getToken={getToken}
        accept="image/*"
        category="galeri"
        isImage
      />
      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 pt-2">
          {items.map((g: any) => (
            <div key={g.id} className="relative border border-slate-200 rounded overflow-hidden">
              <img src={g.mediaUrl} alt={g.title} className="w-full h-16 object-cover" />
              <button
                type="button"
                onClick={() => remove(g.id)}
                className="absolute top-1 right-1 p-1 bg-red-700 text-white rounded cursor-pointer"
                title="Hapus foto"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminLoginScreen() {
  const { loginWithGoogle, loginLocal, loading, authError, clearError } = useAuth();
  const { profile } = useSite();
  const [showLocal, setShowLocal] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loginLocal(email, password);
    } catch {
      // handled in context
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1F3A] hero-architectural-grid flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-lg border border-slate-200 shadow-2xl p-8">
        <div className="text-center">
          <img
            src={profile?.logoUrl || DEFAULT_LOGO_URL}
            alt="Logo SMP Negeri 2 Darmaraja"
            className="w-16 h-16 object-contain mx-auto"
          />
          <p className="mt-4 text-xs font-semibold text-[#1D4ED8] tracking-wide">
            Portal Internal Terlindungi
          </p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#0B1F3A]">
            Administrator Website
          </h1>
          <p className="mt-1 text-xs text-slate-500">SMP Negeri 2 Darmaraja · Kab. Sumedang</p>
        </div>

        {authError && (
          <div className="mt-5 p-3.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-900 leading-relaxed flex items-start justify-between gap-2">
            <span>{authError}</span>
            <button type="button" onClick={clearError} className="cursor-pointer shrink-0">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="mt-6 space-y-4">
          <button
            type="button"
            onClick={loginWithGoogle}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122C52] rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            <Lock className="w-4 h-4 text-[#DFBE63]" />
            <span>{loading ? 'Memverifikasi...' : 'Masuk dengan Akun Google Resmi'}</span>
          </button>

          <p className="text-[11px] text-slate-500 text-center leading-relaxed">
            Hanya akun email resmi sekolah dan pengguna yang diberi hak akses oleh Super Admin yang
            dapat mengelola konten website.
          </p>

          <div className="pt-3 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={() => setShowLocal(!showLocal)}
              className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              {showLocal ? 'Sembunyikan login operator lokal' : 'Masuk dengan sandi operator lokal'}
            </button>
          </div>

          {showLocal && (
            <form onSubmit={handleLocal} className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
              >
                Masuk Operator
              </button>
            </form>
          )}
        </div>

        <div className="mt-7 pt-4 border-t border-slate-100 text-center">
          <Link to="/" className="text-xs text-slate-500 hover:text-[#0B1F3A]">
            ← Kembali ke Website Publik
          </Link>
        </div>
      </div>
    </div>
  );
}

function OverviewPanel({
  getToken,
  onNavigate,
}: {
  getToken: () => Promise<string | null>;
  onNavigate: (tab: AdminTab) => void;
}) {
  const [data, setData] = useState<{
    stats: PublicStats;
    draftNewsCount: number;
    unverifiedAchievementsCount: number;
    visitorTrend: Array<{ visitDate: string; pageViews: number; uniqueVisitors: number }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        const res = await apiGet<any>('/api/admin/overview', token);
        setData(res);
      } finally {
        setLoading(false);
      }
    })();
  }, [getToken]);

  if (loading) {
    return <div className="bg-white border border-slate-200 rounded-lg h-64 animate-pulse" />;
  }

  const s = data?.stats;
  const kpis = [
    { label: 'Berita Terbit', val: s?.news ?? 0, sub: `${data?.draftNewsCount ?? 0} draft`, tab: 'news' as AdminTab },
    { label: 'Pengumuman', val: s?.announcements ?? 0, sub: 'Aktif publik', tab: 'announcements' as AdminTab },
    { label: 'Perangkat & Dokumen', val: s?.documents ?? 0, sub: `${s?.learningDocuments ?? 0} perangkat`, tab: 'learning_docs' as AdminTab },
    { label: 'Bahan Ajar', val: s?.teachingMaterials ?? 0, sub: `${s?.learningMedia ?? 0} media`, tab: 'teaching_materials' as AdminTab },
    { label: 'Galeri Kegiatan', val: s?.gallery ?? 0, sub: 'Foto & video', tab: 'gallery' as AdminTab },
    { label: 'Pendidik & Tendik', val: (s?.teachers ?? 0) + (s?.staff ?? 0), sub: `${s?.teachers ?? 0} guru · ${s?.staff ?? 0} tendik`, tab: 'teachers' as AdminTab },
    { label: 'Prestasi Terverifikasi', val: s?.achievements ?? 0, sub: `${data?.unverifiedAchievementsCount ?? 0} menunggu`, tab: 'achievements' as AdminTab },
    { label: 'Pengunjung Unik', val: s?.totalUniqueVisitors ?? 0, sub: `${s?.totalPageViews ?? 0} total tayang`, tab: 'overview' as AdminTab },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#0B1F3A]">Ringkasan Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Seluruh angka dihitung langsung dari basis data PostgreSQL SMP Negeri 2 Darmaraja.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => onNavigate(k.tab)}
            className="bg-white border border-slate-200 hover:border-[#1D4ED8] rounded-lg p-5 text-left transition-colors cursor-pointer"
          >
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-mono font-semibold tabular-nums text-[#0B1F3A]">
              {k.val}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">{k.sub}</p>
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#0B1F3A]">
            Grafik Kunjungan Website (14 Hari Terakhir)
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            Hari ini: {s?.todayUniqueVisitors ?? 0} unik · {s?.todayPageViews ?? 0} tayang
          </span>
        </div>
        {(data?.visitorTrend || []).length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            Belum ada riwayat kunjungan tercatat.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data!.visitorTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="visitDate" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="pageViews"
                  name="Tayangan Halaman"
                  stroke="#1D4ED8"
                  fill="#1D4ED8"
                  fillOpacity={0.12}
                />
                <Area
                  type="monotone"
                  dataKey="uniqueVisitors"
                  name="Pengunjung Unik"
                  stroke="#0B1F3A"
                  fill="#0B1F3A"
                  fillOpacity={0.1}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-sm font-semibold text-[#0B1F3A] mb-3">Langkah Awal Pengisian Data</h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-700">
          <li className="py-1.5 border-b border-slate-100">
            1. Lengkapi NPSN, akreditasi, dan konfirmasi semboyan di menu{' '}
            <button type="button" onClick={() => onNavigate('identity')} className="text-[#1D4ED8] font-semibold hover:underline cursor-pointer">
              Identitas & Logo
            </button>.
          </li>
          <li className="py-1.5 border-b border-slate-100">
            2. Unggah foto gedung/lingkungan sekolah dan tandai sebagai Slide Hero di{' '}
            <button type="button" onClick={() => onNavigate('gallery')} className="text-[#1D4ED8] font-semibold hover:underline cursor-pointer">
              Galeri & Slide Hero
            </button>.
          </li>
          <li className="py-1.5 border-b border-slate-100">
            3. Tambahkan profil dan sambutan resmi di{' '}
            <button type="button" onClick={() => onNavigate('leadership')} className="text-[#1D4ED8] font-semibold hover:underline cursor-pointer">
              Kepala Sekolah
            </button>.
          </li>
          <li className="py-1.5 border-b border-slate-100">
            4. Lengkapi sejarah, visi, misi, dan tujuan di{' '}
            <button type="button" onClick={() => onNavigate('profile_page')} className="text-[#1D4ED8] font-semibold hover:underline cursor-pointer">
              Halaman Profil
            </button>.
          </li>
        </ol>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { adminUser, loading, getToken, logout } = useAuth();
  const { profile, refreshSite } = useSite();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-600">
        Memeriksa sesi administrator...
      </div>
    );
  }

  if (!adminUser) {
    return <AdminLoginScreen />;
  }

  const roleCode = adminUser.roleCode;
  const isSuper = roleCode === 'super_admin';

  const navGroups: Array<{
    label: string;
    items: Array<{ key: AdminTab; label: string; icon: React.ReactNode; superOnly?: boolean }>;
  }> = [
    {
      label: 'Utama',
      items: [{ key: 'overview', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" /> }],
    },
    {
      label: 'Identitas & Profil',
      items: [
        { key: 'identity', label: 'Identitas & Logo', icon: <Building2 className="w-4 h-4" /> },
        { key: 'profile_page', label: 'Halaman Profil', icon: <FileText className="w-4 h-4" /> },
        { key: 'leadership', label: 'Kepala Sekolah', icon: <UserSquare2 className="w-4 h-4" /> },
        { key: 'contact_map', label: 'Kontak & Peta', icon: <MapPin className="w-4 h-4" /> },
        { key: 'appearance', label: 'Tampilan Website', icon: <Palette className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Dapodik (Publik)',
      items: [
        { key: 'teachers', label: 'Pendidik (Guru)', icon: <GraduationCap className="w-4 h-4" /> },
        { key: 'staff', label: 'Tenaga Kependidikan', icon: <UserCheck className="w-4 h-4" /> },
        { key: 'students_summary', label: 'Rekap Peserta Didik', icon: <Users className="w-4 h-4" /> },
        { key: 'class_groups', label: 'Rombongan Belajar', icon: <Users className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Program & Akademik',
      items: [
        { key: 'work_programs', label: 'Program Kerja', icon: <ClipboardList className="w-4 h-4" /> },
        { key: 'assessments', label: 'Asesmen Sekolah', icon: <ClipboardCheck className="w-4 h-4" /> },
        { key: 'learning_docs', label: 'Perangkat Pembelajaran', icon: <FileText className="w-4 h-4" /> },
        { key: 'teaching_materials', label: 'Bahan Ajar', icon: <BookOpen className="w-4 h-4" /> },
        { key: 'learning_media', label: 'Media Pembelajaran', icon: <Film className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Publikasi & Kegiatan',
      items: [
        { key: 'news', label: 'Berita Sekolah', icon: <Newspaper className="w-4 h-4" /> },
        { key: 'announcements', label: 'Pengumuman', icon: <Megaphone className="w-4 h-4" /> },
        { key: 'extracurriculars', label: 'Ekstrakurikuler', icon: <Award className="w-4 h-4" /> },
        { key: 'gallery', label: 'Galeri & Slide Hero', icon: <Camera className="w-4 h-4" /> },
        { key: 'achievements', label: 'Prestasi', icon: <Trophy className="w-4 h-4" /> },
        { key: 'education_links', label: 'Tautan Pendidikan', icon: <Globe className="w-4 h-4" /> },
        { key: 'downloads', label: 'Download Center', icon: <FileDown className="w-4 h-4" /> },
      ],
    },
    {
      label: 'Sistem & Aset',
      items: [
        { key: 'files', label: 'File Media', icon: <FolderOpen className="w-4 h-4" /> },
        { key: 'users', label: 'Pengguna & Peran', icon: <Shield className="w-4 h-4" />, superOnly: true },
        { key: 'backup', label: 'Backup Database', icon: <DatabaseBackup className="w-4 h-4" />, superOnly: true },
      ],
    },
  ];

  const activeLabel =
    navGroups.flatMap((g) => g.items).find((i) => i.key === tab)?.label || 'Ringkasan';

  const selectTab = (next: AdminTab) => {
    setTab(next);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-auto h-screen w-64 bg-[#0B1F3A] text-slate-200 flex flex-col shrink-0 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={profile?.logoUrl || DEFAULT_LOGO_URL}
              alt="Logo"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">Admin SMPN 2</p>
              <p className="text-[10px] text-[#DFBE63] truncate">Darmaraja</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navGroups.map((group) => {
            const visible = group.items.filter((i) => !i.superOnly || isSuper);
            if (!visible.length) return null;
            return (
              <div key={group.label}>
                <p className="px-2.5 text-[11px] font-semibold text-slate-400 mb-1.5">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {visible.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => selectTab(item.key)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer text-left ${
                        tab === item.key
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="shrink-0 opacity-90">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 text-xs shrink-0">
          <p className="font-semibold text-white truncate">{adminUser.displayName}</p>
          <p className="text-[11px] text-[#DFBE63]">{ROLE_LABELS[roleCode] || roleCode}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/10 hover:bg-white/20 rounded-md cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi admin"
              className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 truncate">
              <span>Dashboard</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-semibold text-[#0B1F3A]">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500">
              {adminUser.email} · <strong className="text-[#0B1F3A]">{ROLE_LABELS[roleCode]}</strong>
            </span>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] border border-slate-300 hover:border-[#1D4ED8] rounded-md whitespace-nowrap"
            >
              <span>Lihat Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full">
          {tab === 'overview' && <OverviewPanel getToken={getToken} onNavigate={selectTab} />}

          {tab === 'identity' && (
            <ProfileSettingsEditor
              section="identity"
              getToken={getToken}
              roleCode={roleCode}
              onSaved={refreshSite}
            />
          )}

          {tab === 'profile_page' && (
            <ProfileSettingsEditor
              section="profile_page"
              getToken={getToken}
              roleCode={roleCode}
              onSaved={refreshSite}
            />
          )}

          {tab === 'contact_map' && (
            <ProfileSettingsEditor
              section="contact_map"
              getToken={getToken}
              roleCode={roleCode}
              onSaved={refreshSite}
            />
          )}

          {tab === 'appearance' && (
            <WebsiteAppearanceView
              getToken={getToken}
              roleCode={roleCode}
              onSaved={refreshSite}
            />
          )}

          {tab === 'leadership' && (
            <GenericCrudManager
              title="Kepala Sekolah & Sambutan"
              description="Kelola foto, nama, jabatan, NIP (opsional), dan teks sambutan resmi kepala sekolah."
              endpoint="/api/admin/leadership"
              getToken={getToken}
              roleCode={roleCode}
              canEditRoles={['super_admin', 'admin_website']}
              canDeleteRoles={['super_admin', 'admin_website']}
              onDataChanged={refreshSite}
              fields={[
                { name: 'fullName', label: 'Nama Lengkap & Gelar', type: 'text', required: true },
                { name: 'position', label: 'Jabatan', type: 'text', defaultValue: 'Kepala Sekolah' },
                { name: 'nip', label: 'NIP', type: 'text' },
                { name: 'showNip', label: 'Tampilkan NIP ke publik', type: 'checkbox', helperText: 'Centang hanya jika diizinkan dipublikasikan.' },
                { name: 'period', label: 'Masa Tugas', type: 'text', placeholder: 'Contoh: 2024–sekarang' },
                { name: 'education', label: 'Pendidikan Terakhir', type: 'text' },
                { name: 'greetingTitle', label: 'Judul Sambutan', type: 'text', defaultValue: 'Sambutan Kepala Sekolah', fullWidth: true },
                { name: 'greetingText', label: 'Teks Sambutan', type: 'textarea', fullWidth: true },
                { name: 'photoUrl', label: 'Foto Resmi Kepala Sekolah', type: 'image', uploadCategory: 'profil' },
                { name: 'isCurrent', label: 'Tampilkan sebagai Kepala Sekolah aktif saat ini', type: 'checkbox', defaultValue: true },
              ]}
              columns={[
                { key: 'fullName', label: 'Nama', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.fullName}</span> },
                { key: 'position', label: 'Jabatan' },
                { key: 'isCurrent', label: 'Aktif', render: (r) => (r.isCurrent ? 'Aktif' : 'Riwayat') },
              ]}
            />
          )}

          {tab === 'teachers' && (
            <GenericCrudManager
              title="Data Pendidik (Guru)"
              description="Kelola data guru yang tampil di halaman Dapodik → Pendidik. Jangan memasukkan NIK, alamat rumah, atau nomor telepon pribadi."
              endpoint="/api/admin/teachers"
              getToken={getToken}
              roleCode={roleCode}
              canEditRoles={['super_admin', 'admin_website']}
              canDeleteRoles={['super_admin', 'admin_website']}
              onDataChanged={refreshSite}
              fields={[
                { name: 'fullName', label: 'Nama Lengkap & Gelar', type: 'text', required: true },
                { name: 'position', label: 'Jabatan / Tugas', type: 'text', placeholder: 'Contoh: Guru Mata Pelajaran' },
                { name: 'subject', label: 'Mata Pelajaran', type: 'text' },
                { name: 'lastEducation', label: 'Pendidikan Terakhir', type: 'text' },
                { name: 'nip', label: 'NIP (Opsional)', type: 'text' },
                { name: 'showNip', label: 'Izinkan publikasi NIP', type: 'checkbox' },
                { name: 'sortOrder', label: 'Urutan Tampil', type: 'number', defaultValue: 0 },
                { name: 'additionalInfo', label: 'Informasi Tambahan', type: 'textarea' },
                { name: 'photoUrl', label: 'Foto Guru', type: 'image', uploadCategory: 'profil' },
              ]}
              columns={[
                { key: 'fullName', label: 'Nama', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.fullName}</span> },
                { key: 'subject', label: 'Mata Pelajaran' },
                { key: 'position', label: 'Jabatan' },
                { key: 'lastEducation', label: 'Pendidikan' },
              ]}
            />
          )}

          {tab === 'staff' && (
            <GenericCrudManager
              title="Tenaga Kependidikan"
              description="Kelola staf tata usaha, pustakawan, laboran, dan tenaga kependidikan lainnya."
              endpoint="/api/admin/education-staff"
              getToken={getToken}
              roleCode={roleCode}
              canEditRoles={['super_admin', 'admin_website']}
              canDeleteRoles={['super_admin', 'admin_website']}
              onDataChanged={refreshSite}
              fields={[
                { name: 'fullName', label: 'Nama Lengkap', type: 'text', required: true },
                { name: 'position', label: 'Jabatan', type: 'text' },
                { name: 'sortOrder', label: 'Urutan Tampil', type: 'number', defaultValue: 0 },
                { name: 'responsibilities', label: 'Tugas / Tanggung Jawab', type: 'textarea' },
                { name: 'photoUrl', label: 'Foto', type: 'image', uploadCategory: 'profil' },
              ]}
              columns={[
                { key: 'fullName', label: 'Nama', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.fullName}</span> },
                { key: 'position', label: 'Jabatan' },
                { key: 'responsibilities', label: 'Tugas', render: (r) => <span className="line-clamp-1 max-w-xs">{r.responsibilities || '—'}</span> },
              ]}
            />
          )}

          {tab === 'students_summary' && (
            <GenericCrudManager
              title="Rekap Peserta Didik (Non-PII)"
              description="Masukkan hanya angka agregat jumlah peserta didik per tingkat kelas. Jangan memasukkan NIK, NISN, atau data pribadi siswa."
              endpoint="/api/admin/students-summary"
              getToken={getToken}
              roleCode={roleCode}
              canEditRoles={['super_admin', 'admin_website']}
              canDeleteRoles={['super_admin', 'admin_website']}
              fields={[
                { name: 'academicYear', label: 'Tahun Pelajaran', type: 'text', required: true, placeholder: '2026/2027' },
                { name: 'semester', label: 'Semester', type: 'select', defaultValue: 'Ganjil', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] },
                { name: 'gradeLevel', label: 'Tingkat Kelas', type: 'select', defaultValue: 'VII', options: [{ value: 'VII', label: 'Kelas VII' }, { value: 'VIII', label: 'Kelas VIII' }, { value: 'IX', label: 'Kelas IX' }] },
                { name: 'classCount', label: 'Jumlah Rombel', type: 'number', defaultValue: 0 },
                { name: 'maleCount', label: 'Jumlah Laki-laki (L)', type: 'number', defaultValue: 0 },
                { name: 'femaleCount', label: 'Jumlah Perempuan (P)', type: 'number', defaultValue: 0 },
                { name: 'notes', label: 'Keterangan', type: 'textarea' },
              ]}
              columns={[
                { key: 'academicYear', label: 'Tahun Pelajaran' },
                { key: 'semester', label: 'Semester' },
                { key: 'gradeLevel', label: 'Tingkat', render: (r) => `Kelas ${r.gradeLevel}` },
                { key: 'classCount', label: 'Rombel', align: 'right' },
                { key: 'maleCount', label: 'L', align: 'right' },
                { key: 'femaleCount', label: 'P', align: 'right' },
                { key: 'totalCount', label: 'Total', align: 'right' },
              ]}
            />
          )}

          {tab === 'class_groups' && (
            <GenericCrudManager
              title="Rombongan Belajar"
              description="Daftar rombongan belajar dan jumlah siswa agregat tanpa data pribadi."
              endpoint="/api/admin/class-groups"
              getToken={getToken}
              roleCode={roleCode}
              canEditRoles={['super_admin', 'admin_website']}
              canDeleteRoles={['super_admin', 'admin_website']}
              fields={[
                { name: 'academicYear', label: 'Tahun Pelajaran', type: 'text', required: true, placeholder: '2026/2027' },
                { name: 'gradeLevel', label: 'Tingkat', type: 'select', defaultValue: 'VII', options: [{ value: 'VII', label: 'Kelas VII' }, { value: 'VIII', label: 'Kelas VIII' }, { value: 'IX', label: 'Kelas IX' }] },
                { name: 'className', label: 'Nama Rombel', type: 'text', required: true, placeholder: 'Contoh: VII-A' },
                { name: 'homeroomTeacherName', label: 'Wali Kelas', type: 'text' },
                { name: 'roomName', label: 'Nama Ruang', type: 'text' },
                { name: 'maleCount', label: 'Laki-laki (L)', type: 'number', defaultValue: 0 },
                { name: 'femaleCount', label: 'Perempuan (P)', type: 'number', defaultValue: 0 },
              ]}
              columns={[
                { key: 'className', label: 'Rombel', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.className}</span> },
                { key: 'academicYear', label: 'TP' },
                { key: 'homeroomTeacherName', label: 'Wali Kelas' },
                { key: 'maleCount', label: 'L', align: 'right' },
                { key: 'femaleCount', label: 'P', align: 'right' },
                { key: 'totalCount', label: 'Total', align: 'right' },
              ]}
            />
          )}

          {tab === 'work_programs' && (
            <GenericCrudManager
              title="Program Kerja Sekolah"
              description="Kelola program kerja Bidang Kurikulum, Kesiswaan, Sarana & Prasarana, serta Humas."
              endpoint="/api/admin/work-programs"
              getToken={getToken}
              roleCode={roleCode}
              fields={[
                {
                  name: 'department',
                  label: 'Bidang',
                  type: 'select',
                  required: true,
                  defaultValue: 'kurikulum',
                  options: [
                    { value: 'kurikulum', label: 'Kurikulum' },
                    { value: 'kesiswaan', label: 'Kesiswaan' },
                    { value: 'sarpras', label: 'Sarana dan Prasarana' },
                    { value: 'humas', label: 'Hubungan Masyarakat (Humas)' },
                  ],
                },
                { name: 'academicYear', label: 'Tahun Pelajaran', type: 'text', placeholder: '2026/2027' },
                { name: 'title', label: 'Judul Program Kerja', type: 'text', required: true, fullWidth: true },
                { name: 'overview', label: 'Gambaran Umum Bidang / Program', type: 'textarea' },
                { name: 'objectives', label: 'Tujuan Program', type: 'textarea' },
                { name: 'actionPlan', label: 'Rencana Kegiatan', type: 'textarea' },
                { name: 'reportSummary', label: 'Laporan / Hasil Pelaksanaan', type: 'textarea' },
                { name: 'documentationUrl', label: 'Foto Dokumentasi Kegiatan', type: 'image', uploadCategory: 'galeri' },
                { name: 'documentationCaption', label: 'Keterangan Foto', type: 'text', fullWidth: true },
                { name: 'documentUrl', label: 'File Dokumen Unduhan (PDF/DOCX/XLSX)', type: 'file', uploadCategory: 'dokumen', fillFileNameField: 'documentName' },
                { name: 'documentName', label: 'Label Tombol Unduh', type: 'text' },
                { name: 'sortOrder', label: 'Urutan', type: 'number', defaultValue: 0 },
              ]}
              columns={[
                { key: 'department', label: 'Bidang', render: (r) => <span className="capitalize font-medium text-[#1D4ED8]">{r.department}</span> },
                { key: 'title', label: 'Judul Program', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'academicYear', label: 'TP' },
              ]}
            />
          )}

          {tab === 'news' && (
            <GenericCrudManager
              title="Berita Sekolah"
              description="Kelola publikasi berita sekolah, pengumuman, kegiatan, prestasi, dan informasi pendidikan."
              endpoint="/api/admin/news"
              getToken={getToken}
              roleCode={roleCode}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Judul Berita', type: 'text', required: true, fullWidth: true },
                {
                  name: 'category',
                  label: 'Kategori',
                  type: 'select',
                  defaultValue: 'Berita Sekolah',
                  options: [
                    { value: 'Berita Sekolah', label: 'Berita Sekolah' },
                    { value: 'Pengumuman', label: 'Pengumuman' },
                    { value: 'Kegiatan Sekolah', label: 'Kegiatan Sekolah' },
                    { value: 'Prestasi', label: 'Prestasi' },
                    { value: 'Informasi Pendidikan', label: 'Informasi Pendidikan' },
                  ],
                },
                { name: 'publishedAt', label: 'Tanggal Publikasi', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
                { name: 'authorName', label: 'Penulis / Pengelola', type: 'text', defaultValue: adminUser.displayName },
                { name: 'isFeatured', label: 'Jadikan berita utama (featured)', type: 'checkbox' },
                { name: 'summary', label: 'Ringkasan Singkat', type: 'textarea' },
                { name: 'content', label: 'Isi Berita Lengkap', type: 'textarea', required: true },
                { name: 'coverImageUrl', label: 'Foto Utama Berita', type: 'image', uploadCategory: 'berita' },
              ]}
              columns={[
                { key: 'title', label: 'Judul', render: (r) => <span className="font-semibold text-[#0B1F3A] line-clamp-1 max-w-xs">{r.title}</span> },
                { key: 'category', label: 'Kategori' },
                { key: 'publishedAt', label: 'Tanggal', render: (r) => <span className="font-mono text-xs">{formatDateId(r.publishedAt)}</span> },
                { key: 'viewsCount', label: 'Dibaca', align: 'right' },
              ]}
            />
          )}

          {tab === 'announcements' && (
            <GenericCrudManager
              title="Pengumuman Sekolah"
              description="Publikasikan pengumuman dengan penanda Informasi Umum, Penting, atau Mendesak."
              endpoint="/api/admin/announcements"
              getToken={getToken}
              roleCode={roleCode}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Judul Pengumuman', type: 'text', required: true, fullWidth: true },
                {
                  name: 'priority',
                  label: 'Penanda Prioritas',
                  type: 'select',
                  defaultValue: 'umum',
                  options: [
                    { value: 'umum', label: 'Informasi Umum' },
                    { value: 'penting', label: 'Informasi Penting' },
                    { value: 'mendesak', label: 'Informasi Mendesak' },
                  ],
                },
                { name: 'publishedAt', label: 'Tanggal Terbit', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
                { name: 'validFrom', label: 'Berlaku Mulai', type: 'date' },
                { name: 'validUntil', label: 'Berlaku Sampai', type: 'date' },
                { name: 'isPinned', label: 'Sematkan di bagian atas (tampil di bilah pengumuman)', type: 'checkbox', fullWidth: true },
                { name: 'content', label: 'Isi Pengumuman', type: 'textarea', required: true },
                { name: 'attachmentUrl', label: 'Lampiran File (Opsional)', type: 'file', uploadCategory: 'dokumen', fillFileNameField: 'attachmentName' },
                { name: 'attachmentName', label: 'Nama Lampiran', type: 'text', fullWidth: true },
              ]}
              columns={[
                { key: 'title', label: 'Judul', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                {
                  key: 'priority',
                  label: 'Prioritas',
                  render: (r) => (
                    <span className={r.priority === 'mendesak' ? 'text-red-700 font-semibold text-xs' : r.priority === 'penting' ? 'text-amber-700 font-semibold text-xs' : 'text-slate-600 text-xs'}>
                      {r.priority === 'mendesak' ? 'Mendesak' : r.priority === 'penting' ? 'Penting' : 'Umum'}
                    </span>
                  ),
                },
                { key: 'publishedAt', label: 'Tanggal', render: (r) => <span className="font-mono text-xs">{formatDateId(r.publishedAt)}</span> },
              ]}
            />
          )}

          {tab === 'assessments' && (
            <GenericCrudManager
              title="Asesmen Sekolah"
              description="Kelola informasi, jadwal, pengumuman, tata tertib, ruang, dokumen, arsip, dan galeri asesmen. Nama kategori dapat diketik bebas sesuai kebijakan sekolah."
              endpoint="/api/admin/assessments"
              getToken={getToken}
              roleCode={roleCode}
              fields={[
                { name: 'title', label: 'Judul Kegiatan / Dokumen', type: 'text', required: true, fullWidth: true },
                {
                  name: 'category',
                  label: 'Kategori Arsip (bisa diubah bebas)',
                  type: 'datalist',
                  defaultValue: 'Asesmen Sumatif',
                  options: [
                    { value: 'Asesmen Sumatif', label: 'Asesmen Sumatif' },
                    { value: 'Asesmen Tengah Semester', label: 'Asesmen Tengah Semester' },
                    { value: 'Asesmen Akhir Semester', label: 'Asesmen Akhir Semester' },
                    { value: 'Asesmen Lainnya', label: 'Asesmen Lainnya' },
                  ],
                },
                {
                  name: 'sectionType',
                  label: 'Jenis Informasi',
                  type: 'select',
                  defaultValue: 'informasi',
                  options: [
                    { value: 'informasi', label: 'Informasi Pelaksanaan' },
                    { value: 'jadwal', label: 'Jadwal Asesmen' },
                    { value: 'pengumuman', label: 'Pengumuman Asesmen' },
                    { value: 'tata_tertib', label: 'Tata Tertib Peserta' },
                    { value: 'ruang', label: 'Informasi Ruang Asesmen' },
                    { value: 'dokumen', label: 'Unduhan Dokumen' },
                    { value: 'arsip', label: 'Arsip Kegiatan' },
                    { value: 'galeri', label: 'Galeri Dokumentasi' },
                  ],
                },
                { name: 'academicYear', label: 'Tahun Pelajaran', type: 'text', placeholder: '2026/2027' },
                { name: 'semester', label: 'Semester', type: 'select', defaultValue: 'Ganjil', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }] },
                { name: 'scheduleDate', label: 'Tanggal Pelaksanaan', type: 'date' },
                { name: 'scheduleTime', label: 'Waktu', type: 'text', placeholder: '07.30–11.30 WIB' },
                { name: 'roomInfo', label: 'Informasi Ruang', type: 'text', fullWidth: true },
                { name: 'description', label: 'Uraian / Keterangan', type: 'textarea' },
                { name: 'documentUrl', label: 'Dokumen Unduhan', type: 'file', uploadCategory: 'asesmen', fillFileNameField: 'documentName' },
                { name: 'documentName', label: 'Nama Dokumen', type: 'text', fullWidth: true },
                { name: 'imageUrl', label: 'Foto Dokumentasi', type: 'image', uploadCategory: 'asesmen' },
              ]}
              columns={[
                { key: 'title', label: 'Judul', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'category', label: 'Kategori' },
                { key: 'sectionType', label: 'Bagian' },
                { key: 'scheduleDate', label: 'Tanggal', render: (r) => formatDateId(r.scheduleDate) },
              ]}
            />
          )}

          {tab === 'learning_docs' && (
            <GenericCrudManager
              title="Perangkat Pembelajaran"
              description="Kelola CP, ATP, KKTP, Program Tahunan, Program Semester, Modul Ajar, dan rencana pembelajaran lainnya."
              endpoint="/api/admin/learning-documents"
              getToken={getToken}
              roleCode={roleCode}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Nama Dokumen', type: 'text', required: true, fullWidth: true },
                {
                  name: 'docType',
                  label: 'Jenis Perangkat',
                  type: 'select',
                  defaultValue: 'Modul Ajar',
                  options: [
                    { value: 'CP', label: 'Capaian Pembelajaran (CP)' },
                    { value: 'ATP', label: 'Alur Tujuan Pembelajaran (ATP)' },
                    { value: 'KKTP', label: 'KKTP' },
                    { value: 'Prota', label: 'Program Tahunan (Prota)' },
                    { value: 'Promes', label: 'Program Semester (Promes)' },
                    { value: 'Modul Ajar', label: 'Modul Ajar' },
                    { value: 'Lainnya', label: 'Rencana Pembelajaran Lainnya' },
                  ],
                },
                { name: 'subject', label: 'Mata Pelajaran', type: 'text' },
                { name: 'gradeLevel', label: 'Kelas', type: 'select', defaultValue: 'VII', options: [{ value: 'VII', label: 'Kelas VII' }, { value: 'VIII', label: 'Kelas VIII' }, { value: 'IX', label: 'Kelas IX' }, { value: 'Umum', label: 'Umum / Semua' }] },
                { name: 'semester', label: 'Semester', type: 'select', defaultValue: 'Ganjil', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }, { value: 'Tahunan', label: 'Tahunan' }] },
                { name: 'uploaderName', label: 'Nama Pengunggah', type: 'text', defaultValue: adminUser.displayName, fullWidth: true },
                { name: 'description', label: 'Deskripsi', type: 'textarea' },
                {
                  name: 'fileUrl',
                  label: 'File Dokumen (PDF/DOCX/PPTX/XLSX)',
                  type: 'file',
                  uploadCategory: 'pembelajaran',
                  accept: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx',
                  fillFileNameField: 'fileName',
                  fillFileTypeField: 'fileType',
                  fillFileSizeField: 'fileSize',
                },
                { name: 'fileName', label: 'Nama File', type: 'text' },
                { name: 'fileType', label: 'Format', type: 'text', defaultValue: 'PDF' },
              ]}
              columns={[
                { key: 'title', label: 'Dokumen', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'docType', label: 'Jenis' },
                { key: 'subject', label: 'Mapel' },
                { key: 'gradeLevel', label: 'Kelas' },
                { key: 'downloadCount', label: 'Unduh', align: 'right' },
              ]}
            />
          )}

          {tab === 'teaching_materials' && (
            <GenericCrudManager
              title="Bahan Ajar"
              description="Bagikan bahan ajar berdasarkan mata pelajaran, kelas VII–IX, semester, dan topik (PDF, DOCX, PPTX, XLSX)."
              endpoint="/api/admin/teaching-materials"
              getToken={getToken}
              roleCode={roleCode}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Judul Bahan Ajar', type: 'text', required: true, fullWidth: true },
                { name: 'subject', label: 'Mata Pelajaran', type: 'text' },
                { name: 'topic', label: 'Topik / Materi', type: 'text' },
                { name: 'gradeLevel', label: 'Kelas', type: 'select', defaultValue: 'VII', options: [{ value: 'VII', label: 'Kelas VII' }, { value: 'VIII', label: 'Kelas VIII' }, { value: 'IX', label: 'Kelas IX' }, { value: 'Umum', label: 'Umum' }] },
                { name: 'semester', label: 'Semester', type: 'select', defaultValue: 'Ganjil', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }, { value: 'Tahunan', label: 'Tahunan' }] },
                { name: 'uploaderName', label: 'Nama Pengunggah', type: 'text', defaultValue: adminUser.displayName, fullWidth: true },
                { name: 'description', label: 'Deskripsi', type: 'textarea' },
                {
                  name: 'fileUrl',
                  label: 'File Bahan Ajar (PDF, DOCX, PPTX, XLSX)',
                  type: 'file',
                  uploadCategory: 'pembelajaran',
                  accept: '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx',
                  fillFileNameField: 'fileName',
                  fillFileTypeField: 'fileFormat',
                  fillFileSizeField: 'fileSize',
                },
                { name: 'fileFormat', label: 'Format File', type: 'select', defaultValue: 'PDF', options: [{ value: 'PDF', label: 'PDF' }, { value: 'DOCX', label: 'DOCX' }, { value: 'PPTX', label: 'PPTX' }, { value: 'XLSX', label: 'XLSX' }] },
                { name: 'fileName', label: 'Nama File', type: 'text' },
              ]}
              columns={[
                { key: 'title', label: 'Judul', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'subject', label: 'Mapel' },
                { key: 'gradeLevel', label: 'Kelas' },
                { key: 'fileFormat', label: 'Format' },
                { key: 'downloadCount', label: 'Unduh', align: 'right' },
              ]}
            />
          )}

          {tab === 'learning_media' && (
            <GenericCrudManager
              title="Media Pembelajaran"
              description="Kelola video pembelajaran, presentasi, gambar edukasi, infografis, audio pembelajaran, dan tautan interaktif."
              endpoint="/api/admin/learning-media"
              getToken={getToken}
              roleCode={roleCode}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Judul Media', type: 'text', required: true, fullWidth: true },
                {
                  name: 'mediaType',
                  label: 'Jenis Media',
                  type: 'select',
                  defaultValue: 'Video Pembelajaran',
                  options: [
                    { value: 'Video Pembelajaran', label: 'Video Pembelajaran' },
                    { value: 'Presentasi', label: 'Presentasi' },
                    { value: 'Gambar Edukasi', label: 'Gambar Edukasi' },
                    { value: 'Infografis', label: 'Infografis' },
                    { value: 'Audio Pembelajaran', label: 'Audio Pembelajaran' },
                    { value: 'Tautan Interaktif', label: 'Tautan Interaktif' },
                  ],
                },
                { name: 'subject', label: 'Mata Pelajaran', type: 'text' },
                { name: 'gradeLevel', label: 'Kelas', type: 'select', defaultValue: 'VII', options: [{ value: 'VII', label: 'Kelas VII' }, { value: 'VIII', label: 'Kelas VIII' }, { value: 'IX', label: 'Kelas IX' }, { value: 'Umum', label: 'Umum' }] },
                { name: 'semester', label: 'Semester', type: 'select', defaultValue: 'Ganjil', options: [{ value: 'Ganjil', label: 'Ganjil' }, { value: 'Genap', label: 'Genap' }, { value: 'Tahunan', label: 'Tahunan' }] },
                { name: 'uploaderName', label: 'Pengunggah', type: 'text', defaultValue: adminUser.displayName, fullWidth: true },
                { name: 'description', label: 'Deskripsi', type: 'textarea' },
                { name: 'mediaUrl', label: 'Unggah File Media (opsional)', type: 'file', uploadCategory: 'pembelajaran' },
                { name: 'externalLink', label: 'Tautan Video (YouTube) / Sumber Interaktif', type: 'text', placeholder: 'https://...', fullWidth: true },
                { name: 'thumbnailUrl', label: 'Thumbnail / Sampul Media', type: 'image', uploadCategory: 'pembelajaran' },
              ]}
              columns={[
                { key: 'title', label: 'Judul', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'mediaType', label: 'Jenis' },
                { key: 'subject', label: 'Mapel' },
                { key: 'gradeLevel', label: 'Kelas' },
              ]}
            />
          )}

          {tab === 'extracurriculars' && (
            <GenericCrudManager
              title="Ekstrakurikuler"
              description="Aktifkan, nonaktifkan, tambah, atau lengkapi kategori ekstrakurikuler beserta galeri dokumentasinya."
              endpoint="/api/admin/extracurriculars"
              getToken={getToken}
              roleCode={roleCode}
              canEditRoles={['super_admin', 'admin_website', 'editor_konten']}
              canDeleteRoles={['super_admin', 'admin_website']}
              fields={[
                { name: 'name', label: 'Nama Ekstrakurikuler', type: 'text', required: true },
                { name: 'coachName', label: 'Nama Pembina', type: 'text' },
                { name: 'schedule', label: 'Jadwal Kegiatan', type: 'text', placeholder: 'Contoh: Jumat, 14.00–16.00 WIB' },
                { name: 'location', label: 'Lokasi Latihan', type: 'text' },
                { name: 'sortOrder', label: 'Urutan Tampil', type: 'number', defaultValue: 0 },
                { name: 'isActive', label: 'Aktifkan pada website publik', type: 'checkbox', defaultValue: true },
                { name: 'description', label: 'Deskripsi Kegiatan', type: 'textarea' },
                { name: 'programsOrTypes', label: 'Program / Jenis Kegiatan', type: 'textarea' },
                { name: 'achievementsSummary', label: 'Prestasi (jika tersedia)', type: 'textarea' },
                { name: 'coverImageUrl', label: 'Foto Sampul Ekstrakurikuler', type: 'image', uploadCategory: 'galeri' },
              ]}
              columns={[
                { key: 'name', label: 'Nama', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.name}</span> },
                { key: 'coachName', label: 'Pembina' },
                { key: 'schedule', label: 'Jadwal' },
                { key: 'isActive', label: 'Aktif', render: (r) => (r.isActive ? 'Aktif' : 'Nonaktif') },
              ]}
              renderExtraInModal={(row, reload) => (
                <EkskulGallerySubManager ekskul={row} getToken={getToken} onReload={reload} />
              )}
            />
          )}

          {tab === 'gallery' && (
            <GenericCrudManager
              title="Galeri Kegiatan & Slide Hero"
              description="Unggah foto/video dokumentasi sekolah. Centang 'Tampilkan sebagai Slide Hero' untuk menjadikannya foto utama slideshow di halaman Home."
              endpoint="/api/admin/gallery"
              getToken={getToken}
              roleCode={roleCode}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Judul Foto / Video', type: 'text', required: true, fullWidth: true },
                {
                  name: 'category',
                  label: 'Kategori Galeri',
                  type: 'select',
                  defaultValue: 'Kegiatan Sekolah',
                  options: [
                    { value: 'Kegiatan Pembelajaran', label: 'Kegiatan Pembelajaran' },
                    { value: 'Kegiatan Upacara', label: 'Kegiatan Upacara' },
                    { value: 'Kegiatan Ekstrakurikuler', label: 'Kegiatan Ekstrakurikuler' },
                    { value: 'Kegiatan Keagamaan', label: 'Kegiatan Keagamaan' },
                    { value: 'Kegiatan Kesiswaan', label: 'Kegiatan Kesiswaan' },
                    { value: 'Kegiatan Sekolah', label: 'Kegiatan Sekolah' },
                    { value: 'Kegiatan Lomba dan Prestasi', label: 'Kegiatan Lomba dan Prestasi' },
                    { value: 'Kegiatan Kunjungan atau Kerja Sama', label: 'Kegiatan Kunjungan atau Kerja Sama' },
                  ],
                },
                { name: 'mediaType', label: 'Tipe Media', type: 'select', defaultValue: 'photo', options: [{ value: 'photo', label: 'Foto' }, { value: 'video', label: 'Video' }] },
                { name: 'eventDate', label: 'Tanggal Kegiatan', type: 'date' },
                { name: 'sortOrder', label: 'Urutan', type: 'number', defaultValue: 0 },
                { name: 'isHeroSlide', label: 'Tampilkan sebagai Slide Hero Beranda (foto utama)', type: 'checkbox', fullWidth: true },
                { name: 'mediaUrl', label: 'File Foto / Thumbnail / Video', type: 'image', uploadCategory: 'galeri' },
                { name: 'videoEmbedUrl', label: 'Tautan Video YouTube (opsional, untuk tipe Video)', type: 'text', placeholder: 'https://www.youtube.com/watch?v=...', fullWidth: true },
                { name: 'caption', label: 'Keterangan', type: 'textarea' },
              ]}
              columns={[
                { key: 'title', label: 'Judul', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'category', label: 'Kategori' },
                { key: 'mediaType', label: 'Tipe', render: (r) => (r.mediaType === 'video' ? 'Video' : 'Foto') },
                { key: 'isHeroSlide', label: 'Hero', render: (r) => (r.isHeroSlide ? 'Slide Utama' : '—') },
              ]}
            />
          )}

          {tab === 'achievements' && (
            <GenericCrudManager
              title="Prestasi Sekolah & Peserta Didik"
              description="Prestasi hanya tampil pada halaman publik apabila telah dicentang 'Diverifikasi Administrator' DAN berstatus Dipublikasikan."
              endpoint="/api/admin/achievements"
              getToken={getToken}
              roleCode={roleCode}
              canDeleteRoles={['super_admin', 'admin_website']}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Judul Prestasi', type: 'text', required: true, fullWidth: true },
                {
                  name: 'category',
                  label: 'Kategori',
                  type: 'select',
                  defaultValue: 'Akademik',
                  options: [
                    { value: 'Akademik', label: 'Akademik' },
                    { value: 'Nonakademik', label: 'Nonakademik' },
                    { value: 'Olahraga', label: 'Olahraga' },
                    { value: 'Seni', label: 'Seni' },
                    { value: 'Guru', label: 'Guru' },
                    { value: 'Sekolah', label: 'Sekolah' },
                  ],
                },
                { name: 'rankOrAward', label: 'Peringkat / Penghargaan', type: 'text', placeholder: 'Contoh: Juara 1' },
                { name: 'level', label: 'Tingkat', type: 'text', placeholder: 'Kecamatan / Kabupaten / Provinsi / Nasional' },
                { name: 'achievementDate', label: 'Tanggal', type: 'date' },
                { name: 'recipientName', label: 'Nama Penerima / Tim', type: 'text' },
                { name: 'eventName', label: 'Nama Lomba / Kegiatan', type: 'text' },
                { name: 'organizer', label: 'Penyelenggara', type: 'text', fullWidth: true },
                { name: 'description', label: 'Deskripsi', type: 'textarea' },
                { name: 'photoUrl', label: 'Foto Dokumentasi', type: 'image', uploadCategory: 'galeri' },
                { name: 'certificateUrl', label: 'File Bukti / Piagam', type: 'file', uploadCategory: 'dokumen' },
                {
                  name: 'isVerified',
                  label: 'Diverifikasi oleh Administrator',
                  type: 'checkbox',
                  adminOnly: true,
                  fullWidth: true,
                  helperText: 'Wajib dicentang agar prestasi tampil di website publik.',
                },
              ]}
              columns={[
                { key: 'title', label: 'Prestasi', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'category', label: 'Kategori' },
                { key: 'level', label: 'Tingkat' },
                {
                  key: 'isVerified',
                  label: 'Verifikasi',
                  render: (r) => (
                    <span className={r.isVerified ? 'text-emerald-700 text-xs font-semibold' : 'text-amber-700 text-xs'}>
                      {r.isVerified ? 'Terverifikasi' : 'Belum diverifikasi'}
                    </span>
                  ),
                },
              ]}
            />
          )}

          {tab === 'education_links' && (
            <GenericCrudManager
              title="Tautan Lembaga Pendidikan"
              description="Kelola dan urutkan tautan resmi Kemendikdasmen, Dinas Pendidikan, Pemkab Sumedang, Dapodik, Rumah Pendidikan, Rapor Pendidikan, dan SPMB. Jangan memasukkan URL yang tidak terverifikasi."
              endpoint="/api/admin/education-links"
              getToken={getToken}
              roleCode={roleCode}
              canEditRoles={['super_admin', 'admin_website']}
              canDeleteRoles={['super_admin', 'admin_website']}
              onDataChanged={refreshSite}
              fields={[
                { name: 'name', label: 'Nama Lengkap Lembaga / Portal', type: 'text', required: true, fullWidth: true },
                { name: 'shortLabel', label: 'Label Singkat (Footer)', type: 'text' },
                { name: 'category', label: 'Kategori', type: 'text', defaultValue: 'Lembaga Pendidikan' },
                { name: 'url', label: 'URL Resmi (https://...)', type: 'text', placeholder: 'https://...', fullWidth: true },
                {
                  name: 'iconName',
                  label: 'Ikon',
                  type: 'select',
                  defaultValue: 'globe',
                  options: [
                    { value: 'landmark', label: 'Kementerian / Landmark' },
                    { value: 'building', label: 'Gedung Instansi' },
                    { value: 'shield', label: 'Pemerintah Daerah' },
                    { value: 'database', label: 'Dapodik / Data' },
                    { value: 'home', label: 'Rumah Pendidikan' },
                    { value: 'book-open', label: 'Layanan Guru' },
                    { value: 'award', label: 'Kurikulum / Asesmen' },
                    { value: 'bar-chart', label: 'Rapor / Evaluasi' },
                    { value: 'users', label: 'SPMB / Kesiswaan' },
                    { value: 'globe', label: 'Portal Umum' },
                  ],
                },
                { name: 'sortOrder', label: 'Urutan', type: 'number', defaultValue: 0 },
                { name: 'description', label: 'Deskripsi Singkat', type: 'textarea' },
                { name: 'isVerified', label: 'URL resmi telah diverifikasi', type: 'checkbox' },
              ]}
              columns={[
                { key: 'sortOrder', label: '#', align: 'right' },
                { key: 'name', label: 'Lembaga', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.name}</span> },
                { key: 'url', label: 'URL', render: (r) => <span className="font-mono text-xs text-slate-600">{r.url || 'Belum diisi'}</span> },
              ]}
            />
          )}

          {tab === 'downloads' && (
            <GenericCrudManager
              title="Download Center"
              description="Pusat unduhan dokumen sekolah, kalender pendidikan, informasi akademik, formulir, dan panduan."
              endpoint="/api/admin/downloads"
              getToken={getToken}
              roleCode={roleCode}
              onDataChanged={refreshSite}
              fields={[
                { name: 'title', label: 'Judul Dokumen', type: 'text', required: true, fullWidth: true },
                {
                  name: 'category',
                  label: 'Kategori',
                  type: 'select',
                  defaultValue: 'Dokumen Sekolah',
                  options: [
                    { value: 'Dokumen Sekolah', label: 'Dokumen Sekolah' },
                    { value: 'Kalender Pendidikan', label: 'Kalender Pendidikan' },
                    { value: 'Informasi Akademik', label: 'Informasi Akademik' },
                    { value: 'Formulir', label: 'Formulir' },
                    { value: 'Panduan', label: 'Panduan' },
                    { value: 'Dokumen Publik Lainnya', label: 'Dokumen Publik Lainnya' },
                  ],
                },
                { name: 'fileType', label: 'Format', type: 'text', defaultValue: 'PDF' },
                { name: 'description', label: 'Deskripsi', type: 'textarea' },
                {
                  name: 'fileUrl',
                  label: 'File Dokumen',
                  type: 'file',
                  uploadCategory: 'dokumen',
                  fillFileNameField: 'fileName',
                  fillFileTypeField: 'fileType',
                  fillFileSizeField: 'fileSize',
                },
                { name: 'fileName', label: 'Nama File', type: 'text', fullWidth: true },
              ]}
              columns={[
                { key: 'title', label: 'Judul', render: (r) => <span className="font-semibold text-[#0B1F3A]">{r.title}</span> },
                { key: 'category', label: 'Kategori' },
                { key: 'fileType', label: 'Format' },
                { key: 'downloadCount', label: 'Unduhan', align: 'right' },
              ]}
            />
          )}

          {tab === 'files' && <MediaFilesManager getToken={getToken} roleCode={roleCode} />}

          {tab === 'users' && isSuper && (
            <UsersRolesManager getToken={getToken} currentUserId={adminUser.id} />
          )}

          {tab === 'backup' && isSuper && <BackupView getToken={getToken} />}
        </main>
      </div>
    </div>
  );
}
