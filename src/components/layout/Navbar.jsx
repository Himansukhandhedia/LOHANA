import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { RoleBadge } from '../common/RoleBadge';
import { Bell, CheckCircle2, Volume2, LogOut, UserCog, ShieldCheck, BarChart3, FileSpreadsheet } from 'lucide-react';

export const Navbar = () => {
  const { currentUser, currentRole, notifications, logout, setActiveTab, registrationRequests } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const unreadCount = notifications.filter(n => n.unread).length;
  const pendingRegistrations = registrationRequests.filter(r => r.status === 'pending').length;

  return (
    <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-800/60 transition-colors">
      <div className="h-0.5 bg-gradient-to-r from-indigo-600 via-violet-500 to-indigo-600" />

      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        
        {/* Left: Logo & Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 font-bold text-lg">
            L
          </div>
          <div>
            <h1 className="font-extrabold text-slate-900 dark:text-white text-base leading-tight tracking-tight">
              Lohana Community
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              Broadcast & Management Hub
            </p>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <RoleBadge role={currentRole} />
          </div>

          {/* Quick Admin Buttons */}
          {['super_admin', 'admin'].includes(currentRole) && (
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                onClick={() => setActiveTab('admin-dashboard')}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-xs font-bold hover:bg-indigo-500/20 transition flex items-center gap-1"
              >
                <BarChart3 className="w-3.5 h-3.5" /> Dashboard
              </button>
              <button
                onClick={() => setActiveTab('admin-reports')}
                className="px-2.5 py-1.5 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 text-xs font-bold hover:bg-teal-500/20 transition flex items-center gap-1"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Reports & Excel
              </button>
            </div>
          )}

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => { setShowNotifications(!showNotifications); setShowUserMenu(false); }}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition relative"
              aria-label="Notifications"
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
                    <Volume2 className="w-4 h-4 text-indigo-500" /> Notifications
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
              className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700 ml-1"
            >
              <img
                src={currentUser.avatar_url}
                alt={currentUser.full_name}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-indigo-500/30 hover:ring-indigo-500/60 transition"
              />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-3 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-1">
                <div className="px-2 py-2 border-b border-slate-100 dark:border-slate-700 mb-1">
                  <p className="font-bold text-sm text-slate-900 dark:text-white">{currentUser.full_name}</p>
                  <p className="text-xs text-slate-500 truncate">{currentUser.email}</p>
                </div>
                
                <button
                  onClick={() => { setActiveTab('profile'); setShowUserMenu(false); }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-2"
                >
                  <UserCog className="w-4 h-4 text-indigo-500" /> Household Profile
                </button>

                {['super_admin', 'admin'].includes(currentRole) && (
                  <>
                    <button
                      onClick={() => { setActiveTab('admin-dashboard'); setShowUserMenu(false); }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-2"
                    >
                      <BarChart3 className="w-4 h-4 text-indigo-500" /> Analytics Dashboard
                    </button>
                    <button
                      onClick={() => { setActiveTab('admin-reports'); setShowUserMenu(false); }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-2"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-teal-500" /> Reports & Excel Export
                    </button>
                    <button
                      onClick={() => { setActiveTab('admin-approvals'); setShowUserMenu(false); }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-2"
                    >
                      <ShieldCheck className="w-4 h-4 text-amber-500" /> Registration Approvals
                      {pendingRegistrations > 0 && (
                        <span className="ml-auto bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{pendingRegistrations}</span>
                      )}
                    </button>
                  </>
                )}

                <div className="border-t border-slate-100 dark:border-slate-700 pt-1 mt-1">
                  <button
                    onClick={() => { logout(); setShowUserMenu(false); }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
