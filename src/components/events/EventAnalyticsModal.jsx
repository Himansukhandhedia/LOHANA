import { useTranslation } from 'react-i18next';
import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { exportToExcel } from '../../lib/exportToExcel';
import { BarChart3, Users, Utensils, Calendar, Download, PieChart, CheckCircle2, Vote, X, Shield, Sparkles } from 'lucide-react';

export const EventAnalyticsModal = ({ event, onClose }) => {
  const { t } = useTranslation();
  const { rsvps, familyMembers, family, allFamilyMembers, allFamilies } = useAuth();

  if (!event) return null;

  // Admins hold community-wide datasets; a member sees only their own
  // household, which is also all their RSVP rows can refer to.
  const memberById = new Map(
    (allFamilyMembers.length ? allFamilyMembers : familyMembers).map(m => [m.id, m])
  );
  const familyById = new Map(
    (allFamilies.length ? allFamilies : family ? [family] : []).map(f => [f.id, f])
  );
  const householdName = (familyId) => familyById.get(familyId)?.family_name || '—';

  const eventRsvps = rsvps.filter(r => r.event_id === event.id);
  const totalFamilies = eventRsvps.length;
  const totalHeadcount = event.total_headcount || eventRsvps.reduce((acc, r) => acc + (r.attending_count || 1), 0);

  // Compile list of all specific attending members across all RSVPs. Where an
  // RSVP recorded no individual IDs it contributes headcount but no
  // demographics — better an incomplete breakdown than an invented one.
  const effectiveAttendees = eventRsvps
    .flatMap(r => r.attendee_member_ids || [])
    .map(id => memberById.get(id))
    .filter(Boolean);

  // 1. Age Demographics
  const ageBrackets = {
    'Kids (0-12 yrs)': effectiveAttendees.filter(m => m.age <= 12).length,
    'Youth (13-25 yrs)': effectiveAttendees.filter(m => m.age >= 13 && m.age <= 25).length,
    'Adults (26-50 yrs)': effectiveAttendees.filter(m => m.age >= 26 && m.age <= 50).length,
    'Seniors (51+ yrs)': effectiveAttendees.filter(m => m.age >= 51).length,
  };

  // 2. Gender Ratio
  const genderRatio = {
    Male: effectiveAttendees.filter(m => m.gender === 'Male' || !m.gender).length,
    Female: effectiveAttendees.filter(m => m.gender === 'Female').length,
  };

  // 3. Catering / Dietary Counts
  const dietaryCounts = eventRsvps.reduce((acc, r) => {
    const pref = r.response_data?.dietary_preference || 'Pure Vegetarian';
    acc[pref] = (acc[pref] || 0) + (r.attending_count || 1);
    return acc;
  }, {});

  // 4. Poll Voting Results (If Poll Event)
  const isPoll = event.form_type === 'opinion_poll_feedback';
  const pollOptions = event.form_config?.poll_options || [];
  const pollVoteCounts = pollOptions.reduce((acc, opt) => {
    acc[opt] = eventRsvps.filter(r => r.response_data?.selected_poll_option === opt).length;
    return acc;
  }, {});

  // Export Catering & Logistics List to Excel (.csv)
  const handleExportLogistics = () => {
    if (isPoll) {
      const pollExport = eventRsvps.map(r => ({
        Event_Title: event.title,
        Family_Household: householdName(r.family_id),
        Voted_Option: r.response_data?.selected_poll_option || '—',
        Comments: r.response_data?.comments || '—',
        Voted_At: r.created_at,
      }));
      exportToExcel(pollExport, `Poll_Results_${event.title.replace(/\s+/g, '_')}`);
      return;
    }

    const logisticsExport = eventRsvps.map(r => {
      const names = (r.attendee_member_ids || [])
        .map(id => memberById.get(id)?.full_name)
        .filter(Boolean)
        .join('; ');

      return {
        Event_Title: event.title,
        Family_Household: householdName(r.family_id),
        Headcount: r.attending_count,
        Attending_Members: names || 'All Household Members',
        Dietary_Preference: r.response_data?.dietary_preference || 'Pure Vegetarian',
        Special_Requirements: r.response_data?.comments || '—',
        Submitted_At: r.created_at,
      };
    });

    exportToExcel(logisticsExport, `Logistics_Catering_${event.title.replace(/\s+/g, '_')}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-700 bg-gradient-to-r from-indigo-900 via-violet-900 to-slate-900 text-white flex items-center justify-between">
          <div>
            <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
              Organizer Control Panel
            </span>
            <h3 className="font-extrabold text-white text-lg mt-0.5 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              {isPoll ? 'Voting Poll Results & Analytics' : 'Event Logistics & Attendee Demographics'}
            </h3>
            <p className="text-xs text-indigo-200">{event.title}</p>
          </div>

          <button
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* Key Metric Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-2xl border border-indigo-100 dark:border-indigo-800/40 text-center">
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center justify-center gap-1">
                <Users className="w-3.5 h-3.5" /> Total Families
              </span>
              <span className="text-2xl font-black text-indigo-950 dark:text-indigo-200 block mt-0.5">
                {totalFamilies}
              </span>
            </div>

            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-100 dark:border-emerald-800/40 text-center">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                {isPoll ? <Vote className="w-3.5 h-3.5" /> : <Utensils className="w-3.5 h-3.5" />}
                {isPoll ? 'Total Votes' : 'Attending Headcount'}
              </span>
              <span className="text-2xl font-black text-emerald-950 dark:text-emerald-200 block mt-0.5">
                {totalHeadcount}
              </span>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3.5 bg-violet-50 dark:bg-violet-950/40 rounded-2xl border border-violet-100 dark:border-violet-800/40 text-center">
              <span className="text-xs font-semibold text-violet-600 dark:text-violet-400 flex items-center justify-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Event Status
              </span>
              <span className="text-xs font-extrabold text-violet-700 dark:text-violet-300 block mt-2">
                Active Event
              </span>
            </div>
          </div>

          {/* POLL VOTING RESULTS (IF POLL) */}
          {isPoll ? (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 space-y-4">
              <h4 className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
                <Vote className="w-4 h-4 text-indigo-500" />
                {event.form_config?.poll_question || 'Poll Results'}
              </h4>

              <div className="space-y-3">
                {pollOptions.map((opt, idx) => {
                  const votes = pollVoteCounts[opt] || 0;
                  const pct = totalFamilies ? Math.round((votes / totalFamilies) * 100) : 0;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200">
                        <span>{opt}</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{votes} Votes ({pct}%)</span>
                      </div>
                      <div className="w-full h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(pct, 5)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* EVENT DEMOGRAPHICS & CATERING BREAKDOWN */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Age Bracket Demographics */}
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-700 pb-2">
                  <Users className="w-3.5 h-3.5 text-indigo-500" /> Age Group Headcounts
                </h4>
                <div className="space-y-2">
                  {Object.entries(ageBrackets).map(([bracket, count]) => (
                    <div key={bracket} className="flex justify-between text-xs p-2 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                      <span className="text-slate-600 dark:text-slate-300 font-semibold">{bracket}</span>
                      <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{count} Persons</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dietary Selections */}
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-700 pb-2">
                  <Utensils className="w-3.5 h-3.5 text-emerald-500" /> Catering Breakdown
                </h4>
                <div className="space-y-2">
                  {Object.entries(dietaryCounts).map(([diet, count]) => (
                    <div key={diet} className="flex justify-between text-xs p-2 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                      <span className="text-slate-600 dark:text-slate-300 font-semibold">{diet}</span>
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{count} Plates</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Gender Ratio */}
              <div className="col-span-1 sm:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <PieChart className="w-3.5 h-3.5 text-violet-500" /> Gender Ratio of Attendees
                </h4>
                <div className="grid grid-cols-2 gap-3 text-center pt-1">
                  <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl">
                    <span className="text-xs font-semibold text-indigo-600">{t('events.maleAttendees')}</span>
                    <span className="text-lg font-bold text-indigo-950 dark:text-indigo-200 block">{genderRatio.Male}</span>
                  </div>
                  <div className="p-2.5 bg-pink-50 dark:bg-pink-950/40 rounded-xl">
                    <span className="text-xs font-semibold text-pink-600">{t('events.femaleAttendees')}</span>
                    <span className="text-lg font-bold text-pink-950 dark:text-pink-200 block">{genderRatio.Female}</span>
                  </div>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
          <button
            onClick={handleExportLogistics}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-md transition"
          >
            <Download className="w-4 h-4" /> Download Logistics Sheet to Excel (.csv)
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            Close Analytics
          </button>
        </div>

      </div>
    </div>
  );
};
