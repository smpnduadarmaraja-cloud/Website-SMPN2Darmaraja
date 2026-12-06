import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  DatabaseBackup,
  ExternalLink,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { apiGet, apiSend, apiUploadFile } from '../../lib/api.ts';
import {
  DEFAULT_LOGO_URL,
  ROLE_LABELS,
  formatBytes,
  formatDateId,
  safeExternalHref,
} from '../../lib/format.ts';
import {
  ConfirmDialog,
  FileUploadField,
  ToastBanner,
  type ToastMessage,
} from './AdminHelpers.tsx';
import type { AdminUser, MediaFile, RoleCode, RoleRecord, SchoolProfile } from '../../types.ts';

interface ProfileEditorProps {
  section: 'identity' | 'profile_page' | 'contact_map';
  getToken: () => Promise<string | null>;
  roleCode: RoleCode;
  onSaved: () => void;
}

export function ProfileSettingsEditor({
  section,
  getToken,
  roleCode,
  onSaved,
}: ProfileEditorProps) {
  const [form, setForm] = useState<Partial<SchoolProfile>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const readOnly = !['super_admin', 'admin_website'].includes(roleCode);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        const data = await apiGet<SchoolProfile>('/api/admin/profile', token);
        setForm(data || {});
      } catch (err: any) {
        setToast({ type: 'error', text: err.message });
      } finally {
        setLoading(false);
      }
    })();
  }, [getToken]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    setSaving(true);
    setToast(null);
    try {
      const token = await getToken();
      const updated = await apiSend<SchoolProfile>('/api/admin/profile', 'PUT', form, token);
      setForm(updated);
      setToast({ type: 'success', text: 'Perubahan profil sekolah berhasil disimpan.' });
      onSaved();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Gagal menyimpan perubahan.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="bg-white border border-slate-200 rounded-lg p-8 animate-pulse h-64" />;
  }

  const heading =
    section === 'identity'
      ? {
          t: 'Identitas, Logo & Teks Hero Sekolah',
          d: 'Kelola nama resmi, NPSN, akreditasi, logo resmi sekolah, serta teks judul & semboyan awal pada bagian Hero.',
        }
      : section === 'profile_page'
      ? {
          t: 'Pengelolaan Halaman Profil Lengkap',
          d: 'Perbarui sejarah sekolah, visi, misi, tujuan, bagan struktur organisasi, sarana prasarana, dan lingkungan sekolah.',
        }
      : {
          t: 'Kontak Sekolah, Media Sosial & Lokasi Peta',
          d: 'Atur alamat lengkap, nomor telepon, email resmi, jam layanan, media sosial, dan koordinat Google Maps.',
        };

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#0B1F3A]">{heading.t}</h1>
          <p className="mt-1 text-sm text-slate-600">{heading.d}</p>
        </div>
        {!readOnly && (
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer disabled:opacity-60 self-start"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
          </button>
        )}
      </div>

      {readOnly && (
        <div className="border border-amber-200 bg-amber-50 text-amber-900 text-xs rounded-md px-4 py-3">
          Peran Anda ({ROLE_LABELS[roleCode]}) hanya dapat melihat pengaturan ini. Hubungi Super
          Admin atau Admin Website untuk melakukan perubahan.
        </div>
      )}

      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      <div className="bg-white border border-slate-200 rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        {section === 'identity' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Resmi Sekolah
              </label>
              <input
                type="text"
                disabled={readOnly}
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">NPSN</label>
              <input
                type="text"
                disabled={readOnly}
                placeholder="Masukkan NPSN resmi sekolah"
                value={form.npsn || ''}
                onChange={(e) => setForm({ ...form, npsn: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Akreditasi
              </label>
              <input
                type="text"
                disabled={readOnly}
                placeholder="Contoh: A / B (sesuai SK resmi)"
                value={form.accreditation || ''}
                onChange={(e) => setForm({ ...form, accreditation: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Status & Jenjang
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.schoolStatus || ''}
                  onChange={(e) => setForm({ ...form, schoolStatus: e.target.value })}
                  placeholder="Negeri"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.educationLevel || ''}
                  onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                  placeholder="SMP"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Keterangan Singkat Sekolah
              </label>
              <textarea
                rows={2}
                disabled={readOnly}
                value={form.shortDescription || ''}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="md:col-span-2 pt-3 border-t border-slate-100">
              <FileUploadField
                label="Logo Resmi SMP Negeri 2 Darmaraja"
                value={form.logoUrl || DEFAULT_LOGO_URL}
                onChange={(url) => setForm({ ...form, logoUrl: url || DEFAULT_LOGO_URL })}
                getToken={getToken}
                accept="image/png,image/jpeg,image/webp"
                category="logo"
                isImage
                helperText="Gunakan logo resmi sekolah (PNG transparan disarankan). Untuk mengembalikan logo bawaan yang telah diunggah, klik tombol di bawah."
              />
              {!readOnly && form.logoUrl !== DEFAULT_LOGO_URL && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoUrl: DEFAULT_LOGO_URL })}
                  className="mt-2 inline-flex items-center gap-1 text-xs text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Gunakan logo resmi awal</span>
                </button>
              )}
            </div>
            <div className="md:col-span-2 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Judul Atas Hero
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.heroTitle || ''}
                  onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Judul Utama Hero
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.heroSubtitle || ''}
                  onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Semboyan / Tagline Hero
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.heroTagline || ''}
                  onChange={(e) => setForm({ ...form, heroTagline: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={readOnly}
                    checked={Boolean(form.heroTaglineConfirmed)}
                    onChange={(e) =>
                      setForm({ ...form, heroTaglineConfirmed: e.target.checked })
                    }
                  />
                  <span>
                    Konfirmasi sebagai slogan resmi sekolah (menghilangkan catatan teks awal di
                    beranda)
                  </span>
                </label>
              </div>
            </div>
          </>
        )}

        {section === 'profile_page' && (
          <>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sejarah Singkat / Lengkap Sekolah
              </label>
              <textarea
                rows={5}
                disabled={readOnly}
                placeholder="Tuliskan sejarah resmi pendirian SMP Negeri 2 Darmaraja..."
                value={form.history || ''}
                onChange={(e) => setForm({ ...form, history: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Visi Sekolah
              </label>
              <textarea
                rows={3}
                disabled={readOnly}
                placeholder="Masukkan visi resmi sekolah..."
                value={form.vision || ''}
                onChange={(e) => setForm({ ...form, vision: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Misi Sekolah
              </label>
              <textarea
                rows={5}
                disabled={readOnly}
                placeholder="1. ...\n2. ..."
                value={form.mission || ''}
                onChange={(e) => setForm({ ...form, mission: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tujuan Sekolah
              </label>
              <textarea
                rows={5}
                disabled={readOnly}
                placeholder="Uraikan tujuan satuan pendidikan..."
                value={form.goals || ''}
                onChange={(e) => setForm({ ...form, goals: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="md:col-span-2 pt-3 border-t border-slate-100">
              <FileUploadField
                label="Gambar Bagan Struktur Organisasi"
                value={form.orgStructureUrl || ''}
                onChange={(url) => setForm({ ...form, orgStructureUrl: url })}
                getToken={getToken}
                accept="image/*"
                category="profil"
                isImage
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Keterangan Struktur Organisasi
              </label>
              <textarea
                rows={3}
                disabled={readOnly}
                value={form.orgStructureNotes || ''}
                onChange={(e) => setForm({ ...form, orgStructureNotes: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ringkasan Sarana & Prasarana
              </label>
              <textarea
                rows={4}
                disabled={readOnly}
                placeholder="Masukkan daftar fasilitas nyata yang dimiliki sekolah..."
                value={form.facilitiesSummary || ''}
                onChange={(e) => setForm({ ...form, facilitiesSummary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Deskripsi Lingkungan Sekolah
              </label>
              <textarea
                rows={4}
                disabled={readOnly}
                placeholder="Gambaran kondisi lingkungan belajar sekolah..."
                value={form.environmentSummary || ''}
                onChange={(e) => setForm({ ...form, environmentSummary: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </>
        )}

        {section === 'contact_map' && (
          <>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Alamat Lengkap
              </label>
              <input
                type="text"
                disabled={readOnly}
                value={form.address || ''}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Desa</label>
              <input
                type="text"
                disabled={readOnly}
                value={form.village || ''}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kecamatan</label>
              <input
                type="text"
                disabled={readOnly}
                value={form.district || ''}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kabupaten</label>
              <input
                type="text"
                disabled={readOnly}
                value={form.regency || ''}
                onChange={(e) => setForm({ ...form, regency: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Provinsi & Kode Pos
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  disabled={readOnly}
                  value={form.province || ''}
                  onChange={(e) => setForm({ ...form, province: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
                <input
                  type="text"
                  disabled={readOnly}
                  placeholder="Kode Pos"
                  value={form.postalCode || ''}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor Telepon Resmi
              </label>
              <input
                type="text"
                disabled={readOnly}
                placeholder="(0261) ..."
                value={form.phone || ''}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Resmi Sekolah
              </label>
              <input
                type="email"
                disabled={readOnly}
                placeholder="email resmi sekolah"
                value={form.email || ''}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jam Operasional / Layanan
              </label>
              <input
                type="text"
                disabled={readOnly}
                placeholder="Contoh: Senin–Jumat, 07.00–14.30 WIB"
                value={form.operationalHours || ''}
                onChange={(e) => setForm({ ...form, operationalHours: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>

            <div className="md:col-span-2 pt-3 border-t border-slate-100">
              <h2 className="text-sm font-semibold text-[#0B1F3A] mb-3">
                Konfigurasi Google Maps
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Latitude (Opsional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    disabled={readOnly}
                    placeholder="Kosongkan untuk auto-cari"
                    value={form.mapLatitude ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        mapLatitude: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Longitude (Opsional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    disabled={readOnly}
                    placeholder="Kosongkan untuk auto-cari"
                    value={form.mapLongitude ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        mapLongitude: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tingkat Zoom (5–20)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={20}
                    disabled={readOnly}
                    value={form.mapZoom ?? 16}
                    onChange={(e) => setForm({ ...form, mapZoom: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kueri Pencarian Google Maps (jika koordinat dikosongkan)
                  </label>
                  <input
                    type="text"
                    disabled={readOnly}
                    value={form.mapQuery || ''}
                    onChange={(e) => setForm({ ...form, mapQuery: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Petunjuk Menuju Sekolah
                  </label>
                  <textarea
                    rows={3}
                    disabled={readOnly}
                    placeholder="Tuliskan rute perjalanan atau patokan menuju SMP Negeri 2 Darmaraja..."
                    value={form.mapDirections || ''}
                    onChange={(e) => setForm({ ...form, mapDirections: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2 pt-3 border-t border-slate-100">
              <h2 className="text-sm font-semibold text-[#0B1F3A] mb-3">Media Sosial Resmi</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  ['socialFacebook', 'URL Facebook Resmi'],
                  ['socialInstagram', 'URL Instagram Resmi'],
                  ['socialYoutube', 'URL YouTube Resmi'],
                  ['socialTiktok', 'URL TikTok Resmi'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {label}
                    </label>
                    <input
                      type="url"
                      disabled={readOnly}
                      placeholder="https://..."
                      value={(form as any)[key] || ''}
                      onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </form>
  );
}

export function WebsiteAppearanceView({
  getToken,
  roleCode,
  onSaved,
}: {
  getToken: () => Promise<string | null>;
  roleCode: RoleCode;
  onSaved: () => void;
}) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const readOnly = !['super_admin', 'admin_website'].includes(roleCode);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        const rows = await apiGet<Array<{ key: string; value: string }>>(
          '/api/admin/settings',
          token
        );
        const map: Record<string, string> = {};
        rows.forEach((r) => (map[r.key] = r.value));
        setSettings(map);
      } finally {
        setLoading(false);
      }
    })();
  }, [getToken]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = await getToken();
      await apiSend('/api/admin/settings', 'PUT', { settings }, token);
      setToast({ type: 'success', text: 'Pengaturan tampilan berhasil disimpan.' });
      onSaved();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="bg-white border border-slate-200 rounded-lg h-48 animate-pulse" />;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#0B1F3A]">
            Pengaturan Tampilan Website
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Atur tahun pelajaran aktif, tampilan statistik pengunjung, bilah pengumuman, dan durasi
            carousel hero.
          </p>
        </div>
        {!readOnly && (
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        )}
      </div>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5 max-w-2xl">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Tahun Pelajaran Aktif
          </label>
          <input
            type="text"
            disabled={readOnly}
            placeholder="Contoh: 2026/2027"
            value={settings.academic_year_active || ''}
            onChange={(e) => setSettings({ ...settings, academic_year_active: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Durasi Pergantian Slide Hero (milidetik)
          </label>
          <input
            type="number"
            min={3000}
            max={20000}
            step={500}
            disabled={readOnly}
            value={settings.hero_autoplay_ms || '6000'}
            onChange={(e) => setSettings({ ...settings, hero_autoplay_ms: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
          />
        </div>
        {[
          {
            key: 'show_visitor_stats',
            label: 'Tampilkan blok Statistik Website pada halaman Beranda',
          },
          {
            key: 'announcement_ticker_enabled',
            label: 'Tampilkan bilah Pengumuman Penting/Mendesak di bawah header',
          },
          {
            key: 'show_hero_tagline_notice',
            label: 'Tampilkan catatan penjelas untuk semboyan awal (jika belum dikonfirmasi)',
          },
        ].map((item) => (
          <label key={item.key} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              disabled={readOnly}
              checked={(settings[item.key] ?? 'true') !== 'false'}
              onChange={(e) =>
                setSettings({ ...settings, [item.key]: e.target.checked ? 'true' : 'false' })
              }
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
    </form>
  );
}

export function MediaFilesManager({
  getToken,
  roleCode,
}: {
  getToken: () => Promise<string | null>;
  roleCode: RoleCode;
}) {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [category, setCategory] = useState('umum');
  const [filterCat, setFilterCat] = useState('semua');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaFile | null>(null);
  const canDelete = ['super_admin', 'admin_website'].includes(roleCode);

  const load = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      setFiles(await apiGet<MediaFile[]>('/api/admin/files', token));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setUploading(true);
    setToast(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Sesi berakhir.');
      await apiUploadFile(fileList[0], category, token);
      setToast({ type: 'success', text: 'File berhasil diunggah.' });
      await load();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const token = await getToken();
      await apiSend(`/api/admin/files/${deleteTarget.id}`, 'DELETE', undefined, token);
      setDeleteTarget(null);
      setToast({ type: 'success', text: 'File berhasil dihapus dari server.' });
      await load();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard?.writeText(url).then(() => {
      setToast({ type: 'success', text: `URL disalin: ${url}` });
    });
  };

  const categories = ['semua', 'umum', 'logo', 'profil', 'galeri', 'berita', 'dokumen', 'pembelajaran', 'asesmen'];
  const shown = files.filter((f) => filterCat === 'semua' || f.category === filterCat);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#0B1F3A]">Pengelolaan File Media</h1>
        <p className="mt-1 text-sm text-slate-600">
          Unggah foto (JPG/PNG/WEBP, maks. 8 MB), dokumen (PDF/DOCX/PPTX/XLSX, maks. 25–30 MB),
          audio (MP3/WAV), atau video (MP4/WEBM, maks. 50 MB).
        </p>
      </div>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          {categories.filter((c) => c !== 'semua').map((c) => (
            <option key={c} value={c} className="capitalize">
              Kategori: {c}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>{uploading ? 'Mengunggah...' : 'Pilih & Unggah File'}</span>
          <input
            type="file"
            className="hidden"
            disabled={uploading}
            accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.mp4,.webm,.mp3,.m4a,.wav"
            onChange={(e) => handleUpload(e.target.files)}
          />
        </label>
        <div className="sm:ml-auto">
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            aria-label="Filter kategori file"
            className="px-3 py-2 text-xs border border-slate-200 rounded-md bg-slate-50"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'semua' ? 'Semua Kategori' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        {loading ? (
          <div className="p-8 animate-pulse h-40" />
        ) : shown.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Belum ada file yang diunggah pada kategori ini.
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Pratinjau</th>
                <th className="px-4 py-3 font-semibold">Nama File</th>
                <th className="px-4 py-3 font-semibold">Kategori</th>
                <th className="px-4 py-3 font-semibold text-right">Ukuran</th>
                <th className="px-4 py-3 font-semibold">Tanggal</th>
                <th className="px-4 py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((f) => {
                const isImg = f.mimeType.startsWith('image/');
                const href = safeExternalHref(f.publicUrl);
                return (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      {isImg && href ? (
                        <img
                          src={href}
                          alt={f.originalName}
                          className="w-12 h-10 object-cover rounded border border-slate-200"
                        />
                      ) : (
                        <span className="inline-block px-2 py-1 text-[11px] font-mono bg-slate-100 text-slate-700 rounded">
                          {f.fileExt || 'FILE'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[#0B1F3A] max-w-xs truncate">{f.originalName}</p>
                      <p className="text-[11px] font-mono text-slate-400 truncate max-w-xs">
                        {f.publicUrl}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 capitalize text-xs text-slate-600">{f.category}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-xs">
                      {formatBytes(f.sizeBytes)}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-xs text-slate-500">
                      {formatDateId(f.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => copyUrl(f.publicUrl)}
                          title="Salin URL"
                          className="p-1.5 text-slate-500 hover:text-[#0B1F3A] rounded cursor-pointer"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        {href && (
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Buka file"
                            className="p-1.5 text-slate-500 hover:text-[#1D4ED8] rounded"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(f)}
                            title="Hapus file"
                            className="p-1.5 text-slate-500 hover:text-red-700 rounded cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus File dari Server"
        message={`File "${deleteTarget?.originalName || ''}" akan dihapus permanen. Pastikan tidak sedang dipakai pada halaman aktif.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export function UsersRolesManager({
  getToken,
  currentUserId,
}: {
  getToken: () => Promise<string | null>;
  currentUserId: number;
}) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [roleCode, setRoleCode] = useState<RoleCode>('editor_konten');
  const [password, setPassword] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await apiGet<{ roles: RoleRecord[]; users: AdminUser[] }>(
        '/api/admin/users',
        token
      );
      setUsers(res.users);
      setRoles(res.roles);
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = await getToken();
      await apiSend(
        '/api/admin/users',
        'POST',
        { email, displayName, roleCode, password: password || '' },
        token
      );
      setEmail('');
      setDisplayName('');
      setPassword('');
      setToast({ type: 'success', text: 'Pengguna berhasil ditambahkan.' });
      await load();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const updateUserRole = async (u: AdminUser, nextRole: RoleCode, nextActive: boolean) => {
    try {
      const token = await getToken();
      await apiSend(
        `/api/admin/users/${u.id}`,
        'PUT',
        { displayName: u.displayName, roleCode: nextRole, isActive: nextActive },
        token
      );
      setToast({ type: 'success', text: 'Hak akses pengguna diperbarui.' });
      await load();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    }
  };

  const removeUser = async () => {
    if (!deleteTarget) return;
    try {
      const token = await getToken();
      await apiSend(`/api/admin/users/${deleteTarget.id}`, 'DELETE', undefined, token);
      setDeleteTarget(null);
      setToast({ type: 'success', text: 'Pengguna berhasil dihapus.' });
      await load();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#0B1F3A]">
          Pengguna & Hak Akses (RBAC)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Kelola akun Google resmi atau akun operator lokal (kata sandi di-hash dengan scrypt di
          server). Hanya akun yang terdaftar di sini yang dapat masuk ke halaman administrator.
        </p>
      </div>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      {/* Role matrix */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {roles.map((r) => (
          <div key={r.id} className="bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-[#0B1F3A]">{r.name}</h3>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">{r.description}</p>
          </div>
        ))}
      </div>

      {/* Add User Form */}
      <form
        onSubmit={addUser}
        className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email Akun *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="guru@gmail.com"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Tampilan</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Nama lengkap"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Peran</label>
          <select
            value={roleCode}
            onChange={(e) => setRoleCode(e.target.value as RoleCode)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
          >
            <option value="super_admin">Super Admin</option>
            <option value="admin_website">Admin Website</option>
            <option value="editor_konten">Editor Konten</option>
            <option value="kontributor">Kontributor</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Sandi Lokal (Opsional, ≥8)
          </label>
          <input
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Kosongkan utk Google"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md h-[38px] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Akun</span>
        </button>
      </form>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        {loading ? (
          <div className="p-8 animate-pulse h-32" />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="px-4 py-3 font-semibold">Nama & Email</th>
                <th className="px-4 py-3 font-semibold">Peran</th>
                <th className="px-4 py-3 font-semibold">Metode Login</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0B1F3A]">{u.displayName}</p>
                    <p className="text-xs font-mono text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      disabled={u.id === currentUserId}
                      value={u.roleCode}
                      onChange={(e) =>
                        updateUserRole(u, e.target.value as RoleCode, Boolean(u.isActive))
                      }
                      className="px-2.5 py-1 text-xs border border-slate-200 rounded bg-white disabled:opacity-60"
                    >
                      <option value="super_admin">Super Admin</option>
                      <option value="admin_website">Admin Website</option>
                      <option value="editor_konten">Editor Konten</option>
                      <option value="kontributor">Kontributor</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    Google Sign-In{u.hasLocalPassword ? ' · Sandi Lokal' : ''}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={u.id === currentUserId}
                      onClick={() => updateUserRole(u, u.roleCode, !u.isActive)}
                      className={`text-xs font-semibold cursor-pointer disabled:cursor-default ${
                        u.isActive ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== currentUserId && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
                        className="p-1.5 text-slate-500 hover:text-red-700 rounded cursor-pointer"
                        title="Hapus akun"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Akses Pengguna"
        message={`Cabut dan hapus akses akun "${deleteTarget?.email || ''}" dari sistem administrator?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={removeUser}
      />
    </div>
  );
}

export function BackupView({ getToken }: { getToken: () => Promise<string | null> }) {
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const downloadBackup = async () => {
    setBusy(true);
    setToast(null);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/backup', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Gagal membuat file cadangan.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-smpn2-darmaraja-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setToast({
        type: 'success',
        text: 'File cadangan JSON (seluruh 24 tabel database) berhasil diunduh.',
      });
    } catch (err: any) {
      setToast({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#0B1F3A]">
          Pencadangan Data (Backup)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ekspor seluruh 24 tabel basis data SMP Negeri 2 Darmaraja ke dalam format JSON terstruktur
          (tanpa menyertakan hash kata sandi akun) untuk arsip rutin tahun pelajaran atau migrasi
          hosting.
        </p>
      </div>
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-sm font-semibold text-[#0B1F3A]">Ekspor Snapshot Database</h2>
        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
          Disarankan melakukan backup berkala setiap bulan atau sebelum pergantian tahun pelajaran,
          serta mencadangkan folder <code className="font-mono">public/uploads/</code> yang berisi
          foto dan dokumen unggahan.
        </p>
        <button
          type="button"
          onClick={downloadBackup}
          disabled={busy}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122C52] rounded-md cursor-pointer disabled:opacity-60"
        >
          <DatabaseBackup className="w-4 h-4" />
          <span>{busy ? 'Menyiapkan Backup...' : 'Unduh Backup JSON'}</span>
        </button>
      </div>
    </div>
  );
}
