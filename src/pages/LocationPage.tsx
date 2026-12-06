import React, { useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { useSite } from '../context/SiteContext.tsx';
import { safeExternalHref } from '../lib/format.ts';
import { PageHeader } from '../components/PageHeader.tsx';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface ResolvedPlace {
  lat: number;
  lng: number;
  name: string;
  formattedAddress: string;
  googleMapsUri?: string;
  source: 'admin' | 'places_api';
}

interface InnerMapProps {
  adminLat: number | null;
  adminLng: number | null;
  adminZoom: number;
  searchQuery: string;
  schoolName: string;
  schoolAddress: string;
  onResolved: (place: ResolvedPlace | null) => void;
}

function SchoolMapCanvas({
  adminLat,
  adminLng,
  adminZoom,
  searchQuery,
  schoolName,
  schoolAddress,
  onResolved,
}: InnerMapProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [resolved, setResolved] = useState<ResolvedPlace | null>(() =>
    adminLat !== null && adminLng !== null
      ? {
          lat: adminLat,
          lng: adminLng,
          name: schoolName,
          formattedAddress: schoolAddress,
          source: 'admin',
        }
      : null
  );
  const [infoOpen, setInfoOpen] = useState(true);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const onResolvedRef = useRef(onResolved);
  onResolvedRef.current = onResolved;
  const lastFetchedKeyRef = useRef<string>('');
  const [retryCounter, setRetryCounter] = useState(0);

  // Sync admin-configured coordinates directly if supplied
  useEffect(() => {
    if (adminLat !== null && adminLng !== null) {
      const next: ResolvedPlace = {
        lat: adminLat,
        lng: adminLng,
        name: schoolName,
        formattedAddress: schoolAddress,
        source: 'admin',
      };
      setResolved(next);
      setLookupError(null);
      onResolvedRef.current(next);
      if (map) {
        map.panTo({ lat: adminLat, lng: adminLng });
        map.setZoom(adminZoom || 16);
      }
    }
  }, [adminLat, adminLng, adminZoom, schoolName, schoolAddress, map]);

  // Otherwise resolve school pin live via Places API (New) Place.searchByText
  useEffect(() => {
    if (adminLat !== null && adminLng !== null) return;
    if (!placesLib || !searchQuery.trim()) return;

    const requestKey = `${searchQuery.trim()}::${retryCounter}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    setSearching(true);
    setLookupError(null);

    const runLookup = async () => {
      try {
        const PlaceClass = (placesLib as unknown as {
          Place?: {
            searchByText: (req: {
              textQuery: string;
              fields: string[];
              language?: string;
              region?: string;
              maxResultCount?: number;
            }) => Promise<{ places?: Array<Record<string, any>> }>;
          };
        }).Place;

        if (!PlaceClass?.searchByText) {
          throw new Error('Places API (New) tidak tersedia pada sesi ini.');
        }

        const response = await PlaceClass.searchByText({
          textQuery: searchQuery.trim(),
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
          language: 'id',
          region: 'ID',
          maxResultCount: 1,
        });

        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;

        const first = response?.places?.[0];
        const loc = first?.location;
        if (first && loc) {
          const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
          const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            const next: ResolvedPlace = {
              lat,
              lng,
              name: String(first.displayName || schoolName),
              formattedAddress: String(first.formattedAddress || schoolAddress),
              googleMapsUri: first.googleMapsURI ? String(first.googleMapsURI) : undefined,
              source: 'places_api',
            };
            setResolved(next);
            setInfoOpen(true);
            onResolvedRef.current(next);
            if (map) {
              map.panTo({ lat, lng });
              map.setZoom(adminZoom || 16);
            }
            return;
          }
        }

        setLookupError(
          'Titik koordinat otomatis tidak ditemukan. Administrator dapat memasukkan koordinat Latitude & Longitude secara manual di menu Profil & Lokasi (/admin).'
        );
      } catch (err: any) {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        const msg = String(err?.message || err || '');
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429') ||
          msg.includes('Quota')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setLookupError(
          'Pencarian titik lokasi Google Maps sedang tidak tersedia. Gunakan tombol "Buka di Google Maps" atau atur koordinat manual di Dashboard Administrator.'
        );
      } finally {
        if (!cancelled) setSearching(false);
      }
    };

    runLookup();
    return () => {
      cancelled = true;
    };
  }, [adminLat, adminLng, adminZoom, placesLib, searchQuery, schoolName, schoolAddress, map, retryCounter]);

  const fallbackViewCenter = { lat: -6.9, lng: 107.6 }; // Broad West Java region framing until pin resolves

  return (
    <div className="relative h-[460px] w-full rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={resolved ? { lat: resolved.lat, lng: resolved.lng } : fallbackViewCenter}
        defaultZoom={resolved ? adminZoom || 16 : 9}
        gestureHandling="cooperative"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        className="w-full h-full"
      >
        {resolved && (
          <AdvancedMarker
            position={{ lat: resolved.lat, lng: resolved.lng }}
            title={resolved.name}
            onClick={() => setInfoOpen(true)}
          >
            <Pin background="#0B1F3A" borderColor="#DFBE63" glyphColor="#FFFFFF" />
          </AdvancedMarker>
        )}

        {resolved && infoOpen && (
          <InfoWindow
            position={{ lat: resolved.lat, lng: resolved.lng }}
            onCloseClick={() => setInfoOpen(false)}
          >
            <div className="max-w-xs p-1 text-slate-900">
              <p className="text-sm font-bold text-[#0B1F3A]">{resolved.name}</p>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {resolved.formattedAddress}
              </p>
              <p className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-500">
                {resolved.lat.toFixed(6)}, {resolved.lng.toFixed(6)}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                Sumber:{' '}
                {resolved.source === 'admin'
                  ? 'Koordinat dikonfigurasi administrator'
                  : 'Google Maps Places API'}
              </p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>

      {searching && (
        <div className="absolute top-3 left-3 bg-white/95 border border-slate-200 rounded-md px-3 py-1.5 text-xs text-slate-700 shadow-xs">
          Memuat titik lokasi sekolah...
        </div>
      )}

      {lookupError && (
        <div className="absolute bottom-3 inset-x-3 bg-white/95 border border-amber-300 rounded-md px-4 py-3 text-xs text-amber-950 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>{lookupError}</span>
          <button
            type="button"
            onClick={() => setRetryCounter((c) => c + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0B1F3A] bg-amber-100 hover:bg-amber-200 rounded cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function LocationPage() {
  const { profile } = useSite();
  const [resolvedPlace, setResolvedPlace] = useState<ResolvedPlace | null>(null);

  const schoolName = profile?.name || 'SMP Negeri 2 Darmaraja';
  const schoolAddress =
    profile?.address ||
    'Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Provinsi Jawa Barat';
  const mapQuery =
    profile?.mapQuery ||
    'SMP Negeri 2 Darmaraja, Jalan Pataruman, Desa Neglasari, Kecamatan Darmaraja, Kabupaten Sumedang, Jawa Barat';

  const hasAdminCoords =
    typeof profile?.mapLatitude === 'number' &&
    typeof profile?.mapLongitude === 'number' &&
    Number.isFinite(profile.mapLatitude) &&
    Number.isFinite(profile.mapLongitude);

  const directionsHref = resolvedPlace?.googleMapsUri
    ? resolvedPlace.googleMapsUri
    : hasAdminCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${profile!.mapLatitude},${profile!.mapLongitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

  return (
    <div>
      <PageHeader
        breadcrumbs={[{ label: 'Lokasi & Kontak' }]}
        kicker="Alamat & Akses Resmi"
        title="Lokasi SMP Negeri 2 Darmaraja"
        description="Alamat lengkap, peta lokasi interaktif Google Maps, petunjuk menuju sekolah, dan informasi kontak resmi yang dapat dikonfigurasi oleh administrator."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Google Map */}
          <div className="lg:col-span-8 space-y-4">
            {MAPS_API_KEY ? (
              <APIProvider apiKey={MAPS_API_KEY} language="id" region="ID" libraries={['marker', 'places']}>
                <SchoolMapCanvas
                  adminLat={hasAdminCoords ? profile!.mapLatitude : null}
                  adminLng={hasAdminCoords ? profile!.mapLongitude : null}
                  adminZoom={profile?.mapZoom || 16}
                  searchQuery={mapQuery}
                  schoolName={schoolName}
                  schoolAddress={schoolAddress}
                  onResolved={setResolvedPlace}
                />
              </APIProvider>
            ) : (
              <div className="h-[460px] w-full rounded-lg border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center p-8 text-center">
                <MapPin className="w-8 h-8 text-slate-400 mb-3" />
                <h2 className="text-base font-semibold text-[#0B1F3A]">
                  Kunci API Google Maps Belum Dikonfigurasi
                </h2>
                <p className="mt-2 text-sm text-slate-600 max-w-md">
                  Atur variabel <code className="font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code>{' '}
                  untuk menampilkan peta interaktif langsung di halaman ini, atau buka lokasi melalui
                  tautan Google Maps di bawah.
                </p>
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Buka di Google Maps</span>
                </a>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-[#0B1F3A]">
                    Petunjuk Menuju Sekolah
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {profile?.mapDirections ||
                      'Petunjuk arah rinci (rute kendaraan umum atau patokan wilayah) dapat ditambahkan oleh administrator melalui menu Profil & Lokasi di Dashboard Administrator.'}
                  </p>
                </div>
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md whitespace-nowrap shrink-0 self-start"
                >
                  <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Buka di Google Maps</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Official Contact Details */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <h2 className="font-serif text-xl font-semibold text-[#0B1F3A] pb-3 border-b border-slate-200">
                Informasi Kontak Resmi
              </h2>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Alamat Lengkap</p>
                  <p className="mt-0.5 text-sm text-[#0B1F3A] leading-relaxed">{schoolAddress}</p>
                  {profile?.postalCode && (
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      Kode Pos {profile.postalCode}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Telepon Resmi</p>
                  <p className="mt-0.5 text-sm text-[#0B1F3A] font-mono tabular-nums">
                    {profile?.phone || 'Belum diisi oleh administrator'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Email Resmi</p>
                  <p className="mt-0.5 text-sm text-[#0B1F3A] break-all">
                    {profile?.email || 'Belum diisi oleh administrator'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#1D4ED8] mt-1 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-slate-500">Jam Layanan Sekolah</p>
                  <p className="mt-0.5 text-sm text-[#0B1F3A]">
                    {profile?.operationalHours || 'Belum diisi oleh administrator'}
                  </p>
                </div>
              </div>

              {(resolvedPlace || hasAdminCoords) && (
                <div className="pt-4 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-500">Koordinat Peta</p>
                  <p className="mt-0.5 text-xs font-mono tabular-nums text-slate-700">
                    {(resolvedPlace?.lat ?? profile?.mapLatitude)?.toFixed(6)},{' '}
                    {(resolvedPlace?.lng ?? profile?.mapLongitude)?.toFixed(6)}
                  </p>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-sm font-semibold text-[#0B1F3A] pb-2.5 border-b border-slate-100">
                Media Sosial Resmi
              </h3>
              <ul className="mt-3 space-y-2 text-sm">
                {[
                  ['Facebook', profile?.socialFacebook],
                  ['Instagram', profile?.socialInstagram],
                  ['YouTube', profile?.socialYoutube],
                  ['TikTok', profile?.socialTiktok],
                ]
                  .filter(([, url]) => Boolean(safeExternalHref(url)))
                  .map(([label, url]) => (
                    <li key={label}>
                      <a
                        href={safeExternalHref(url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#1D4ED8] hover:text-[#0B1F3A] font-medium"
                      >
                        <span>{label}</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                {!safeExternalHref(profile?.socialFacebook) &&
                  !safeExternalHref(profile?.socialInstagram) &&
                  !safeExternalHref(profile?.socialYoutube) &&
                  !safeExternalHref(profile?.socialTiktok) && (
                    <li className="text-xs text-slate-500">
                      Tautan media sosial resmi belum ditambahkan administrator.
                    </li>
                  )}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
