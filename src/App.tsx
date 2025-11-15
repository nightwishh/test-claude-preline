import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import Layout from './components/Layout';
import {
  NotFoundPage,
  OnboardingPage,
  HomePage,
  DiscoverPage,
  GroupDetailPage,
  CreateGroupPage,
  ProfilePage,
  SettingsPage,
} from './pages';
import { useUserStore } from './stores/userStore';

function App() {
  const { currentUser, initUser } = useUserStore();

  useEffect(() => {
    initUser();
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
      <Routes>
        {/* Onboarding - show if no user */}
        {!currentUser ? (
          <>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="*" element={<Navigate to="/onboarding" replace />} />
          </>
        ) : (
          <>
            {/* Main app routes */}
            <Route path="/" element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="discover" element={<DiscoverPage />} />
              <Route path="create-group" element={<CreateGroupPage />} />
              <Route path="group/:groupId" element={<GroupDetailPage />} />
              <Route path="profile/:userId" element={<ProfilePage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>

            {/* Redirect onboarding to home if already logged in */}
            <Route path="/onboarding" element={<Navigate to="/" replace />} />

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </>
        )}
      </Routes>
    </ThemeProvider>
  );
}

export default App;

