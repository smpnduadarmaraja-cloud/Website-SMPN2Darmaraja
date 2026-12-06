import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GraduationCap, Search, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { ClassGroup, EducationStaff, StudentSummary, Teacher } from '../types.ts';

function DapodikSubnav({ active }: { active: 'pendidik' | 'tendik' | 'siswa' }) {
  const tabs = [
    { key: 'pendidik', label: 'Pendidik', to: '/dapodik/pendidik' },
    { key: 'tendik', label: 'Tenaga Kependidikan', to: '/dapodik/tenaga-kependidikan' },
    { key: 'siswa', label: 'Peserta Didik', to: '/dapodik/peserta-didik' },
  ];
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-4 border-b border-slate-200 mb-8">
      {tabs.map((t) => (
        <Link
          key={t.key}
          to={t.to}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            active === t.key
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
          }`}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}

export function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('Semua');

  useEffect(() => {
    apiGet<Teacher[]>('/api/public/teachers')
      .then(setTeachers)
      .finally(() => setLoading(false));
  }, []);

  const subjects = useMemo(() => {
    const set = new Set<string>();
    teachers.forEach((t) => {
      if (t.subject?.trim()) set.add(t.subject.trim());
    });
    return ['Semua', ...Array.from(set).sort()];
  }, [teachers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return teachers.filter((t) => {
      const matchSubj = subjectFilter === 'Semua' || t.subject === subjectFilter;
      const matchQ =
        !q ||
        t.fullName.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.position.toLowerCase().includes(q);
      return matchSubj && matchQ;
    });
  }, [teachers, query, subjectFilter]);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Dapodik' }, { label: 'Pendidik' }]}
        kicker="Data Pokok Pendidikan"
        title="Daftar Pendidik (Guru)"
        description="Informasi resmi tenaga pendidik SMP Negeri 2 Darmaraja. NIP hanya ditampilkan apabila telah diizinkan untuk dipublikasikan oleh administrator."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <DapodikSubnav active="pendidik" />

        {teachers.length > 0 && (
          <div className="mb-8 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama guru, mata pelajaran, atau jabatan..."
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter mata pelajaran"
              className="px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s === 'Semua' ? 'Semua Mata Pelajaran' : s}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-lg h-72 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="w-5 h-5" />}
            title={teachers.length === 0 ? 'Data Pendidik Belum Dimasukkan' : 'Pendidik Tidak Ditemukan'}
            description={
              teachers.length === 0
                ? 'Daftar resmi guru, foto, NIP (opsional), jabatan, mata pelajaran, dan pendidikan terakhir dapat ditambahkan melalui halaman Administrator.'
                : 'Coba ubah kata kunci pencarian atau pilihan mata pelajaran.'
            }
            showAdminHint={teachers.length === 0}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((t) => (
              <article
                key={t.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col"
              >
                <div className="aspect-[3/4] bg-slate-50">
                  <SafeImage
                    src={t.photoUrl}
                    alt={`Foto ${t.fullName}`}
                    fallbackTitle={t.fullName}
                    fallbackSubtitle="Foto belum diunggah"
                  />
                </div>
                <div className="p-5 flex-1">
                  <h2 className="text-base font-semibold text-[#0B1F3A] leading-snug">
                    {t.fullName}
                  </h2>
                  {t.position && (
                    <p className="mt-1 text-xs font-semibold text-[#1D4ED8]">{t.position}</p>
                  )}
                  <dl className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    {t.subject && (
                      <div>
                        <span className="text-slate-400">Mapel: </span>
                        <span className="text-slate-800 font-medium">{t.subject}</span>
                      </div>
                    )}
                    {t.nip && (
                      <div>
                        <span className="text-slate-400">NIP: </span>
                        <span className="font-mono tabular-nums text-slate-800">{t.nip}</span>
                      </div>
                    )}
                    {t.lastEducation && (
                      <div>
                        <span className="text-slate-400">Pendidikan: </span>
                        <span className="text-slate-800">{t.lastEducation}</span>
                      </div>
                    )}
                  </dl>
                  {t.additionalInfo && (
                    <p className="mt-2.5 text-xs text-slate-500 leading-relaxed">
                      {t.additionalInfo}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function StaffPage() {
  const [staff, setStaff] = useState<EducationStaff[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    apiGet<EducationStaff[]>('/api/public/education-staff')
      .then(setStaff)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staff.filter(
      (s) =>
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.position.toLowerCase().includes(q) ||
        s.responsibilities.toLowerCase().includes(q)
    );
  }, [staff, query]);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Dapodik' }, { label: 'Tenaga Kependidikan' }]}
        kicker="Data Pokok Pendidikan"
        title="Tenaga Kependidikan"
        description="Daftar staf administrasi, tata usaha, pustakawan, laboran, dan tenaga layanan pendukung resmi SMP Negeri 2 Darmaraja."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <DapodikSubnav active="tendik" />

        {staff.length > 0 && (
          <div className="mb-8 max-w-md relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, jabatan, atau tugas..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-lg h-64 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<UserCheck className="w-5 h-5" />}
            title={
              staff.length === 0
                ? 'Data Tenaga Kependidikan Belum Dimasukkan'
                : 'Data Tidak Ditemukan'
            }
            description="Tambahkan nama, foto, jabatan, dan uraian tugas tenaga kependidikan melalui Dashboard Administrator."
            showAdminHint={staff.length === 0}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((s) => (
              <article
                key={s.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col"
              >
                <div className="aspect-[3/4] bg-slate-50">
                  <SafeImage
                    src={s.photoUrl}
                    alt={`Foto ${s.fullName}`}
                    fallbackTitle={s.fullName}
                    fallbackSubtitle="Foto belum diunggah"
                  />
                </div>
                <div className="p-5 flex-1">
                  <h2 className="text-base font-semibold text-[#0B1F3A]">{s.fullName}</h2>
                  {s.position && (
                    <p className="mt-1 text-xs font-semibold text-[#1D4ED8]">{s.position}</p>
                  )}
                  {s.responsibilities && (
                    <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                      {s.responsibilities}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function StudentsPage() {
  const [summaries, setSummaries] = useState<StudentSummary[]>([]);
  const [groups, setGroups] = useState<ClassGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [yearFilter, setYearFilter] = useState('Semua');

  useEffect(() => {
    apiGet<{ summaries: StudentSummary[]; classGroups: ClassGroup[] }>('/api/public/students')
      .then((res) => {
        setSummaries(res.summaries || []);
        setGroups(res.classGroups || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const years = useMemo(() => {
    const set = new Set<string>();
    summaries.forEach((s) => s.academicYear && set.add(s.academicYear));
    groups.forEach((g) => g.academicYear && set.add(g.academicYear));
    return ['Semua', ...Array.from(set).sort().reverse()];
  }, [summaries, groups]);

  const activeSummaries = useMemo(
    () =>
      summaries.filter((s) => yearFilter === 'Semua' || s.academicYear === yearFilter),
    [summaries, yearFilter]
  );

  const activeGroups = useMemo(
    () => groups.filter((g) => yearFilter === 'Semua' || g.academicYear === yearFilter),
    [groups, yearFilter]
  );

  const totals = useMemo(() => {
    return activeSummaries.reduce(
      (acc, r) => ({
        male: acc.male + r.maleCount,
        female: acc.female + r.femaleCount,
        total: acc.total + r.totalCount,
        classes: acc.classes + r.classCount,
      }),
      { male: 0, female: 0, total: 0, classes: 0 }
    );
  }, [activeSummaries]);

  const chartData = useMemo(() => {
    const map: Record<string, { grade: string; 'Laki-laki': number; Perempuan: number }> = {};
    for (const s of activeSummaries) {
      const key = `Kelas ${s.gradeLevel}`;
      if (!map[key]) map[key] = { grade: key, 'Laki-laki': 0, Perempuan: 0 };
      map[key]['Laki-laki'] += s.maleCount;
      map[key].Perempuan += s.femaleCount;
    }
    return Object.values(map);
  }, [activeSummaries]);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Dapodik' }, { label: 'Peserta Didik' }]}
        kicker="Data Pokok Pendidikan"
        title="Statistik Peserta Didik"
        description="Informasi agregat jumlah peserta didik berdasarkan tingkat kelas dan rombongan belajar SMP Negeri 2 Darmaraja."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <DapodikSubnav active="siswa" />

        {/* Privacy Protection Notice */}
        <div className="mb-8 border border-slate-200 bg-white rounded-lg p-5 flex items-start gap-3.5">
          <ShieldCheck className="w-5 h-5 text-[#1D4ED8] mt-0.5 shrink-0" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            <span className="font-semibold text-[#0B1F3A]">Perlindungan Data Pribadi: </span>
            Sesuai ketentuan keamanan data pendidikan, website publik ini <strong>tidak</strong>{' '}
            menampilkan NIK, NISN, alamat rumah, nomor telepon pribadi, data keluarga, maupun nama
            pribadi peserta didik. Hanya data statistik agregat dan daftar rombongan belajar yang
            dipublikasikan.
          </div>
        </div>

        {years.length > 1 && (
          <div className="mb-6 flex items-center gap-3">
            <label htmlFor="tp-select" className="text-xs font-semibold text-slate-600">
              Tahun Pelajaran:
            </label>
            <select
              id="tp-select"
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-md"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y === 'Semua' ? 'Semua Tahun Pelajaran' : y}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg h-64 animate-pulse" />
        ) : activeSummaries.length === 0 && activeGroups.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="Statistik Peserta Didik Belum Diisi"
            description="Administrator dapat memasukkan rekap jumlah peserta didik (Kelas VII, VIII, IX) dan daftar rombongan belajar secara aman melalui Dashboard Administrator."
          />
        ) : (
          <div className="space-y-10">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Peserta Didik', value: totals.total },
                { label: 'Laki-laki', value: totals.male },
                { label: 'Perempuan', value: totals.female },
                { label: 'Jumlah Rombel', value: totals.classes || activeGroups.length },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white border border-slate-200 rounded-lg p-5"
                >
                  <p className="text-xs text-slate-500">{stat.label}</p>
                  <p className="mt-1.5 text-3xl font-mono font-semibold tabular-nums text-[#0B1F3A]">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Chart */}
            {chartData.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <h2 className="text-base font-semibold text-[#0B1F3A] mb-5">
                  Grafik Peserta Didik per Tingkat Kelas
                </h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="grade" tick={{ fontSize: 12, fill: '#334155' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#334155' }} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="Laki-laki" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Perempuan" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Rekap Tabel Tingkat */}
            {activeSummaries.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    Rekapitulasi Berdasarkan Tingkat Kelas
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Tahun Pelajaran</th>
                        <th className="px-6 py-3 font-semibold">Semester</th>
                        <th className="px-6 py-3 font-semibold">Tingkat</th>
                        <th className="px-6 py-3 font-semibold text-right">Rombel</th>
                        <th className="px-6 py-3 font-semibold text-right">L</th>
                        <th className="px-6 py-3 font-semibold text-right">P</th>
                        <th className="px-6 py-3 font-semibold text-right">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeSummaries.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3 font-mono tabular-nums">{s.academicYear}</td>
                          <td className="px-6 py-3">{s.semester}</td>
                          <td className="px-6 py-3 font-semibold text-[#0B1F3A]">
                            Kelas {s.gradeLevel}
                          </td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums">{s.classCount}</td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums">{s.maleCount}</td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums">{s.femaleCount}</td>
                          <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                            {s.totalCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tabel Rombongan Belajar */}
            {activeGroups.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    Daftar Rombongan Belajar
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                      <tr>
                        <th className="px-6 py-3 font-semibold">Rombel</th>
                        <th className="px-6 py-3 font-semibold">Tingkat</th>
                        <th className="px-6 py-3 font-semibold">Tahun Pelajaran</th>
                        <th className="px-6 py-3 font-semibold">Wali Kelas</th>
                        <th className="px-6 py-3 font-semibold">Ruang</th>
                        <th className="px-6 py-3 font-semibold text-right">L</th>
                        <th className="px-6 py-3 font-semibold text-right">P</th>
                        <th className="px-6 py-3 font-semibold text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeGroups.map((g) => (
                        <tr key={g.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3 font-semibold text-[#0B1F3A]">{g.className}</td>
                          <td className="px-6 py-3">Kelas {g.gradeLevel}</td>
                          <td className="px-6 py-3 font-mono tabular-nums">{g.academicYear}</td>
                          <td className="px-6 py-3">{g.homeroomTeacherName || '—'}</td>
                          <td className="px-6 py-3">{g.roomName || '—'}</td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums">{g.maleCount}</td>
                          <td className="px-6 py-3 text-right font-mono tabular-nums">{g.femaleCount}</td>
                          <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-[#0B1F3A]">
                            {g.totalCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
