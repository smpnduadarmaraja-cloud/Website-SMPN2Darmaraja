import React, { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.tsx';
import { SiteProvider } from './context/SiteContext.tsx';
import { PublicLayout } from './components/Layout.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { WorkProgramPage } from './pages/WorkProgramPage.tsx';
import { StaffPage, StudentsPage, TeachersPage } from './pages/DapodikPages.tsx';
import { AssessmentPage } from './pages/AssessmentPage.tsx';
import { LocationPage } from './pages/LocationPage.tsx';
import { LearningHubPage } from './pages/LearningHubPage.tsx';
import { AnnouncementsPage, NewsDetailPage, NewsListPage } from './pages/NewsPages.tsx';
import {
  AchievementsPage,
  DownloadsPage,
  ExtracurricularDetailPage,
  ExtracurricularListPage,
  GalleryPage,
  NotFoundPage,
  SearchPage,
} from './pages/CommunityPages.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <AuthProvider>
      <SiteProvider>
        <ScrollToTop />
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Routes>
          {/* Separate protected Administrator Dashboard */}
          <Route path="/admin/*" element={<AdminDashboardPage />} />

          {/* Public Official School Website */}
          <Route
            path="/*"
            element={
              <PublicLayout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/profil" element={<ProfilePage />} />
                  <Route path="/program-kerja/:department" element={<WorkProgramPage />} />
                  <Route path="/dapodik/pendidik" element={<TeachersPage />} />
                  <Route path="/dapodik/tenaga-kependidikan" element={<StaffPage />} />
                  <Route path="/dapodik/peserta-didik" element={<StudentsPage />} />
                  <Route path="/asesmen" element={<AssessmentPage />} />
                  <Route path="/lokasi" element={<LocationPage />} />
                  <Route path="/sumber-belajar" element={<LearningHubPage />} />
                  <Route path="/berita" element={<NewsListPage />} />
                  <Route path="/berita/:slug" element={<NewsDetailPage />} />
                  <Route path="/pengumuman" element={<AnnouncementsPage />} />
                  <Route path="/ekstrakurikuler" element={<ExtracurricularListPage />} />
                  <Route path="/ekstrakurikuler/:slug" element={<ExtracurricularDetailPage />} />
                  <Route path="/galeri" element={<GalleryPage />} />
                  <Route path="/prestasi" element={<AchievementsPage />} />
                  <Route path="/unduhan" element={<DownloadsPage />} />
                  <Route path="/pencarian" element={<SearchPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </PublicLayout>
            }
          />
        </Routes>
      </SiteProvider>
    </AuthProvider>
  );
}
