import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Download, Megaphone, Newspaper, Search } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { PRIORITY_LABELS, formatDateId, safeExternalHref } from '../lib/format.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { SafeImage } from '../components/SafeImage.tsx';
import type { AnnouncementItem, NewsItem } from '../types.ts';

const NEWS_CATEGORIES = [
  'Semua',
  'Berita Sekolah',
  'Pengumuman',
  'Kegiatan Sekolah',
  'Prestasi',
  'Informasi Pendidikan',
];

export function NewsListPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Semua');
  const [query, setQuery] = useState('');

  useEffect(() => {
    apiGet<NewsItem[]>('/api/public/news')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((n) => {
      if (category !== 'Semua' && n.category !== category) return false;
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.summary.toLowerCase().includes(q) &&
        !n.content.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [items, category, query]);

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Berita & Informasi' }]}
        kicker="Publikasi Resmi Sekolah"
        title="Arsip Berita dan Informasi"
        description="Kumpulan berita sekolah, laporan kegiatan, prestasi, pengumuman, dan informasi pendidikan SMP Negeri 2 Darmaraja."
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {NEWS_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  category === c
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari berita..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-lg h-72 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Newspaper className="w-5 h-5" />}
            title="Belum Ada Berita Ditemukan"
            description="Publikasi berita resmi akan tampil di sini setelah ditambahkan dan diterbitkan oleh administrator."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((n) => (
              <article
                key={n.id}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10]">
                    <SafeImage src={n.coverImageUrl} alt={n.title} fallbackTitle={n.category} />
                  </div>
                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-[#1D4ED8]">{n.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatDateId(n.publishedAt || n.createdAt)}
                      </span>
                    </div>
                    <h2 className="mt-2 font-serif text-lg font-semibold text-[#0B1F3A] leading-snug line-clamp-2">
                      <Link to={`/berita/${n.slug}`} className="hover:text-[#1D4ED8]">
                        {n.title}
                      </Link>
                    </h2>
                    {n.summary && (
                      <p className="mt-2 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                        {n.summary}
                      </p>
                    )}
                  </div>
                </div>
                <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="truncate">{n.authorName || 'Administrator'}</span>
                  <Link
                    to={`/berita/${n.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] shrink-0"
                  >
                    <span>Baca</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function NewsDetailPage() {
  const { slug } = useParams();
  const [item, setItem] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiGet<NewsItem>(`/api/public/news/${encodeURIComponent(slug)}`)
      .then(setItem)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link
        to="/berita"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Kembali ke Arsip Berita</span>
      </Link>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 animate-pulse h-80" />
      ) : error || !item ? (
        <EmptyState
          icon={<Newspaper className="w-5 h-5" />}
          title="Berita Tidak Ditemukan"
          description={error || 'Artikel yang Anda cari belum dipublikasikan atau telah dihapus.'}
          showAdminHint={false}
        />
      ) : (
        <article className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {item.coverImageUrl && (
            <div className="aspect-[16/9] bg-slate-100">
              <SafeImage src={item.coverImageUrl} alt={item.title} loading="eager" />
            </div>
          )}
          <div className="p-7 sm:p-11">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#1D4ED8]">{item.category}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {formatDateId(item.publishedAt || item.createdAt)}
              </span>
              <span aria-hidden="true">·</span>
              <span>Oleh {item.authorName || 'Administrator'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.viewsCount} kali dibaca</span>
            </div>
            <h1 className="mt-3 font-serif text-2xl sm:text-4xl font-semibold text-[#0B1F3A] leading-tight">
              {item.title}
            </h1>
            {item.summary && (
              <p className="mt-4 text-base text-slate-600 leading-relaxed border-b border-slate-200 pb-6">
                {item.summary}
              </p>
            )}
            <div className="mt-6 font-serif text-base text-slate-800 leading-[1.9] whitespace-pre-line max-w-prose">
              {item.content}
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

export function AnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [priority, setPriority] = useState('semua');

  useEffect(() => {
    apiGet<AnnouncementItem[]>('/api/public/announcements')
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => items.filter((a) => priority === 'semua' || a.priority === priority),
    [items, priority]
  );

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Pengumuman Sekolah' }]}
        kicker="Informasi Resmi"
        title="Pengumuman Sekolah"
        description="Pemberitahuan resmi SMP Negeri 2 Darmaraja dengan penanda tingkat prioritas: Informasi Umum, Informasi Penting, dan Informasi Mendesak."
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center gap-1.5 pb-5 border-b border-slate-200 mb-8 overflow-x-auto">
          {[
            { key: 'semua', label: 'Semua Pengumuman' },
            { key: 'mendesak', label: 'Informasi Mendesak' },
            { key: 'penting', label: 'Informasi Penting' },
            { key: 'umum', label: 'Informasi Umum' },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setPriority(t.key)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                priority === t.key
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-lg h-48 animate-pulse" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="w-5 h-5" />}
            title="Belum Ada Pengumuman"
            description="Pengumuman resmi sekolah beserta lampiran dokumen dapat dipublikasikan melalui Dashboard Administrator."
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((ann) => {
              const p = PRIORITY_LABELS[ann.priority] || PRIORITY_LABELS.umum;
              const href = safeExternalHref(ann.attachmentUrl);
              return (
                <article
                  key={ann.id}
                  className={`bg-white border ${p.borderClass} rounded-lg p-6`}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`font-semibold ${p.textClass}`}>{p.label}</span>
                    {ann.isPinned && (
                      <>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0B1F3A]">Disematkan</span>
                      </>
                    )}
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="text-slate-500 font-mono tabular-nums">
                      {formatDateId(ann.publishedAt || ann.createdAt)}
                    </span>
                    {ann.validUntil && (
                      <>
                        <span className="text-slate-400" aria-hidden="true">·</span>
                        <span className="text-slate-500">
                          Berlaku s.d. {formatDateId(ann.validUntil)}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-2 font-serif text-xl font-semibold text-[#0B1F3A]">
                    {ann.title}
                  </h2>
                  <p className="mt-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {ann.content}
                  </p>
                  {href && (
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{ann.attachmentName || 'Unduh Lampiran'}</span>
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
