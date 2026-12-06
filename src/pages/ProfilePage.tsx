import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, FileText, Network, Trees, UserSquare2 } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import type { PublicStats, SchoolLeadership, SchoolProfile } from '../types.ts';

interface ProfileResponse {
  profile: SchoolProfile | null;
  leadership: SchoolLeadership[];
  stats: PublicStats;
}

export function ProfilePage() {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGet<ProfileResponse>('/api/public/profile')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const p = data?.profile;
  const currentLeader = data?.leadership.find((l) => l.isCurrent) || data?.leadership[0] || null;
  const stats = data?.stats;

  const identityRows = [
    ['Nama Satuan Pendidikan', p?.name || 'SMP NEGERI 2 DARMARAJA'],
    ['NPSN', p?.npsn || 'Belum diisi oleh administrator'],
    ['Jenjang Pendidikan', p?.educationLevel || 'SMP / Sekolah Menengah Pertama'],
    ['Status Sekolah', p?.schoolStatus || 'Negeri'],
    ['Akreditasi', p?.accreditation || 'Belum diisi oleh administrator'],
    ['Alamat Jalan', p?.address || 'Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Provinsi Jawa Barat'],
    ['Desa / Kelurahan', p?.village || 'Desa Neglasari'],
    ['Kecamatan', p?.district || 'Kecamatan Darmaraja'],
    ['Kabupaten / Kota', p?.regency || 'Kabupaten Sumedang'],
    ['Provinsi', p?.province || 'Provinsi Jawa Barat'],
    ['Kode Pos', p?.postalCode || 'Belum diisi'],
    ['Telepon Resmi', p?.phone || 'Belum diisi'],
    ['Email Resmi', p?.email || 'Belum diisi'],
    ['Jam Operasional', p?.operationalHours || 'Belum diisi'],
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Profil Sekolah' }]}
        kicker="Identitas Resmi Satuan Pendidikan"
        title="Profil SMP Negeri 2 Darmaraja"
        description="Informasi lengkap mengenai identitas, sejarah, visi dan misi, tujuan, struktur organisasi, pimpinan, pendidik, sarana prasarana, serta lingkungan sekolah."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 animate-pulse space-y-4">
            <div className="h-5 bg-slate-100 rounded w-1/3" />
            <div className="h-4 bg-slate-100 rounded w-full" />
            <div className="h-4 bg-slate-100 rounded w-2/3" />
          </div>
        ) : (
          <>
            {/* 1. Identitas Sekolah */}
            <section className="bg-white border border-slate-200 rounded-lg p-7 sm:p-9">
              <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A] pb-4 border-b border-slate-200">
                01. Identitas Sekolah
              </h2>
              <dl className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-x-10 divide-y divide-slate-100">
                {identityRows.map(([label, value]) => (
                  <div key={label} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
                    <dt className="text-xs font-medium text-slate-500">{label}</dt>
                    <dd className="text-sm font-medium text-[#0B1F3A] sm:text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* 2. Sejarah Sekolah */}
            <section className="bg-white border border-slate-200 rounded-lg p-7 sm:p-9">
              <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A] pb-4 border-b border-slate-200">
                02. Sejarah Sekolah
              </h2>
              {p?.history ? (
                <div className="mt-5 font-serif text-base text-slate-700 leading-[1.85] max-w-3xl whitespace-pre-line">
                  {p.history}
                </div>
              ) : (
                <div className="mt-6">
                  <EmptyState
                    compact
                    icon={<FileText className="w-5 h-5" />}
                    title="Sejarah Sekolah Belum Diisi"
                    description="Uraian sejarah pendirian dan perkembangan SMP Negeri 2 Darmaraja dapat dilengkapi oleh administrator melalui menu Pengelolaan Halaman Profil."
                  />
                </div>
              )}
            </section>

            {/* 3. Visi, Misi & Tujuan */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white border border-slate-200 rounded-lg p-7">
                <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] pb-3 border-b border-slate-200">
                  03. Visi Sekolah
                </h2>
                <p className="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {p?.vision || 'Visi resmi sekolah belum dimasukkan oleh administrator.'}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-7">
                <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] pb-3 border-b border-slate-200">
                  04. Misi Sekolah
                </h2>
                <p className="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {p?.mission || 'Misi resmi sekolah belum dimasukkan oleh administrator.'}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-7">
                <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] pb-3 border-b border-slate-200">
                  05. Tujuan Sekolah
                </h2>
                <p className="mt-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {p?.goals || 'Tujuan satuan pendidikan belum dimasukkan oleh administrator.'}
                </p>
              </div>
            </section>

            {/* 4. Data Kepala Sekolah */}
            <section className="bg-white border border-slate-200 rounded-lg p-7 sm:p-9">
              <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A] pb-4 border-b border-slate-200">
                06. Data Kepala Sekolah
              </h2>
              {currentLeader ? (
                <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                  <div className="md:col-span-3 aspect-[3/4] rounded-lg overflow-hidden border border-slate-200">
                    <SafeImage
                      src={currentLeader.photoUrl}
                      alt={currentLeader.fullName}
                      fallbackTitle="Foto Kepala Sekolah"
                    />
                  </div>
                  <div className="md:col-span-9 space-y-3">
                    <h3 className="text-xl font-semibold text-[#0B1F3A]">
                      {currentLeader.fullName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-semibold text-[#1D4ED8]">{currentLeader.position}</span>
                      {currentLeader.nip && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">NIP. {currentLeader.nip}</span>
                        </>
                      )}
                      {currentLeader.period && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Masa Tugas: {currentLeader.period}</span>
                        </>
                      )}
                      {currentLeader.education && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Pendidikan: {currentLeader.education}</span>
                        </>
                      )}
                    </div>
                    {currentLeader.greetingText && (
                      <p className="pt-3 font-serif text-sm sm:text-base text-slate-700 leading-[1.85] whitespace-pre-line max-w-3xl">
                        {currentLeader.greetingText}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="mt-6">
                  <EmptyState
                    compact
                    icon={<UserSquare2 className="w-5 h-5" />}
                    title="Data Kepala Sekolah Belum Tersedia"
                    description="Tambahkan nama, foto resmi, NIP (opsional), dan riwayat jabatan kepala sekolah melalui Dashboard Administrator."
                  />
                </div>
              )}
            </section>

            {/* 5. Struktur Organisasi */}
            <section className="bg-white border border-slate-200 rounded-lg p-7 sm:p-9">
              <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A] pb-4 border-b border-slate-200">
                07. Struktur Organisasi
              </h2>
              {p?.orgStructureUrl || p?.orgStructureNotes ? (
                <div className="mt-6 space-y-5">
                  {p.orgStructureUrl && (
                    <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                      <SafeImage
                        src={p.orgStructureUrl}
                        alt="Bagan Struktur Organisasi SMP Negeri 2 Darmaraja"
                        className="w-full max-h-[600px] object-contain mx-auto"
                      />
                    </div>
                  )}
                  {p.orgStructureNotes && (
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line max-w-3xl">
                      {p.orgStructureNotes}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-6">
                  <EmptyState
                    compact
                    icon={<Network className="w-5 h-5" />}
                    title="Bagan Struktur Organisasi Belum Diunggah"
                    description="Unggah gambar bagan struktur organisasi resmi sekolah atau tambahkan keterangan melalui menu Pengelolaan Profil di Administrator."
                  />
                </div>
              )}
            </section>

            {/* 6. Ringkasan Pendidik & Tendik */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-lg p-7 flex flex-col justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#0B1F3A]">
                    08. Pendidik & Tenaga Kependidikan
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Data resmi guru dan staf kependidikan yang dipublikasikan melalui direktori
                    Dapodik sekolah dengan perlindungan data pribadi.
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                    <div>
                      <p className="text-2xl font-mono font-semibold tabular-nums text-[#0B1F3A]">
                        {stats?.teachers ?? 0}
                      </p>
                      <p className="text-xs text-slate-500">Pendidik terdata</p>
                    </div>
                    <div>
                      <p className="text-2xl font-mono font-semibold tabular-nums text-[#0B1F3A]">
                        {stats?.staff ?? 0}
                      </p>
                      <p className="text-xs text-slate-500">Tenaga kependidikan</p>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-[#1D4ED8]">
                  <Link to="/dapodik/pendidik" className="inline-flex items-center gap-1 hover:text-[#0B1F3A]">
                    <span>Lihat Pendidik</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link to="/dapodik/tenaga-kependidikan" className="inline-flex items-center gap-1 hover:text-[#0B1F3A]">
                    <span>Lihat Tendik</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-7 space-y-5">
                <div>
                  <div className="flex items-center gap-2 text-[#0B1F3A]">
                    <Building2 className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                    <h2 className="font-serif text-xl font-semibold">09. Sarana & Prasarana</h2>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {p?.facilitiesSummary ||
                      'Informasi daftar sarana dan prasarana sekolah belum diisi oleh administrator.'}
                  </p>
                  <Link
                    to="/program-kerja/sarpras"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                  >
                    <span>Lihat Program Sarpras</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-[#0B1F3A]">
                    <Trees className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                    <h2 className="font-serif text-xl font-semibold">10. Lingkungan Sekolah</h2>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {p?.environmentSummary ||
                      'Deskripsi lingkungan sekolah belum diisi oleh administrator.'}
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
