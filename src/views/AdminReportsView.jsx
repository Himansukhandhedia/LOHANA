import { useTranslation } from 'react-i18next';
import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { exportToExcel } from '../lib/exportToExcel';
import { COMMUNITY_FILE_PREFIX } from '../lib/supabase';
import { FileSpreadsheet, Download, Calendar, Users, Award, BookOpen, ShieldAlert, Vote, CheckCircle2, Filter, Search } from 'lucide-react';

export const AdminReportsView = () => {
  const { t } = useTranslation();
  // Reports span the whole community, so they read the admin-scoped
  // datasets — not the signed-in admin's own household.
  const { events, rsvps, directory, currentRole, allFamilies, allFamilyMembers, allAwards } = useAuth();
  const [selectedEventId, setSelectedEventId] = useState('');
  const [activeReportTab, setActiveReportTab] = useState('rsvps'); // 'rsvps' | 'polls' | 'families' | 'awards' | 'directory'

  const familyById = useMemo(() => new Map(allFamilies.map(f => [f.id, f])), [allFamilies]);
  const memberById = useMemo(() => new Map(allFamilyMembers.map(m => [m.id, m])), [allFamilyMembers]);

  const householdName = (familyId) => familyById.get(familyId)?.family_name || '—';
  const householdPhone = (familyId) => familyById.get(familyId)?.contact_phone || '';
  const attendeeNames = (ids) =>
    (ids || []).map(id => memberById.get(id)?.full_name).filter(Boolean).join('; ');

  if (!['super_admin', 'admin'].includes(currentRole)) {
    return (
      <div className="text-center py-16">
        <ShieldAlert className="w-12 h-12 mx-auto text-slate-400 mb-3" />
        <h3 className="font-bold text-slate-600 dark:text-slate-300">{t('reports.restricted')}</h3>
        <p className="text-sm text-slate-500 mt-1">{t('reports.restrictedBody')}</p>
      </div>
    );
  }

  // Selected Event & RSVPs
  const currentEvent = events.find(e => e.id === selectedEventId) || events[0];
  const eventRsvps = rsvps.filter(r => r.event_id === currentEvent?.id);
  const pollEvents = events.filter(e => e.form_type === 'opinion_poll_feedback');

  // 1. Export Family Roster to Excel
  const exportFamiliesReport = () => {
    const reportData = allFamilyMembers.map(m => {
      const household = familyById.get(m.family_id);
      return {
        Full_Name: m.full_name,
        Relation_To_Head: m.relation,
        Age: m.age,
        Date_of_Birth: m.date_of_birth || '',
        Gender: m.gender || '',
        Blood_Group: m.blood_group || '',
        Marital_Status: m.marital_status || '',
        Occupation_Category: m.occupation_category || '',
        Occupation: m.occupation || '',
        Workplace: m.workplace || '',
        Education: m.education || '',
        Education_Level: m.education_level || '',
        Education_Degree: m.education_degree || '',
        Education_Specialization: m.education_specialization || '',
        Mobile_Number: m.mobile_number || '',
        Email: m.email || '',
        Has_Own_Login: m.user_id ? 'Yes' : 'No',
        Family_Household: household?.family_name || '—',
        Village: household?.village || '',
        House_No: household?.house_no || '',
        Building_Society: household?.building_name || '',
        Street_Locality: household?.street_area || '',
        Landmark: household?.landmark || '',
        City: household?.city || '',
        District: household?.district || '',
        State: household?.state || '',
        PIN_Code: household?.pincode || '',
        Full_Address: household?.address || '',
      };
    });
    exportToExcel(reportData, `${COMMUNITY_FILE_PREFIX}_Family_Master_Roster`);
  };

  // 2. Export Event RSVPs to Excel
  const exportEventRsvpReport = () => {
    if (!currentEvent) return;

    const reportData = eventRsvps.map(r => {
      return {
        Event_Title: currentEvent.title,
        Event_Date: currentEvent.event_date,
        Family_Household: householdName(r.family_id),
        Submitted_By_Phone: householdPhone(r.family_id),
        Attending_Headcount: r.attending_count,
        Attendee_Names: attendeeNames(r.attendee_member_ids) || 'All Family Members',
        Dietary_Preference: r.response_data?.dietary_preference || '—',
        Student_Child_Name: r.response_data?.child_name || '—',
        Exam_Result: r.response_data?.exam_result || '—',
        Award_Category: r.response_data?.award_category || '—',
        Comments: r.response_data?.comments || '—',
        Submitted_At: r.created_at,
      };
    });

    exportToExcel(reportData.length ? reportData : [{ Status: 'No RSVPs yet' }], `RSVP_Report_${currentEvent.title.replace(/\s+/g, '_')}`);
  };

  // 3. Export Poll Results to Excel
  const exportPollResultsReport = () => {
    const pollRsvps = rsvps.filter(r => {
      const parentEvt = events.find(e => e.id === r.event_id);
      return parentEvt && parentEvt.form_type === 'opinion_poll_feedback';
    });

    const reportData = pollRsvps.map(r => {
      const parentEvt = events.find(e => e.id === r.event_id);
      return {
        Poll_Title: parentEvt?.title || '—',
        Question: parentEvt?.form_config?.poll_question || '—',
        Family_Household: householdName(r.family_id),
        Voted_Option: r.response_data?.selected_poll_option || '—',
        Comments: r.response_data?.comments || '—',
        Voted_At: r.created_at,
      };
    });

    exportToExcel(reportData.length ? reportData : [{ Status: 'No votes cast yet' }], `Community_Polls_Voting_Results`);
  };

  // 4. Export Academic Awards Ledger to Excel
  const exportAwardsReport = () => {
    const reportData = allAwards.map(a => {
      const member = memberById.get(a.family_member_id);
      return {
        Award_Title: a.award_title,
        Category: a.category,
        Recipient_Name: member?.full_name || '—',
        Recipient_Age: member?.age || '—',
        Education: member?.education || '—',
        Awarded_By: a.awarded_by,
        Award_Date: a.award_date || '',
        Description: a.description || '',
        Family_Household: householdName(a.family_id),
      };
    });
    exportToExcel(reportData, `${COMMUNITY_FILE_PREFIX}_Awards_Ledger`);
  };

  // 5. Export Community Directory to Excel
  const exportDirectoryReport = () => {
    const reportData = directory.map(d => ({
      Title: d.title,
      Category: d.category,
      Contact_Number: d.contact_number || '—',
      Link_URL: d.link_url || '—',
      Description: d.description || '—',
      Is_Emergency: d.is_emergency ? 'Yes' : 'No',
    }));
    exportToExcel(reportData, `${COMMUNITY_FILE_PREFIX}_Community_Directory`);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-900 via-indigo-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-teal-500/30 text-teal-200 border border-teal-400/30 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md">
            {t('reports.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1 flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-teal-400" /> Admin Reports & Excel Exporter
          </h2>
          <p className="text-xs sm:text-sm text-teal-200 mt-1">
            {t('reports.subtitle')}
          </p>
        </div>
      </div>

      {/* Report Selector Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'rsvps', label: 'Event RSVPs & Attendance', icon: Calendar },
          { id: 'polls', label: 'Polls & Voting Results', icon: Vote },
          { id: 'families', label: 'Household Master Roster', icon: Users },
          { id: 'awards', label: 'Academic & Community Awards', icon: Award },
          { id: 'directory', label: 'Community Directory', icon: BookOpen },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveReportTab(tab.id)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition flex items-center gap-2 border ${
              activeReportTab === tab.id
                ? 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* REPORT VIEW 1: EVENT RSVPS */}
      {activeReportTab === 'rsvps' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                  {t('reports.selectEvent')}
                </label>
                <select
                  value={selectedEventId}
                  onChange={e => setSelectedEventId(e.target.value)}
                  className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-extrabold focus:outline-none focus:ring-2 focus:ring-teal-500 min-w-[280px]"
                >
                  {events.map(e => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={exportEventRsvpReport}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition border border-emerald-400/30"
              >
                <Download className="w-4 h-4" /> Export RSVP Data to Excel (.csv)
              </button>
            </div>

            {currentEvent && (
              <div className="p-4 bg-teal-50 dark:bg-teal-950/30 rounded-2xl border border-teal-100 dark:border-teal-800/40 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400">{t('reports.formType')}</span>
                  <strong className="text-teal-700 dark:text-teal-300 block capitalize">{currentEvent.form_type.replace('_', ' ')}</strong>
                </div>
                <div>
                  <span className="text-slate-400">{t('reports.totalFamilies')}</span>
                  <strong className="text-teal-700 dark:text-teal-300 block">{currentEvent.total_rsvps || 0} Submitted</strong>
                </div>
                <div>
                  <span className="text-slate-400">{t('reports.totalHeadcount')}</span>
                  <strong className="text-teal-700 dark:text-teal-300 block">{currentEvent.total_headcount || 0} Confirmed</strong>
                </div>
                <div>
                  <span className="text-slate-400">{t('reports.eventDate')}</span>
                  <strong className="text-teal-700 dark:text-teal-300 block">{new Date(currentEvent.event_date).toLocaleDateString()}</strong>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200">
                    <th className="p-3 rounded-l-xl">{t('reports.colHousehold')}</th>
                    <th className="p-3">{t('reports.colHeadcount')}</th>
                    <th className="p-3">{t('reports.colAttending')}</th>
                    <th className="p-3">{t('reports.colDetails')}</th>
                    <th className="p-3 rounded-r-xl">{t('reports.colSubmitted')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {eventRsvps.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{householdName(r.family_id)}</td>
                      <td className="p-3 font-extrabold text-indigo-600 dark:text-indigo-400">{r.attending_count} Persons</td>
                      <td className="p-3 text-slate-600 dark:text-slate-300">
                        {attendeeNames(r.attendee_member_ids).split('; ').filter(Boolean).join(', ') || 'Entire Family'}
                      </td>
                      <td className="p-3 text-slate-600 dark:text-slate-300">
                        {r.response_data?.dietary_preference || r.response_data?.selected_poll_option || r.response_data?.exam_result || '—'}
                      </td>
                      <td className="p-3 text-slate-400">{new Date(r.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {eventRsvps.length === 0 && (
                <p className="text-center py-6 text-slate-400 text-xs font-semibold">{t('reports.noRsvps')}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* REPORT VIEW 2: POLLS & VOTING RESULTS */}
      {activeReportTab === 'polls' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{t('reports.pollResults')}</h3>
              <p className="text-xs text-slate-500">{t('reports.pollResultsSub')}</p>
            </div>
            <button
              onClick={exportPollResultsReport}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition border border-emerald-400/30"
            >
              <Download className="w-4 h-4" /> Export Poll Results to Excel (.csv)
            </button>
          </div>

          <div className="space-y-4">
            {pollEvents.map(poll => {
              const pRsvps = rsvps.filter(r => r.event_id === poll.id);
              const totalVotes = pRsvps.length;

              return (
                <div key={poll.id} className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">{poll.title}</h4>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">{poll.form_config?.poll_question}</p>
                    </div>
                    <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-extrabold px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                      {totalVotes} Total Votes
                    </span>
                  </div>

                  <div className="space-y-2 pt-1">
                    {(poll.form_config?.poll_options || []).map((opt, idx) => {
                      const count = pRsvps.filter(r => r.response_data?.selected_poll_option === opt).length;
                      const pct = totalVotes ? Math.round((count / totalVotes) * 100) : 0;
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs p-2 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
                          <span className="font-semibold text-slate-700 dark:text-slate-200">{opt}</span>
                          <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{count} Votes ({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* REPORT VIEW 3: HOUSEHOLD ROSTER */}
      {activeReportTab === 'families' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{t('reports.rosterExport')}</h3>
              <p className="text-xs text-slate-500">{t('reports.rosterExportSub')}</p>
            </div>
            <button
              onClick={exportFamiliesReport}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition border border-emerald-400/30"
            >
              <Download className="w-4 h-4" /> Export All Members to Excel (.csv)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200">
                  <th className="p-3 rounded-l-xl">{t('reports.colName')}</th>
                  <th className="p-3">{t('reports.colHousehold')}</th>
                  <th className="p-3">{t('reports.colRelation')}</th>
                  <th className="p-3">Age</th>
                  <th className="p-3">{t('reports.colOccupation')}</th>
                  <th className="p-3">{t('reports.colEducation')}</th>
                  <th className="p-3 rounded-r-xl">{t('reports.colMobile')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {allFamilyMembers.map(m => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">{m.full_name}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{householdName(m.family_id)}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{m.relation}</td>
                    <td className="p-3 font-semibold">{m.age} yrs</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{m.occupation || '—'}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{m.education || '—'}</td>
                    <td className="p-3 text-emerald-600 font-semibold">{m.mobile_number || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT VIEW 4: AWARDS LEDGER */}
      {activeReportTab === 'awards' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{t('reports.awardsLedger')}</h3>
              <p className="text-xs text-slate-500">{t('reports.awardsLedgerSub')}</p>
            </div>
            <button
              onClick={exportAwardsReport}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition border border-emerald-400/30"
            >
              <Download className="w-4 h-4" /> Export Awards to Excel (.csv)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200">
                  <th className="p-3 rounded-l-xl">{t('reports.colAwardTitle')}</th>
                  <th className="p-3">{t('reports.colCategory')}</th>
                  <th className="p-3">{t('reports.colRecipient')}</th>
                  <th className="p-3">{t('reports.colHousehold')}</th>
                  <th className="p-3">{t('reports.colAwardedBy')}</th>
                  <th className="p-3 rounded-r-xl">{t('reports.colDate')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {allAwards.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="p-3 font-bold text-amber-600 dark:text-amber-400">{a.award_title}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{a.category}</td>
                    <td className="p-3 font-semibold">{memberById.get(a.family_member_id)?.full_name || '—'}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{householdName(a.family_id)}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300">{a.awarded_by}</td>
                    <td className="p-3 text-slate-400">{a.award_date || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORT VIEW 5: DIRECTORY */}
      {activeReportTab === 'directory' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
            <div>
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base">{t('reports.directoryExport')}</h3>
              <p className="text-xs text-slate-500">{t('reports.directoryExportSub')}</p>
            </div>
            <button
              onClick={exportDirectoryReport}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition border border-emerald-400/30"
            >
              <Download className="w-4 h-4" /> Export Directory to Excel (.csv)
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-200">
                  <th className="p-3 rounded-l-xl">{t('reports.colTitle')}</th>
                  <th className="p-3">{t('reports.colCategory')}</th>
                  <th className="p-3">{t('reports.colContact')}</th>
                  <th className="p-3 rounded-r-xl">{t('reports.colEmergency')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {directory.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">{d.title}</td>
                    <td className="p-3 text-slate-600 dark:text-slate-300 capitalize">{d.category}</td>
                    <td className="p-3 font-semibold text-emerald-600">{d.contact_number || '—'}</td>
                    <td className="p-3">{d.is_emergency ? '🚨 Emergency' : 'Standard'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};
