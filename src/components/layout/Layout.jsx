import React from 'react';
import { Navbar } from './Navbar';
import { BottomNav } from './BottomNav';
import { RoleSwitcher } from '../common/RoleSwitcher';
import { useAuth } from '../../context/AuthContext';
import { HomeView } from '../../views/HomeView';
import { EventsView } from '../../views/EventsView';
import { DirectoryView } from '../../views/DirectoryView';
import { ProfileView } from '../../views/ProfileView';
import { AwardsHistoryView } from '../../views/AwardsHistoryView';
import { AdminApprovalView } from '../../views/AdminApprovalView';
import { AdminDashboardView } from '../../views/AdminDashboardView';
import { AdminReportsView } from '../../views/AdminReportsView';
import { AdminUserManagementView } from '../../views/AdminUserManagementView';
import { LoginView } from '../../views/LoginView';
import { RegisterView } from '../../views/RegisterView';

export const Layout = () => {
  const { isAuthenticated, authScreen, setAuthScreen, login, register, activeTab } = useAuth();

  if (!isAuthenticated) {
    if (authScreen === 'register') {
      return (
        <RegisterView
          onRegister={register}
          onSwitchToLogin={() => setAuthScreen('login')}
        />
      );
    }
    return (
      <LoginView
        onLogin={login}
        onSwitchToRegister={() => setAuthScreen('register')}
      />
    );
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
      case 'admin-approvals':
        return <AdminApprovalView />;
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors pb-24">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 pt-4">
        {renderActiveView()}
      </main>
      <RoleSwitcher />
      <BottomNav />
    </div>
  );
};
