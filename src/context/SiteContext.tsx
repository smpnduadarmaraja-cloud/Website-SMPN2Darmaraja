import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiGet, apiSend } from '../lib/api.ts';
import type { EducationLink, PublicStats, SchoolProfile } from '../types.ts';

interface SiteContextValue {
  profile: SchoolProfile | null;
  settings: Record<string, string>;
  stats: PublicStats | null;
  educationLinks: EducationLink[];
  loading: boolean;
  refreshSite: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<SchoolProfile | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [educationLinks, setEducationLinks] = useState<EducationLink[]>([]);
  const [loading, setLoading] = useState(true);
  const visitRecordedRef = useRef(false);

  const refreshSite = useCallback(async () => {
    try {
      const [profileRes, linksRes] = await Promise.all([
        apiGet<{
          profile: SchoolProfile | null;
          settings: Record<string, string>;
          stats: PublicStats;
        }>('/api/public/profile'),
        apiGet<EducationLink[]>('/api/public/education-links'),
      ]);
      setProfile(profileRes.profile);
      setSettings(profileRes.settings || {});
      setStats(profileRes.stats);
      setEducationLinks(linksRes || []);
    } catch (err) {
      console.error('Failed to load site metadata:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSite();
    if (!visitRecordedRef.current) {
      visitRecordedRef.current = true;
      apiSend('/api/public/visit', 'POST').catch(() => {});
    }
  }, [refreshSite]);

  return (
    <SiteContext.Provider
      value={{ profile, settings, stats, educationLinks, loading, refreshSite }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}
