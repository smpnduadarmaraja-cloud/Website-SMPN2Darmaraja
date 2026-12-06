import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Download, ExternalLink, FileText, Film, Search } from 'lucide-react';
import { apiGet, apiSend } from '../lib/api.ts';
import {
  formatBytes,
  formatDateId,
  getYouTubeEmbedUrl,
  safeExternalHref,
} from '../lib/format.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { LearningDocument, LearningMedia, TeachingMaterial } from '../types.ts';

interface HubData {
  documents: LearningDocument[];
  materials: TeachingMaterial[];
  media: LearningMedia[];
}

export function LearningHubPage() {
  const [params, setParams] = useSearchParams();
  const initialTab = params.get('tab');
  const [tab, setTab] = useState<'perangkat' | 'bahan' | 'media'>(
    initialTab === 'bahan' || initialTab === 'media' ? initialTab : 'perangkat'
  );
  const [data, setData] = useState<HubData>({ documents: [], materials: [], media: [] });
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [grade, setGrade] = useState('Semua');
  const [semester, setSemester] = useState('Semua');
  const [subFilter, setSubFilter] = useState('Semua');

  useEffect(() => {
    const t = params.get('tab');
    if (t === 'perangkat' || t === 'bahan' || t === 'media') {
      setTab(t);
    }
  }, [params]);

  useEffect(() => {
    apiGet<HubData>('/api/public/learning-hub')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const switchTab = (next: 'perangkat' | 'bahan' | 'media') => {
    setTab(next);
    setSubFilter('Semua');
    setParams({ tab: next });
  };

  const track = (type: string, id: number) => {
    apiSend(`/api/public/track-download/${type}/${id}`, 'POST').catch(() => {});
  };

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.documents.filter((d) => {
      if (grade !== 'Semua' && d.gradeLevel !== grade) return false;
      if (semester !== 'Semua' && d.semester !== semester) return false;
      if (subFilter !== 'Semua' && d.docType !== subFilter) return false;
      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !d.subject.toLowerCase().includes(q) &&
        !d.description.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [data.documents, query, grade, semester, subFilter]);

  const filteredMaterials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.materials.filter((m) => {
      if (grade !== 'Semua' && m.gradeLevel !== grade) return false;
      if (semester !== 'Semua' && m.semester !== semester) return false;
      if (subFilter !== 'Semua' && m.fileFormat !== subFilter) return false;
      if (
        q &&
        !m.title.toLowerCase().includes(q) &&
        !m.subject.toLowerCase().includes(q) &&
        !m.topic.toLowerCase().includes(q) &&
        !m.description.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [data.materials, query, grade, semester, subFilter]);

  const filteredMedia = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.media.filter((m) => {
      if (grade !== 'Semua' && m.gradeLevel !== grade) return false;
      if (semester !== 'Semua' && m.semester !== semester) return false;
      if (subFilter !== 'Semua' && m.mediaType !== subFilter) return false;
      if (
        q &&
        !m.title.toLowerCase().includes(q) &&
        !m.subject.toLowerCase().includes(q) &&
        !m.description.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [data.media, query, grade, semester, subFilter]);

  const subOptions =
    tab === 'perangkat'
      ? ['Semua', 'CP', 'ATP', 'KKTP', 'Prota', 'Promes', 'Modul Ajar', 'Lainnya']
      : tab === 'bahan'
      ? ['Semua', 'PDF', 'DOCX', 'PPTX', 'XLSX']
      : [
          'Semua',
          'Video Pembelajaran',
          'Presentasi',
          'Gambar Edukasi',
          'Infografis',
          'Audio Pembelajaran',
          'Tautan Interaktif',
        ];

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Pusat Sumber Belajar Digital' }]}
        kicker="Repositori Pendidikan Digital"
        title="Pusat Sumber Belajar Digital"
        description="Akses perangkat pembelajaran guru, bahan ajar kelas VII–IX (PDF, DOCX, PPTX, XLSX), serta media pembelajaran interaktif. Pengunggahan dokumen hanya tersedia bagi administrator dan pengguna berwenang."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* 3 Main Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8" role="tablist">
          {[
            {
              key: 'perangkat' as const,
              title: 'A. Perangkat Pembelajaran',
              count: data.documents.length,
              icon: <FileText className="w-4 h-4" />,
            },
            {
              key: 'bahan' as const,
              title: 'B. Bahan Ajar',
              count: data.materials.length,
              icon: <BookOpen className="w-4 h-4" />,
            },
            {
              key: 'media' as const,
              title: 'C. Media Pembelajaran',
              count: data.media.length,
              icon: <Film className="w-4 h-4" />,
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => switchTab(item.key)}
              className={`px-5 py-4 rounded-lg border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                tab === item.key
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-[#0B1F3A] border-slate-200 hover:border-[#1D4ED8]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={tab === item.key ? 'text-[#DFBE63]' : 'text-[#1D4ED8]'}>
                  {item.icon}
                </span>
                <span className="text-sm font-semibold truncate">{item.title}</span>
              </div>
              <span
                className={`text-xs font-mono tabular-nums shrink-0 ${
                  tab === item.key ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search & Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul, mata pelajaran, atau topik..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <select
            value={subFilter}
            onChange={(e) => setSubFilter(e.target.value)}
            aria-label="Filter jenis"
            className="lg:col-span-3 px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
          >
            {subOptions.map((o) => (
              <option key={o} value={o}>
                {o === 'Semua'
                  ? tab === 'perangkat'
                    ? 'Semua Jenis Perangkat'
                    : tab === 'bahan'
                    ? 'Semua Format File'
                    : 'Semua Jenis Media'
                  : o}
              </option>
            ))}
          </select>
          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            aria-label="Filter kelas"
            className="lg:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
          >
            <option value="Semua">Semua Kelas</option>
            <option value="VII">Kelas VII</option>
            <option value="VIII">Kelas VIII</option>
            <option value="IX">Kelas IX</option>
            <option value="Umum">Umum</option>
          </select>
          <select
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            aria-label="Filter semester"
            className="lg:col-span-2 px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
          >
            <option value="Semua">Semua Semester</option>
            <option value="Ganjil">Ganjil</option>
            <option value="Genap">Genap</option>
            <option value="Tahunan">Tahunan</option>
          </select>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg h-56 animate-pulse" />
        ) : tab === 'perangkat' ? (
          filteredDocs.length === 0 ? (
            <EmptyState
              icon={<FileText className="w-5 h-5" />}
              title="Belum Ada Perangkat Pembelajaran"
              description="Dokumen CP, ATP, KKTP, Program Tahunan, Program Semester, dan Modul Ajar dapat diunggah oleh administrator atau pendidik berwenang."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {filteredDocs.map((doc) => {
                const href = safeExternalHref(doc.fileUrl);
                return (
                  <div
                    key={doc.id}
                    className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#1D4ED8]">{doc.docType}</span>
                        {doc.subject && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{doc.subject}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>Kelas {doc.gradeLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>Semester {doc.semester}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{doc.fileType}</span>
                        {doc.fileSize > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatBytes(doc.fileSize)}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-[#0B1F3A]">{doc.title}</h3>
                      {doc.description && (
                        <p className="mt-1 text-sm text-slate-600">{doc.description}</p>
                      )}
                      <p className="mt-2 text-xs text-slate-500">
                        Diunggah oleh {doc.uploaderName || 'Administrator'} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatDateId(doc.createdAt)}
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono tabular-nums">{doc.downloadCount}</span> unduhan
                      </p>
                    </div>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => track('learning-document', doc.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Lihat / Unduh</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : tab === 'bahan' ? (
          filteredMaterials.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-5 h-5" />}
              title="Belum Ada Bahan Ajar"
              description="Bahan ajar mata pelajaran untuk Kelas VII, VIII, dan IX dalam format PDF, DOCX, PPTX, atau XLSX akan tampil di sini setelah diunggah administrator."
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
              {filteredMaterials.map((mat) => {
                const href = safeExternalHref(mat.fileUrl);
                return (
                  <div
                    key={mat.id}
                    className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#1D4ED8]">
                          {mat.subject || 'Umum'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Kelas {mat.gradeLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>Semester {mat.semester}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{mat.fileFormat}</span>
                        {mat.fileSize > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatBytes(mat.fileSize)}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-[#0B1F3A]">{mat.title}</h3>
                      {mat.topic && (
                        <p className="mt-0.5 text-xs font-medium text-slate-700">
                          Topik: {mat.topic}
                        </p>
                      )}
                      {mat.description && (
                        <p className="mt-1 text-sm text-slate-600">{mat.description}</p>
                      )}
                      <p className="mt-2 text-xs text-slate-500">
                        Pengunggah: {mat.uploaderName || 'Administrator'} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatDateId(mat.createdAt)}
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono tabular-nums">{mat.downloadCount}</span> unduhan
                      </p>
                    </div>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => track('teaching-material', mat.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Lihat / Unduh</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : filteredMedia.length === 0 ? (
          <EmptyState
            icon={<Film className="w-5 h-5" />}
            title="Belum Ada Media Pembelajaran"
            description="Video pembelajaran, presentasi, gambar edukasi, infografis, audio pembelajaran, dan tautan sumber belajar interaktif dapat ditambahkan melalui Dashboard Administrator."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMedia.map((med) => {
              const ytEmbed = getYouTubeEmbedUrl(med.externalLink || med.mediaUrl);
              const href = safeExternalHref(med.externalLink || med.mediaUrl);
              return (
                <article
                  key={med.id}
                  className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-video bg-slate-100">
                      {ytEmbed ? (
                        <iframe
                          src={ytEmbed}
                          title={med.title}
                          className="w-full h-full"
                          loading="lazy"
                          allowFullScreen
                        />
                      ) : (
                        <SafeImage
                          src={med.thumbnailUrl || (med.mediaType.includes('Gambar') || med.mediaType.includes('Infografis') ? med.mediaUrl : '')}
                          alt={med.title}
                          fallbackTitle={med.mediaType}
                        />
                      )}
                    </div>
                    <div className="p-5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#1D4ED8]">{med.mediaType}</span>
                        {med.subject && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{med.subject}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>Kls {med.gradeLevel}</span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-[#0B1F3A]">{med.title}</h3>
                      {med.description && (
                        <p className="mt-1.5 text-sm text-slate-600 line-clamp-3">
                          {med.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>{med.uploaderName || 'Administrator'}</span>
                    {href && (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => track('learning-media', med.id)}
                        className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                      >
                        <span>Buka Media</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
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
