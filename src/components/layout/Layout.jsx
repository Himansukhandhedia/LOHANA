import React from 'react';
import { useTranslation } from 'react-i18next';
import { Navbar } from './Navbar';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { RoleSwitcher } from '../common/RoleSwitcher';
import { Toast } from '../common/Toast';
import { UpdateBanner } from '../common/UpdateBanner';
import { AccountStatusScreen } from '../common/AccountStatusScreen';
import { useAuth } from '../../context/AuthContext';
import { HomeView } from '../../views/HomeView';
import { EventsView } from '../../views/EventsView';
import { DirectoryView } from '../../views/DirectoryView';
import { ProfileView } from '../../views/ProfileView';
import { AwardsHistoryView } from '../../views/AwardsHistoryView';
import { AdminApprovalView } from '../../views/AdminApprovalView';
import { CommitteeView } from '../../views/CommitteeView';
import { AwardsAdminView } from '../../views/AwardsAdminView';
import { AdminBroadcastsView } from '../../views/AdminBroadcastsView';
import { AdminEventsView } from '../../views/AdminEventsView';
import { AdminInsightsView } from '../../views/AdminInsightsView';
import { AdminDashboardView } from '../../views/AdminDashboardView';
import { AdminReportsView } from '../../views/AdminReportsView';
import { AdminUserManagementView } from '../../views/AdminUserManagementView';
import { LoginView } from '../../views/LoginView';
import { RegisterView } from '../../views/RegisterView';
import { ResetPasswordView } from '../../views/ResetPasswordView';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';

const FullScreenMessage = ({ icon: Icon, title, children, spin = false }) => (
  <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6">
    <div className="text-center max-w-md">
      <Icon className={`w-10 h-10 mx-auto mb-4 text-indigo-400 ${spin ? 'animate-spin' : ''}`} />
      <h1 className="text-lg font-bold mb-2">{title}</h1>
      <div className="text-sm text-slate-400 leading-relaxed">{children}</div>
    </div>
  </div>
);

export const Layout = () => {
  const { t } = useTranslation();
  const {
    isAuthenticated,
    accountStatus,
    authScreen,
    setAuthScreen,
    passwordRecovery,
    login,
    register,
    activeTab,
    isSupabaseConfigured,
    loading,
    error,
    refresh,
    toast,
    dismissToast,
  } = useAuth();

  // A missing .env is the most common first-run failure; say so plainly
  // instead of rendering a login form that can never succeed.
  if (!isSupabaseConfigured) {
    return (
      <FullScreenMessage icon={AlertTriangle} title="Backend not configured">
        <p className="mb-3">
          <code className="text-indigo-300">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-indigo-300">VITE_SUPABASE_ANON_KEY</code> are missing.
        </p>
        <p>
          Copy <code className="text-indigo-300">.env.example</code> to{' '}
          <code className="text-indigo-300">.env</code>, add your Supabase project credentials, and
          restart the dev server. See the README for the full setup steps.
        </p>
      </FullScreenMessage>
    );
  }

  // Takes priority over every other screen: the member arrived from a reset
  // link and must choose a new password before anything else happens.
  if (passwordRecovery) return <ResetPasswordView />;

  if (accountStatus === 'loading') {
    return (
      <FullScreenMessage icon={Loader2} title={t('shell.signingIn')} spin>
        {t('shell.restoringSession')}
      </FullScreenMessage>
    );
  }

  if (accountStatus === 'anonymous') {
    if (authScreen === 'register') {
      return <RegisterView onRegister={register} onSwitchToLogin={() => setAuthScreen('login')} />;
    }
    return <LoginView onLogin={login} onSwitchToRegister={() => setAuthScreen('register')} />;
  }

  // Signed in, but not yet a member of the community.
  if (!isAuthenticated) {
    return <AccountStatusScreen status={accountStatus} />;
  }

  const renderActiveView = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView />;
      case 'events':
        return <EventsView />;
      case 'directory':
        return <DirectoryView />;
      case 'profile':
        return <ProfileView />;
      case 'awards':
        return <AwardsHistoryView />;
      case 'committee':
        return <CommitteeView />;
      case 'admin-approvals':
        return <AdminApprovalView />;
      case 'admin-broadcasts':
        return <AdminBroadcastsView />;
      case 'admin-events':
        return <AdminEventsView />;
      case 'admin-awards':
        return <AwardsAdminView />;
      case 'admin-insights':
        return <AdminInsightsView />;
      case 'admin-dashboard':
        return <AdminDashboardView />;
      case 'admin-reports':
        return <AdminReportsView />;
      case 'admin-users':
        return <AdminUserManagementView />;
      default:
        return <HomeView />;
    }
  };

  // Bottom padding only matters while the tab bar is showing (below `lg`).
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors pb-24 lg:pb-6">
      <Navbar />
      {/* Nothing updates the installed app on its own — it is handed out
          directly, not through a store — so it has to notice for itself. */}
      <UpdateBanner />

      {loading && (
        <div className="h-0.5 bg-indigo-500/20 overflow-hidden">
          <div className="h-full w-1/3 bg-indigo-500 animate-[loading_1.2s_ease-in-out_infinite]" />
        </div>
      )}

      <div className="flex-1 w-full max-w-6xl mx-auto px-4 pt-4 flex gap-6">
        <Sidebar />

        <main className="flex-1 min-w-0 max-w-5xl">
          {error ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-center">
              <AlertTriangle className="w-8 h-8 mx-auto text-rose-500 mb-2" />
              <p className="font-bold text-rose-700 dark:text-rose-300 mb-1">{t('shell.loadErrorTitle')}</p>
              <p className="text-sm text-rose-600 dark:text-rose-400 mb-4">{error}</p>
              <button
                onClick={refresh}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition"
              >
                <RefreshCw className="w-4 h-4" /> {t('shell.tryAgain')}
              </button>
            </div>
          ) : (
            renderActiveView()
          )}
        </main>
      </div>

      <RoleSwitcher />
      <BottomNav />
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
};
