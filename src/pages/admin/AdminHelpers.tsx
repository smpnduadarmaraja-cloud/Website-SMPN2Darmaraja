import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiGet, apiSend, apiUploadFile } from '../../lib/api.ts';
import { formatBytes, safeExternalHref } from '../../lib/format.ts';
import type { MediaFile, RoleCode } from '../../types.ts';

export interface ToastMessage {
  type: 'success' | 'error';
  text: string;
}

export function ToastBanner({
  toast,
  onClose,
}: {
  toast: ToastMessage | null;
  onClose: () => void;
}) {
  if (!toast) return null;
  return (
    <div
      role="status"
      className={`mb-5 px-4 py-3 rounded-md border text-sm flex items-center justify-between gap-3 ${
        toast.type === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
          : 'bg-red-50 border-red-200 text-red-900'
      }`}
    >
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup notifikasi"
        className="opacity-70 hover:opacity-100 cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  onCancel,
  onConfirm,
  busy,
}: {
  open: boolean;
  title: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
  busy?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-[#061325]/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-md bg-red-50 text-red-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3A]">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Menghapus...' : 'Ya, Hapus'}
          </button>
        </div>
      </div>
    </div>
  );
}

interface FileUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string, meta?: MediaFile) => void;
  getToken: () => Promise<string | null>;
  accept?: string;
  category?: string;
  helperText?: string;
  isImage?: boolean;
}

