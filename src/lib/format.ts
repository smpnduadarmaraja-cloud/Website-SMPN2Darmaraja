export function formatDateId(raw?: string | null): string {
  if (!raw) return '—';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function safeExternalHref(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getYouTubeEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return `https://www.youtube-nocookie.com/embed/${v}`;
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return `https://www.youtube-nocookie.com${parsed.pathname}`;
      }
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.slice(1);
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Admin',
  admin_website: 'Admin Website',
  editor_konten: 'Editor Konten',
  kontributor: 'Kontributor',
};

export const PRIORITY_LABELS: Record<string, { label: string; textClass: string; borderClass: string }> = {
  umum: { label: 'Informasi Umum', textClass: 'text-slate-700', borderClass: 'border-slate-300' },
  penting: { label: 'Informasi Penting', textClass: 'text-amber-800', borderClass: 'border-amber-300' },
  mendesak: { label: 'Informasi Mendesak', textClass: 'text-red-800', borderClass: 'border-red-300' },
};

export const DEFAULT_LOGO_URL = '/assets/aistudio/duraja-01-removebg-preview_2b169c86.png';
