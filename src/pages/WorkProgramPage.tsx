import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ClipboardList, Download } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { safeExternalHref } from '../lib/format.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { WorkProgram } from '../types.ts';

const DEPARTMENT_META: Record<
  string,
  { title: string; subtitle: string; overview: string }
> = {
  kurikulum: {
    title: 'Bidang Kurikulum',
    subtitle: 'Program Kerja Wakasek Kurikulum',
    overview:
      'Mengelola perencanaan pembelajaran, pengembangan kurikulum satuan pendidikan, jadwal pelajaran, supervisi akademik, asesmen, dan peningkatan mutu proses belajar mengajar.',
  },
  kesiswaan: {
    title: 'Bidang Kesiswaan',
    subtitle: 'Program Kerja Wakasek Kesiswaan',
    overview:
      'Membina karakter peserta didik, organisasi kesiswaan (OSIS), kegiatan ekstrakurikuler, tata tertib, pengembangan minat bakat, serta pembinaan prestasi siswa.',
  },
  sarpras: {
    title: 'Bidang Sarana dan Prasarana',
    subtitle: 'Program Kerja Sarana & Prasarana',
    overview:
      'Merencanakan, mengadakan, memelihara, dan menginventarisasi fasilitas belajar, ruang kelas, laboratorium, perpustakaan, serta lingkungan sekolah yang aman dan nyaman.',
  },
  humas: {
    title: 'Bidang Hubungan Masyarakat (Humas)',
    subtitle: 'Program Kerja Humas & Kemitraan',
    overview:
      'Mengelola komunikasi resmi sekolah, keterbukaan informasi publik, kerja sama dengan orang tua, komite sekolah, alumni, instansi pemerintah, dan masyarakat sekitar.',
  },
};

const DEPT_KEYS = ['kurikulum', 'kesiswaan', 'sarpras', 'humas'] as const;

export function WorkProgramPage() {
  const { department = 'kurikulum' } = useParams();
  const validDept = DEPARTMENT_META[department] ? department : 'kurikulum';
  const meta = DEPARTMENT_META[validDept];

  const [items, setItems] = useState<WorkProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    apiGet<WorkProgram[]>(`/api/public/work-programs/${validDept}`)
      .then(setItems)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [validDept]);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Program Kerja' }, { label: meta.title }]}
        kicker={meta.subtitle}
        title={meta.title}
        description={meta.overview}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Submenu Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 border-b border-slate-200 mb-8">
          {DEPT_KEYS.map((key) => (
            <Link
              key={key}
              to={`/program-kerja/${key}`}
              className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                key === validDept
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
              }`}
            >
              {DEPARTMENT_META[key].title.replace('Bidang ', '')}
            </Link>
          ))}
        </div>

        {error && (
          <div className="border border-red-200 bg-red-50 text-red-900 rounded-lg p-4 text-sm mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-lg p-8 animate-pulse space-y-3">
                <div className="h-5 bg-slate-100 rounded w-1/3" />
                <div className="h-4 bg-slate-100 rounded w-full" />
                <div className="h-4 bg-slate-100 rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="w-5 h-5" />}
            title={`Belum Ada Program Kerja ${meta.title}`}
            description="Gambaran umum program, tujuan, rencana kegiatan, dokumentasi, laporan hasil pelaksanaan, serta file dokumen yang dapat diunduh akan tampil di sini setelah diinput melalui Dashboard Administrator."
          />
        ) : (
          <div className="space-y-8">
            {items.map((prog, index) => {
              const docHref = safeExternalHref(prog.documentUrl);
              return (
                <article
                  key={prog.id}
                  className="bg-white border border-slate-200 rounded-lg p-7 sm:p-9"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
                    <div>
                      <p className="text-xs font-mono text-slate-500">
                        {String(index + 1).padStart(2, '0')} · {meta.title}
                        {prog.academicYear ? ` · TP ${prog.academicYear}` : ''}
                      </p>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0B1F3A]">
                        {prog.title}
                      </h2>
                    </div>
                    {docHref && (
                      <a
                        href={docHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{prog.documentName || 'Unduh Dokumen Program'}</span>
                      </a>
                    )}
                  </div>

                  <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className={prog.documentationUrl ? 'lg:col-span-8 space-y-5' : 'lg:col-span-12 space-y-5'}>
                      {prog.overview && (
                        <div>
                          <h3 className="text-xs font-semibold text-[#0B1F3A]">Gambaran Umum</h3>
                          <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                            {prog.overview}
                          </p>
                        </div>
                      )}
                      {prog.objectives && (
                        <div>
                          <h3 className="text-xs font-semibold text-[#0B1F3A]">Tujuan Program</h3>
                          <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                            {prog.objectives}
                          </p>
                        </div>
                      )}
                      {prog.actionPlan && (
                        <div>
                          <h3 className="text-xs font-semibold text-[#0B1F3A]">Rencana Kegiatan</h3>
                          <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                            {prog.actionPlan}
                          </p>
                        </div>
                      )}
                      {prog.reportSummary && (
                        <div className="pt-4 border-t border-slate-100">
                          <h3 className="text-xs font-semibold text-[#0B1F3A]">
                            Laporan / Hasil Pelaksanaan
                          </h3>
                          <p className="mt-1.5 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                            {prog.reportSummary}
                          </p>
                        </div>
                      )}
                    </div>

                    {prog.documentationUrl && (
                      <div className="lg:col-span-4">
                        <div className="aspect-[4/3] rounded-md overflow-hidden border border-slate-200">
                          <SafeImage
                            src={prog.documentationUrl}
                            alt={prog.documentationCaption || prog.title}
                          />
                        </div>
                        {prog.documentationCaption && (
                          <p className="mt-2 text-xs font-serif italic text-slate-500">
                            {prog.documentationCaption}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
