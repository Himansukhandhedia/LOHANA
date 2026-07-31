import { useTranslation } from 'react-i18next';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { BarChart3, Users, Home, Calendar, GraduationCap, MapPin, Heart, Droplets, PieChart, ShieldAlert, Award, FileSpreadsheet } from 'lucide-react';

export const AdminDashboardView = () => {
  const { t } = useTranslation();
  const { allFamilyMembers, allFamilies, broadcasts, events, rsvps, registrationRequests, currentRole, setActiveTab } = useAuth();

  if (!['super_admin', 'admin'].includes(currentRole)) {
    return (
      <div className="text-center py-16">
        <ShieldAlert className="w-12 h-12 mx-auto text-slate-400 mb-3" />
        <h3 className="font-bold text-slate-600 dark:text-slate-300">{t('adminDash.restricted')}</h3>
        <p className="text-sm text-slate-500 mt-1">{t('adminDash.restrictedBody')}</p>
      </div>
    );
  }

  const totalMembers = allFamilyMembers.length;
  const totalFamilies = allFamilies.length;
  const totalHeadcountConfirmed = events.reduce((acc, e) => acc + (e.total_headcount || 0), 0);
  const pendingRequestsCount = registrationRequests.filter(r => r.status === 'pending').length;

  // 1. Age Group Demographics
  const ageGroups = {
    'Children (0-12 yrs)': allFamilyMembers.filter(m => m.age <= 12).length,
    'Youth (13-25 yrs)': allFamilyMembers.filter(m => m.age >= 13 && m.age <= 25).length,
    'Adults (26-50 yrs)': allFamilyMembers.filter(m => m.age >= 26 && m.age <= 50).length,
    'Seniors (51+ yrs)': allFamilyMembers.filter(m => m.age >= 51).length,
  };

  // 2. Gender Ratio
  const genderCounts = {
    Male: allFamilyMembers.filter(m => m.gender === 'Male' || !m.gender).length,
    Female: allFamilyMembers.filter(m => m.gender === 'Female').length,
  };

  // 3. Education Breakdown
  const educationCounts = allFamilyMembers.reduce((acc, m) => {
    const edu = m.education ? m.education.split('(')[0].trim() : 'Unspecified';
    acc[edu] = (acc[edu] || 0) + 1;
    return acc;
  }, {});

  // 4. Marital Status Breakdown
  const maritalCounts = {
    Single: allFamilyMembers.filter(m => m.marital_status === 'single' || !m.marital_status).length,
    Married: allFamilyMembers.filter(m => m.marital_status === 'married').length,
    Divorced: allFamilyMembers.filter(m => m.marital_status === 'divorced').length,
    Widowed: allFamilyMembers.filter(m => m.marital_status === 'widowed').length,
  };

  // 5. Locality / Area Breakdown
  const areaCounts = {
    'North Zone': 1,
    'South Zone': 2,
    'East Zone': 1,
    'West Zone': 1,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md">
            {t('adminDash.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-400" /> {t('adminDash.title')}
          </h2>
          <p className="text-xs sm:text-sm text-indigo-200 mt-1">
            {t('adminDash.subtitle')}
          </p>
        </div>

        <button
          onClick={() => setActiveTab('admin-reports')}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-2 shrink-0 transition hover:scale-105 active:scale-95 border border-indigo-400/30"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span className="hidden sm:inline">{t('adminDash.reportsExport')}</span>
        </button>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">{t('adminDash.totalHouseholds')}</span>
            <Home className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{totalFamilies}</div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{t('adminDash.registeredFamilies')}</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">{t('adminDash.totalPopulation')}</span>
            <Users className="w-4 h-4 text-violet-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{totalMembers}</div>
          <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">{t('adminDash.familyMembers')}</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">{t('adminDash.confirmedRsvps')}</span>
            <Calendar className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{totalHeadcountConfirmed}</div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">{t('adminDash.eventAttendees')}</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-xs font-semibold">{t('adminDash.pendingApproval')}</span>
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{pendingRequestsCount}</div>
          <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">{t('adminDash.registrationQueue')}</span>
        </div>
      </div>

      {/* Visual Demographics Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        
        {/* 1. Age Demographics */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-500" /> Age Group Distribution
            </h3>
            <span className="text-xs text-slate-400 font-medium">{totalMembers} Members</span>
          </div>

          <div className="space-y-3">
            {Object.entries(ageGroups).map(([group, count]) => {
              const percentage = totalMembers ? Math.round((count / totalMembers) * 100) : 0;
              return (
                <div key={group} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <span>{group}</span>
                    <span>{count} ({percentage}%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(percentage, 8)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Gender Ratio & Marital Status */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <PieChart className="w-4 h-4 text-violet-500" /> Gender & Marital Demographics
            </h3>
            <span className="text-xs text-slate-400 font-medium">{t('adminDash.householdRoster')}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-800/40 text-center">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{t('adminDash.male')}</span>
              <span className="text-xl font-extrabold text-indigo-950 dark:text-indigo-200 block mt-0.5">{genderCounts.Male}</span>
            </div>
            <div className="p-3 bg-pink-50 dark:bg-pink-950/40 rounded-2xl border border-pink-100 dark:border-pink-800/40 text-center">
              <span className="text-xs font-bold text-pink-600 dark:text-pink-400">{t('adminDash.female')}</span>
              <span className="text-xl font-extrabold text-pink-950 dark:text-pink-200 block mt-0.5">{genderCounts.Female}</span>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">{t('adminDash.maritalStatus')}</span>
            {Object.entries(maritalCounts).map(([status, count]) => {
              const pct = totalMembers ? Math.round((count / totalMembers) * 100) : 0;
              return (
                <div key={status} className="flex items-center justify-between text-xs p-2 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{status}</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{count} ({pct}%)</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Education Breakdown */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-500" /> Education Profiles
            </h3>
          </div>

          <div className="space-y-2.5">
            {Object.entries(educationCounts).map(([edu, count]) => (
              <div key={edu} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[70%]">{edu}</span>
                <span className="text-xs font-extrabold bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">{count} Members</span>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Area / Locality Breakdown */}
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
            <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-500" /> Locality & Area Distribution
            </h3>
          </div>

          <div className="space-y-2.5">
            {Object.entries(areaCounts).map(([area, count]) => (
              <div key={area} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-100 dark:border-slate-700">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{area}</span>
                <span className="text-xs font-extrabold bg-rose-500/10 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/20">{count} Households</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
