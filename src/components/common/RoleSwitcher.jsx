import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Settings, Shield, UserCheck, Sparkles, X } from 'lucide-react';

export const RoleSwitcher = () => {
  const { currentRole, switchRole } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const roles = [
    { key: 'super_admin', label: 'Super Admin', desc: 'Full system control & role manager' },
    { key: 'admin', label: 'Admin', desc: 'Create events, broadcasts & view RSVP analytics' },
    { key: 'content_manager', label: 'Content Manager', desc: 'Post news gallery & update directory' },
    { key: 'user', label: 'User (Family Head)', desc: 'Manage family members & submit RSVPs' },
  ];

  return (
    <div className="fixed bottom-20 right-4 z-50">
      {isOpen ? (
        <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border border-slate-700 w-72 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>Demo Role Simulator</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-xs text-slate-400 mb-3">
            Select a role to test different application permissions and features:
          </p>

          <div className="space-y-2">
            {roles.map(r => (
              <button
                key={r.key}
                onClick={() => {
                  switchRole(r.key);
                  setIsOpen(false);
                }}
                className={`w-full text-left p-2.5 rounded-xl transition flex flex-col gap-0.5 border ${
                  currentRole === r.key
                    ? 'bg-indigo-600/20 border-indigo-500 text-white'
                    : 'bg-slate-800/60 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{r.label}</span>
                  {currentRole === r.key && <UserCheck className="w-3.5 h-3.5 text-indigo-400" />}
                </div>
                <span className="text-[11px] text-slate-400 font-normal">{r.desc}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-3.5 py-2.5 rounded-full shadow-lg shadow-indigo-600/30 hover:scale-105 active:scale-95 transition font-semibold text-xs border border-indigo-400/30"
        >
          <Settings className="w-4 h-4 animate-spin-slow" />
          <span className="hidden sm:inline">Switch Role</span>
        </button>
      )}
    </div>
  );
};
