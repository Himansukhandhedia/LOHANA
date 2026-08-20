import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { COMMUNITY_NAME, DEFAULT_AVATAR_URL } from '../../lib/supabase';
import { RoleBadge } from '../common/RoleBadge';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { Bell, CheckCircle2, Volume2, LogOut, UserCog, ShieldCheck, BarChart3, FileSpreadsheet, Users, Camera, Upload, Image as ImageIcon, Megaphone, CalendarPlus, Trophy, TrendingUp } from 'lucide-react';

export const Navbar = () => {
  const { t } = useTranslation();
  const { currentUser, currentRole, logoImage, updateLogoImage, notifications, markNotificationsRead, logout, setActiveTab, activeTab, registrationRequests } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showLogoModal, setShowLogoModal] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const fileInputRef = useRef(null);
  const menusRef = useRef(null);

  const anyMenuOpen = showNotifications || showUserMenu;

  const closeMenus = () => {
    setShowNotifications(false);
    setShowUserMenu(false);
  };

  // Neither dropdown had any dismissal before: they stayed open until the
  // trigger was pressed again, so navigating away left one hanging over the
  // page. Close on outside click, on Escape, and after a period of inactivity.
  useEffect(() => {
    if (!anyMenuOpen) return undefined;

    const onPointerDown = (e) => {
      if (menusRef.current && !menusRef.current.contains(e.target)) closeMenus();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeMenus();
    };

    const idleTimer = setTimeout(closeMenus, 8000);

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(idleTimer);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [anyMenuOpen]);

  // Changing screen from inside a menu should not leave it open behind you.
  useEffect(() => { closeMenus(); }, [activeTab]);

  const unreadCount = notifications.filter(n => n.unread).length;
  const pendingRegistrations = registrationRequests.filter(r => r.status === 'pending').length;

  // Below `lg` the sidebar is hidden and this menu is the only way into
  // Administration, so it carries every destination the sidebar carries.
  // Content managers get the one screen that is theirs.
  const isAdmin = ['super_admin', 'admin'].includes(currentRole);
  const isEditor = isAdmin || currentRole === 'content_manager';

  const adminLinks = isAdmin
    ? [
        { id: 'admin-approvals', label: t('nav.registrationApprovals'), icon: ShieldCheck, tone: 'text-amber-500', badge: pendingRegistrations },
        { id: 'admin-broadcasts', label: t('nav.announcements'), icon: Megaphone, tone: 'text-indigo-500' },
        { id: 'admin-events', label: t('nav.eventsPolls'), icon: CalendarPlus, tone: 'text-violet-500' },
        { id: 'admin-awards', label: t('nav.awardProgrammes'), icon: Trophy, tone: 'text-amber-500' },
        { id: 'admin-insights', label: t('nav.insights'), icon: TrendingUp, tone: 'text-emerald-500' },
        { id: 'admin-dashboard', label: t('nav.analyticsDashboard'), icon: BarChart3, tone: 'text-indigo-500' },
        { id: 'admin-reports', label: t('nav.reportsExcel'), icon: FileSpreadsheet, tone: 'text-teal-500' },
        { id: 'admin-users', label: t('nav.userRoleAccess'), icon: Users, tone: 'text-violet-500' },
      ]
    : [
        { id: 'admin-broadcasts', label: t('nav.announcements'), icon: Megaphone, tone: 'text-indigo-500' },
      ];

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          updateLogoImage(event.target.result);
          setShowLogoModal(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    if (customUrlInput.trim()) {
      updateLogoImage(customUrlInput.trim());
      setCustomUrlInput('');
      setShowLogoModal(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-800/60 transition-colors shadow-sm">
      <div className="h-1 bg-gradient-to-r from-amber-500 via-indigo-600 to-amber-500" />

      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        
        {/* Left: Jalaram Bapa Logo & community brand.
            `min-w-0` lets this block shrink instead of pushing the controls on
            the right off a narrow screen — the community name is long enough
            to do exactly that on a phone. */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative group cursor-pointer shrink-0" onClick={() => setShowLogoModal(true)} title={t('logo.changeTitle')}>
            <div className="w-12 h-12 bg-white/90 p-1 rounded-xl ring-2 ring-amber-500/50 shadow-md flex items-center justify-center overflow-hidden transition group-hover:opacity-80">
              <img
                src={logoImage}
                alt={t('alt.jalaramBapa')}
                onError={e => { e.target.onerror = null; e.target.src = '/images/jalaram_bapa.svg'; }}
                className="w-full h-full object-contain rounded-lg"
                style={{ imageRendering: '-webkit-optimize-contrast' }}
              />
            </div>
            <div className="absolute inset-0 bg-slate-950/40 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
              <Camera className="w-4 h-4 text-white" />
            </div>
          </div>

          <div className="cursor-pointer min-w-0" onClick={() => setActiveTab('home')}>
            <h1 className="font-black text-slate-900 dark:text-white text-sm sm:text-base tracking-tight leading-tight uppercase truncate">
              {COMMUNITY_NAME}
            </h1>
            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold tracking-wider mt-1 truncate">
              {t('brand.tagline')}
            </p>
          </div>
        </div>

        {/* Right: Controls. `shrink-0` keeps the avatar — the only route to the
            admin menu on a phone — reachable no matter how long the name is. */}
        <div className="flex items-center gap-2 shrink-0" ref={menusRef}>
          <div className="hidden sm:block">
            <RoleBadge role={currentRole} />
          </div>

          <LanguageSwitcher />

          {/* Quick admin buttons. `lg:hidden` because from `lg` up the
              sidebar already lists these destinations. */}
          {['super_admin', 'admin'].includes(currentRole) && (
            <div className="hidden sm:flex lg:hidden items-center gap-1.5">
              <button
                onClick={() => setActiveTab('admin-dashboard')}
                className="px-2 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-xs font-bold hover:bg-indigo-500/20 transition flex items-center gap-1"
              >
                <BarChart3 className="w-3.5 h-3.5" /> {t('nav.dashboard')}
              </button>
              <button
                onClick={() => setActiveTab('admin-reports')}
                className="px-2 py-1.5 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 text-xs font-bold hover:bg-teal-500/20 transition flex items-center gap-1"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> {t('nav.reports')}
              </button>
            </div>
          )}

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => { const opening = !showNotifications; setShowNotifications(opening); setShowUserMenu(false); if (opening) markNotificationsRead(); }}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition relative"
              aria-label={t('nav.notifications')}
            >
              <Bell className={`w-5 h-5 ${unreadCount > 0 ? 'animate-pulse' : ''}`} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-4 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700 mb-3">
                  <span className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-indigo-500" /> {t('nav.notifications')}
                  </span>
                  <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">{notifications.length}</span>
                </div>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {notifications.map(item => (
                    <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/50 text-xs text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-700 flex gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => { setShowUserMenu(!showUserMenu); setShowNotifications(false); }}
              className="relative flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700 ml-1"
            >
              <img
                src={currentUser.avatar_url || DEFAULT_AVATAR_URL}
                alt={currentUser.full_name}
                onError={e => { e.target.onerror = null; e.target.src = DEFAULT_AVATAR_URL; }}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-amber-500/40 hover:ring-amber-500 transition"
              />
              {/* Below `lg` the admin destinations live inside this menu, so an
                  admin has no other cue that approvals are waiting. */}
              {pendingRegistrations > 0 && (
                <span className="lg:hidden absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                  {pendingRegistrations}
                </span>
              )}
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-60 max-h-[75vh] overflow-y-auto bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-3 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1">
                <div className="px-2 py-2 border-b border-slate-100 dark:border-slate-700 mb-1">
                  <p className="font-bold text-sm text-slate-900 dark:text-white">{currentUser.full_name}</p>
                  <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                </div>
                
                <button
                  onClick={() => { setActiveTab('profile'); setShowUserMenu(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-2"
                >
                  <UserCog className="w-4 h-4 text-indigo-500" /> {t('nav.householdProfile')}
                </button>

                {isEditor && (
                  <div className="border-t border-slate-100 dark:border-slate-700 pt-1 mt-1">
                    <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      {t('sidebar.administration')}
                    </p>
                    {adminLinks.map(({ id, label, icon: Icon, tone, badge }) => (
                      <button
                        key={id}
                        onClick={() => { setActiveTab(id); setShowUserMenu(false); }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-2"
                      >
                        <Icon className={`w-4 h-4 ${tone}`} /> {label}
                        {badge > 0 && (
                          <span className="ml-auto bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{badge}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                <div className="border-t border-slate-100 dark:border-slate-700 pt-1 mt-1">
                  <button
                    onClick={() => { logout(); setShowUserMenu(false); }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> {t('nav.signOut')}
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* CHANGE LOGO / UPLOAD PHOTOGRAPH MODAL */}
      {showLogoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-amber-500" /> {t('logo.modalTitle')}
              </h3>
              <button onClick={() => setShowLogoModal(false)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('logo.modalBody')}
            </p>

            {/* Direct File Upload Input */}
            <div className="space-y-2">
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4.5 rounded-2xl border-2 border-dashed border-amber-500/40 hover:border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <Upload className="w-5 h-5 text-amber-600" /> {t('logo.selectFile')}
              </button>
            </div>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 dark:border-slate-700 w-full" />
              <span className="bg-white dark:bg-slate-800 px-3 text-[11px] text-slate-400 font-bold uppercase">{t('logo.orPasteUrl')}</span>
            </div>

            <form onSubmit={handleUrlSubmit} className="space-y-3">
              <input
                type="url"
                placeholder="https://example.com/jalaram_bapa.jpg"
                value={customUrlInput}
                onChange={e => setCustomUrlInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => updateLogoImage('/images/jalaram_bapa.svg')}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100"
                >
                  {t('logo.resetVector')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white shadow-md"
                >
                  {t('logo.applyUrl')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};
