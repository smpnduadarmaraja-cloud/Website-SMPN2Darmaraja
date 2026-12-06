import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, ClipboardCheck, Download, MapPin } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { formatDateId, safeExternalHref } from '../lib/format.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import { LightboxModal } from '../components/LightboxModal.tsx';
import type { AssessmentItem } from '../types.ts';

const SECTION_TABS = [
  { key: 'semua', label: 'Semua' },
  { key: 'informasi', label: 'Informasi' },
  { key: 'jadwal', label: 'Jadwal' },
  { key: 'pengumuman', label: 'Pengumuman' },
  { key: 'tata_tertib', label: 'Tata Tertib' },
  { key: 'ruang', label: 'Ruang Asesmen' },
  { key: 'dokumen', label: 'Unduhan' },
  { key: 'arsip', label: 'Arsip' },
  { key: 'galeri', label: 'Galeri' },
];

const DEFAULT_CATEGORIES = [
  'Semua',
  'Asesmen Sumatif',
  'Asesmen Tengah Semester',
  'Asesmen Akhir Semester',
  'Asesmen Lainnya',
];

const SECTION_LABELS: Record<string, string> = {
  informasi: 'Informasi Pelaksanaan',
  jadwal: 'Jadwal Asesmen',
  pengumuman: 'Pengumuman Asesmen',
  tata_tertib: 'Tata Tertib Peserta',
  ruang: 'Informasi Ruang',
  dokumen: 'Dokumen Unduhan',
  arsip: 'Arsip Kegiatan',
  galeri: 'Galeri Dokumentasi',
};

export function AssessmentPage() {
  const [items, setItems] = useState<AssessmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState('semua');
  const [category, setCategory] = useState('Semua');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    apiGet<AssessmentItem[]>('/api/public/assessments')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    items.forEach((i) => i.category && set.add(i.category));
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchSec = section === 'semua' || item.sectionType === section;
      const matchCat = category === 'Semua' || item.category === category;
      return matchSec && matchCat;
    });
  }, [items, section, category]);

  const galleryItems = useMemo(
    () =>
      filtered
        .filter((i) => i.imageUrl)
        .map((i) => ({
          id: i.id,
          title: i.title,
          caption: i.description,
          category: i.category,
          eventDate: i.scheduleDate,
          mediaType: 'photo' as const,
          mediaUrl: i.imageUrl,
        })),
    [filtered]
  );

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Asesmen' }]}
        kicker="Evaluasi & Penilaian Pendidikan"
        title="Asesmen Sekolah"
        description="Informasi pelaksanaan, jadwal, pengumuman, tata tertib peserta, pembagian ruang, dokumen unduhan, arsip kegiatan, serta dokumentasi asesmen. Jenis dan nama asesmen dapat disesuaikan administrator sesuai kebijakan sekolah."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Category selector & Section Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 mb-8">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SECTION_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setSection(t.key)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  section === t.key
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter kategori asesmen"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md shrink-0"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'Semua' ? 'Semua Kategori Arsip' : c}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg h-56 animate-pulse" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardCheck className="w-5 h-5" />}
            title="Belum Ada Data Asesmen Dipublikasikan"
            description="Jadwal, tata tertib, informasi ruang, dokumen unduhan, dan arsip Asesmen Sumatif / Tengah Semester / Akhir Semester akan tampil di sini setelah ditambahkan administrator."
          />
        ) : section === 'galeri' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {galleryItems.map((g, idx) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group text-left bg-white border border-slate-200 rounded-lg overflow-hidden cursor-pointer"
              >
                <div className="aspect-[4/3]">
                  <SafeImage src={g.mediaUrl} alt={g.title} />
                </div>
                <div className="p-4">
                  <p className="text-xs text-[#1D4ED8] font-medium">{g.category}</p>
                  <h3 className="mt-1 text-sm font-semibold text-[#0B1F3A]">{g.title}</h3>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const docHref = safeExternalHref(item.documentUrl);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#1D4ED8]">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{SECTION_LABELS[item.sectionType] || item.sectionType}</span>
                      {item.academicYear && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">TP {item.academicYear}</span>
                        </>
                      )}
                      {item.semester && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Semester {item.semester}</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-[#0B1F3A]">{item.title}</h2>
                    {item.description && (
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                        {item.description}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                      {item.scheduleDate && (
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {formatDateId(item.scheduleDate)}
                          {item.scheduleTime ? ` (${item.scheduleTime})` : ''}
                        </span>
                      )}
                      {item.roomInfo && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                          {item.roomInfo}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-start lg:items-end gap-3 shrink-0">
                    {item.imageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          const idx = galleryItems.findIndex((g) => g.id === item.id);
                          if (idx >= 0) setLightboxIdx(idx);
                        }}
                        className="w-36 aspect-[4/3] rounded-md overflow-hidden border border-slate-200 cursor-pointer"
                      >
                        <SafeImage src={item.imageUrl} alt={item.title} />
                      </button>
                    )}
                    {docHref && (
                      <a
                        href={docHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.documentName || 'Unduh Dokumen'}</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <LightboxModal
        items={galleryItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onNavigate={setLightboxIdx}
      />
    </div>
  );
}