export function FileUploadField({
  label,
  value,
  onChange,
  getToken,
  accept = 'image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.mp4,.webm,.mp3,.m4a,.wav',
  category = 'umum',
  helperText,
  isImage = false,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setErr(null);
    setUploading(true);
    try {
      const token = await getToken();
      if (!token) throw new Error('Sesi autentikasi berakhir.');
      const uploaded = await apiUploadFile<MediaFile>(file, category, token, label);
      onChange(uploaded.publicUrl, uploaded);
    } catch (e: any) {
      setErr(e.message || 'Gagal mengunggah file.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const previewHref = safeExternalHref(value);

  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Tempel URL file (https://...) atau unggah file"
          className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
        />
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{uploading ? 'Mengunggah...' : 'Unggah'}</span>
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Hapus tautan file"
            className="px-2.5 py-2 text-xs text-slate-600 hover:text-red-700 border border-slate-300 rounded-md cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {helperText && <p className="mt-1 text-[11px] text-slate-500">{helperText}</p>}
      {err && <p className="mt-1 text-xs text-red-700">{err}</p>}
      {previewHref && isImage && (
        <div className="mt-2 inline-block border border-slate-200 rounded p-1 bg-slate-50">
          <img
            src={previewHref}
            alt="Pratinjau"
            referrerPolicy="no-referrer"
            className="h-20 w-auto object-contain rounded-xs"
          />
        </div>
      )}
      {previewHref && !isImage && (
        <a
          href={previewHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1.5 inline-flex items-center gap-1 text-xs text-[#1D4ED8] hover:underline"
        >
          <span>Lihat file terlampir</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}

export interface CrudField {
  name: string;
  label: string;
  type:
    | 'text'
    | 'textarea'
    | 'number'
    | 'date'
    | 'select'
    | 'datalist'
    | 'checkbox'
    | 'image'
    | 'file';
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
  helperText?: string;
  defaultValue?: any;
  fullWidth?: boolean;
  uploadCategory?: string;
  accept?: string;
  fillFileNameField?: string;
  fillFileTypeField?: string;
  fillFileSizeField?: string;
  adminOnly?: boolean;
}

export interface CrudColumn {
  key: string;
  label: string;
  render?: (row: any) => React.ReactNode;
  align?: 'left' | 'right';
}

interface GenericCrudManagerProps {
  title: string;
  description: string;
  endpoint: string;
  fields: CrudField[];
  columns: CrudColumn[];
  getToken: () => Promise<string | null>;
  roleCode: RoleCode;
  canDeleteRoles?: RoleCode[];
  canEditRoles?: RoleCode[];
  onDataChanged?: () => void;
  hasStatus?: boolean;
  extraBanner?: React.ReactNode;
  renderExtraInModal?: (row: any, reload: () => void) => React.ReactNode;
}

export function GenericCrudManager({
  title,
  description,
  endpoint,
  fields,
  columns,
  getToken,
  roleCode,
  canDeleteRoles = ['super_admin', 'admin_website', 'editor_konten'],
  canEditRoles = ['super_admin', 'admin_website', 'editor_konten', 'kontributor'],
  onDataChanged,
  hasStatus = true,
  extraBanner,
  renderExtraInModal,
}: GenericCrudManagerProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [viewRow, setViewRow] = useState<any | null>(null);
  const [formState, setFormState] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canDelete = canDeleteRoles.includes(roleCode);
  const canEdit = canEditRoles.includes(roleCode);
  const canPublish = roleCode !== 'kontributor';

  const loadRows = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const data = await apiGet<any[]>(endpoint, token);
      setRows(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Gagal memuat data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRows();
  }, [endpoint]);

  const buildDefaults = () => {
    const obj: Record<string, any> = {};
    for (const f of fields) {
      if (f.defaultValue !== undefined) obj[f.name] = f.defaultValue;
      else if (f.type === 'checkbox') obj[f.name] = false;
      else if (f.type === 'number') obj[f.name] = 0;
      else obj[f.name] = '';
    }
    if (hasStatus) obj.status = canPublish ? 'published' : 'draft';
    return obj;
  };

  const openCreate = () => {
    setEditingRow(null);
    setFormState(buildDefaults());
    setModalOpen(true);
  };

  const openEdit = (row: any) => {
    setEditingRow(row);
    const next: Record<string, any> = {};
    for (const f of fields) {
      next[f.name] = row[f.name] ?? (f.type === 'checkbox' ? false : f.type === 'number' ? 0 : '');
    }
    if (hasStatus) next.status = row.status || 'draft';
    setFormState(next);
    setModalOpen(true);
  };

  const handleSave = async (targetStatus?: 'published' | 'draft') => {
    for (const f of fields) {
      if (f.required && !String(formState[f.name] ?? '').trim()) {
        setToast({ type: 'error', text: `Kolom "${f.label}" wajib diisi.` });
        return;
      }
    }
    setSaving(true);
    try {
      const token = await getToken();
      const payload = { ...formState };
      if (hasStatus) {
        payload.status = canPublish ? targetStatus || formState.status || 'published' : 'draft';
      }
      if (editingRow) {
        await apiSend(`${endpoint}/${editingRow.id}`, 'PUT', payload, token);
        setToast({ type: 'success', text: 'Data berhasil diperbarui.' });
      } else {
        await apiSend(endpoint, 'POST', payload, token);
        setToast({
          type: 'success',
          text:
            payload.status === 'draft'
              ? 'Data berhasil disimpan sebagai draft.'
              : 'Data berhasil ditambahkan dan dipublikasikan.',
        });
      }
      setModalOpen(false);
      await loadRows();
      onDataChanged?.();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Gagal menyimpan data.' });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (row: any, nextStatus: 'published' | 'draft') => {
    if (!canPublish) return;
    try {
      const token = await getToken();
      await apiSend(`${endpoint}/${row.id}`, 'PUT', { ...row, status: nextStatus }, token);
      setToast({
        type: 'success',
        text:
          nextStatus === 'published'
            ? 'Konten dipublikasikan.'
            : 'Konten dipindahkan ke draft.',
      });
      await loadRows();
      onDataChanged?.();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Gagal mengubah status.' });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const token = await getToken();
      await apiSend(`${endpoint}/${deleteTarget.id}`, 'DELETE', undefined, token);
      setToast({ type: 'success', text: 'Data berhasil dihapus.' });
      setDeleteTarget(null);
      await loadRows();
      onDataChanged?.();
    } catch (err: any) {
      setToast({ type: 'error', text: err.message || 'Gagal menghapus data.' });
    } finally {
      setDeleting(false);
    }
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (hasStatus && statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q));
    });
  }, [rows, search, statusFilter, hasStatus]);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#0B1F3A]">{title}</h1>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Data</span>
          </button>
        )}
      </div>

      {extraBanner}
      <ToastBanner toast={toast} onClose={() => setToast(null)} />

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-t-lg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari data..."
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-md focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-3">
          {hasStatus && (
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-md text-xs">
              {[
                { k: 'all' as const, l: 'Semua' },
                { k: 'published' as const, l: 'Terbit' },
                { k: 'draft' as const, l: 'Draft' },
              ].map((st) => (
                <button
                  key={st.k}
                  type="button"
                  onClick={() => setStatusFilter(st.k)}
                  className={`px-2.5 py-1 rounded font-medium cursor-pointer ${
                    statusFilter === st.k ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {st.l}
                </button>
              ))}
            </div>
          )}
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {filteredRows.length} data
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border-x border-b border-slate-200 rounded-b-lg overflow-x-auto">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            <div className="h-4 bg-slate-100 rounded w-full" />
            <div className="h-4 bg-slate-100 rounded w-5/6" />
            <div className="h-4 bg-slate-100 rounded w-4/6" />
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada data tersimpan.</p>
            <p className="text-xs text-slate-500 mt-1">
              Klik tombol &ldquo;Tambah Data&rdquo; untuk memasukkan informasi resmi sekolah.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-4 py-3 font-semibold whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : ''
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
                {hasStatus && <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>}
                <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 align-top ${
                        col.align === 'right' ? 'text-right font-mono tabular-nums' : ''
                      }`}
                    >
                      {col.render ? col.render(row) : String(row[col.key] ?? '—') || '—'}
                    </td>
                  ))}
                  {hasStatus && (
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      {canPublish ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleQuickStatus(
                              row,
                              row.status === 'published' ? 'draft' : 'published'
                            )
                          }
                          title="Klik untuk ubah status publikasi"
                          className={`text-xs font-semibold underline decoration-dotted cursor-pointer ${
                            row.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {row.status === 'published' ? 'Dipublikasikan' : 'Draft'}
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-semibold ${
                            row.status === 'published' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {row.status === 'published' ? 'Dipublikasikan' : 'Draft'}
                        </span>
                      )}
                    </td>
                  )}
                  <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setViewRow(row)}
                        title="Lihat detail"
                        className="p-1.5 text-slate-500 hover:text-[#0B1F3A] hover:bg-slate-100 rounded cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => openEdit(row)}
                          title="Edit"
                          className="p-1.5 text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50 rounded cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          title="Hapus"
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* View Detail Modal */}
      {viewRow && (
        <div
          className="fixed inset-0 z-50 bg-[#061325]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewRow(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-white rounded-lg border border-slate-200 shadow-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-base font-semibold text-[#0B1F3A]">Detail Data</h2>
              <button
                type="button"
                onClick={() => setViewRow(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {fields.map((f) => {
                const val = viewRow[f.name];
                return (
                  <div key={f.name} className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <dt className="text-xs font-semibold text-slate-500">{f.label}</dt>
                    <dd className="sm:col-span-2 text-slate-800 whitespace-pre-line break-words">
                      {f.type === 'checkbox'
                        ? val
                          ? 'Ya'
                          : 'Tidak'
                        : f.type === 'image' && safeExternalHref(val)
                        ? (
                          <img
                            src={safeExternalHref(val)!}
                            alt={f.label}
                            className="max-h-40 rounded border border-slate-200"
                          />
                        )
                        : f.type === 'file' && safeExternalHref(val)
                        ? (
                          <a
                            href={safeExternalHref(val)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1D4ED8] underline"
                          >
                            {val}
                          </a>
                        )
                        : String(val ?? '—') || '—'}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061325]/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-lg border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-slate-200 flex items-center justify-between z-10">
              <h2 className="text-base font-semibold text-[#0B1F3A]">
                {editingRow ? `Edit ${title}` : `Tambah ${title}`}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fields.map((f) => {
                if (f.adminOnly && !['super_admin', 'admin_website'].includes(roleCode)) {
                  return null;
                }
                const span = f.fullWidth || f.type === 'textarea' || f.type === 'image' || f.type === 'file' ? 'sm:col-span-2' : '';
                if (f.type === 'checkbox') {
                  return (
                    <div key={f.name} className={`${span} flex items-start gap-2.5 pt-1`}>
                      <input
                        id={`field-${f.name}`}
                        type="checkbox"
                        checked={Boolean(formState[f.name])}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [f.name]: e.target.checked }))
                        }
                        className="mt-1 rounded border-slate-300 text-[#1D4ED8]"
                      />
                      <label htmlFor={`field-${f.name}`} className="text-xs text-slate-700 cursor-pointer">
                        <span className="font-semibold block">{f.label}</span>
                        {f.helperText && <span className="text-slate-500">{f.helperText}</span>}
                      </label>
                    </div>
                  );
                }
                if (f.type === 'image' || f.type === 'file') {
                  return (
                    <div key={f.name} className={span}>
                      <FileUploadField
                        label={f.label}
                        value={formState[f.name] || ''}
                        isImage={f.type === 'image'}
                        accept={f.accept || (f.type === 'image' ? 'image/*' : undefined)}
                        category={f.uploadCategory || 'umum'}
                        helperText={f.helperText}
                        getToken={getToken}
                        onChange={(url, meta) => {
                          setFormState((prev) => {
                            const next = { ...prev, [f.name]: url };
                            if (meta) {
                              if (f.fillFileNameField && !next[f.fillFileNameField]) {
                                next[f.fillFileNameField] = meta.originalName;
                              }
                              if (f.fillFileTypeField) {
                                next[f.fillFileTypeField] = meta.fileExt || 'PDF';
                              }
                              if (f.fillFileSizeField) {
                                next[f.fillFileSizeField] = meta.sizeBytes || 0;
                              }
                            }
                            return next;
                          });
                        }}
                      />
                    </div>
                  );
                }
                if (f.type === 'textarea') {
                  return (
                    <div key={f.name} className={span}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {f.label} {f.required && <span className="text-red-600">*</span>}
                      </label>
                      <textarea
                        rows={4}
                        value={formState[f.name] ?? ''}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [f.name]: e.target.value }))
                        }
                        placeholder={f.placeholder}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                      />
                      {f.helperText && <p className="mt-1 text-[11px] text-slate-500">{f.helperText}</p>}
                    </div>
                  );
                }
                if (f.type === 'select') {
                  return (
                    <div key={f.name} className={span}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {f.label} {f.required && <span className="text-red-600">*</span>}
                      </label>
                      <select
                        value={formState[f.name] ?? ''}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [f.name]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                      >
                        {(f.options || []).map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      {f.helperText && <p className="mt-1 text-[11px] text-slate-500">{f.helperText}</p>}
                    </div>
                  );
                }
                if (f.type === 'datalist') {
                  const listId = `dl-${f.name}`;
                  return (
                    <div key={f.name} className={span}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        {f.label} {f.required && <span className="text-red-600">*</span>}
                      </label>
                      <input
                        type="text"
                        list={listId}
                        value={formState[f.name] ?? ''}
                        onChange={(e) =>
                          setFormState((prev) => ({ ...prev, [f.name]: e.target.value }))
                        }
                        placeholder={f.placeholder}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                      />
                      <datalist id={listId}>
                        {(f.options || []).map((o) => (
                          <option key={o.value} value={o.value} />
                        ))}
                      </datalist>
                      {f.helperText && <p className="mt-1 text-[11px] text-slate-500">{f.helperText}</p>}
                    </div>
                  );
                }
                return (
                  <div key={f.name} className={span}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {f.label} {f.required && <span className="text-red-600">*</span>}
                    </label>
                    <input
                      type={f.type}
                      value={formState[f.name] ?? ''}
                      onChange={(e) =>
                        setFormState((prev) => ({
                          ...prev,
                          [f.name]: f.type === 'number' ? Number(e.target.value) : e.target.value,
                        }))
                      }
                      placeholder={f.placeholder}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:border-[#1D4ED8] focus:outline-none"
                    />
                    {f.helperText && <p className="mt-1 text-[11px] text-slate-500">{f.helperText}</p>}
                  </div>
                );
              })}

              {editingRow && renderExtraInModal && (
                <div className="sm:col-span-2 pt-4 border-t border-slate-200">
                  {renderExtraInModal(editingRow, loadRows)}
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Batal
              </button>
              {hasStatus && (
                <button
                  type="button"
                  onClick={() => handleSave('draft')}
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:border-[#0B1F3A] rounded-md cursor-pointer disabled:opacity-60"
                >
                  Simpan sebagai Draft
                </button>
              )}
              {(!hasStatus || canPublish) && (
                <button
                  type="button"
                  onClick={() => handleSave('published')}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{saving ? 'Menyimpan...' : hasStatus ? 'Publikasikan' : 'Simpan'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Data"
        message={`Apakah Anda yakin ingin menghapus data "${
          deleteTarget?.title || deleteTarget?.fullName || deleteTarget?.name || deleteTarget?.className || ''
        }"? Tindakan ini tidak dapat dibatalkan.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        busy={deleting}
      />
    </div>
  );
}

export function MediaSizeBadge({ bytes }: { bytes?: number }) {
  return <span className="font-mono tabular-nums text-xs text-slate-500">{formatBytes(bytes)}</span>;
}
