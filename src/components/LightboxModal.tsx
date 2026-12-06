import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatDateId, getYouTubeEmbedUrl, safeExternalHref } from '../lib/format.ts';

export interface LightboxMedia {
  id: number;
  title: string;
  caption?: string;
  category?: string;
  eventDate?: string;
  mediaType: 'photo' | 'video';
  mediaUrl?: string;
  videoEmbedUrl?: string;
}

interface LightboxModalProps {
  items: LightboxMedia[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onNavigate,
}: LightboxModalProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && items.length > 1) {
        onNavigate((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft' && items.length > 1) {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      }
    };
    document.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [activeIndex, items.length, onClose, onNavigate]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const current = items[activeIndex];
  const ytEmbed = getYouTubeEmbedUrl(current.videoEmbedUrl || current.mediaUrl);
  const directMedia = safeExternalHref(current.mediaUrl);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#061325]/92 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup tampilan penuh"
        className="fixed top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <X className="w-5 h-5" />
      </button>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex - 1 + items.length) % items.length);
            }}
            aria-label="Media sebelumnya"
            className="fixed left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigate((activeIndex + 1) % items.length);
            }}
            aria-label="Media berikutnya"
            className="fixed right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      <div
        className="w-full max-w-4xl bg-[#0B1F3A] border border-white/15 rounded-lg overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-black flex items-center justify-center aspect-video max-h-[70vh] w-full">
          {current.mediaType === 'video' ? (
            ytEmbed ? (
              <iframe
                src={ytEmbed}
                title={current.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : directMedia ? (
              <video src={directMedia} controls className="w-full h-full object-contain" />
            ) : (
              <p className="text-sm text-slate-300">Tautan video tidak tersedia.</p>
            )
          ) : directMedia ? (
            <img
              src={directMedia}
              alt={current.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          ) : (
            <p className="text-sm text-slate-300">Foto belum tersedia.</p>
          )}
        </div>
        <div className="px-6 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">{current.title}</h3>
            {current.caption && <p className="text-sm text-slate-300 mt-1">{current.caption}</p>}
            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-400">
              {current.category && <span>{current.category}</span>}
              {current.category && current.eventDate && <span aria-hidden="true">·</span>}
              {current.eventDate && <span>{formatDateId(current.eventDate)}</span>}
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
            {activeIndex + 1} / {items.length}
          </span>
        </div>
      </div>
    </div>
  );
}
