import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, Users, Award, MapPin, CheckCircle, Plus, FileText, Upload, ChevronRight, X, Sparkles, PieChart } from 'lucide-react';

export const EventsView = () => {
  const { events, rsvps, family, familyMembers, currentRole, submitRSVP, createEvent } = useAuth();
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming', 'analytics'

  // Structured RSVP Form state
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [attendingCount, setAttendingCount] = useState(1);
  const [dietaryPreference, setDietaryPreference] = useState('Pure Vegetarian');
  const [comments, setComments] = useState('');

  // Student Awards form state
  const [selectedChildId, setSelectedChildId] = useState('');
  const [examResult, setExamResult] = useState('');
  const [awardCategory, setAwardCategory] = useState('Grade 10 Board');
  const [docFileName, setDocFileName] = useState('');

  // Create Event Form state (Admin)
  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [formType, setFormType] = useState('attendance_checklist');

  const canManageEvents = ['super_admin', 'admin'].includes(currentRole);

  const openRSVPModal = (evt) => {
    setSelectedEvent(evt);
    // Find existing RSVP if any
    const existing = rsvps.find(r => r.event_id === evt.id && r.family_id === family.id);
    if (existing) {
      setSelectedMemberIds(existing.attendee_member_ids || []);
      setAttendingCount(existing.attending_count || 1);
      if (existing.response_data?.dietary_preference) setDietaryPreference(existing.response_data.dietary_preference);
      if (existing.response_data?.comments) setComments(existing.response_data.comments);
      if (existing.response_data?.selected_child_id) setSelectedChildId(existing.response_data.selected_child_id);
      if (existing.response_data?.exam_result) setExamResult(existing.response_data.exam_result);
      if (existing.response_data?.doc_file_name) setDocFileName(existing.response_data.doc_file_name);
    } else {
      // Default select all family members
      setSelectedMemberIds(familyMembers.map(m => m.id));
      setAttendingCount(familyMembers.length || 1);
      setDietaryPreference('Pure Vegetarian');
      setComments('');
      setSelectedChildId(familyMembers[2]?.id || familyMembers[0]?.id || '');
      setExamResult('96.4%');
      setDocFileName('');
    }
  };

  const toggleMemberSelection = (memId) => {
    let updated;
    if (selectedMemberIds.includes(memId)) {
      updated = selectedMemberIds.filter(id => id !== memId);
    } else {
      updated = [...selectedMemberIds, memId];
    }
    setSelectedMemberIds(updated);
    setAttendingCount(updated.length);
  };

  const handleRSVPSubmit = (e) => {
    e.preventDefault();
    if (!selectedEvent) return;

    if (selectedEvent.form_type === 'student_awards') {
      submitRSVP({
        event_id: selectedEvent.id,
        attending_count: 1,
        attendee_member_ids: [selectedChildId],
        response_data: {
          selected_child_id: selectedChildId,
          child_name: familyMembers.find(m => m.id === selectedChildId)?.full_name || '',
          exam_result: examResult,
          award_category: awardCategory,
          doc_file_name: docFileName || 'marksheet_grade10_verified.pdf',
        },
      });
    } else {
      submitRSVP({
        event_id: selectedEvent.id,
        attending_count: attendingCount,
        attendee_member_ids: selectedMemberIds,
        response_data: {
          dietary_preference: dietaryPreference,
          comments: comments,
        },
      });
    }

    setSelectedEvent(null);
  };

  const handleCreateEventSubmit = (e) => {
    e.preventDefault();
    if (!eventTitle || !eventDesc) return;
    createEvent({
      title: eventTitle,
      description: eventDesc,
      event_date: eventDate || new Date(Date.now() + 864000000).toISOString(),
      location: eventLocation || 'Main Community Center',
      form_type: formType,
    });
    setEventTitle('');
    setEventDesc('');
    setEventDate('');
    setEventLocation('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-violet-900 via-indigo-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-violet-500/30 text-violet-200 border border-violet-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            Structured Response Hub
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
            Events & Structured RSVPs
          </h2>
          <p className="text-xs sm:text-sm text-violet-200 mt-1">
            Broadcast events with structured forms (headcount checklist & student awards registration).
          </p>
        </div>

        {canManageEvents && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-violet-600 hover:bg-violet-700 text-white p-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95 border border-violet-400/30"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Create Event</span>
          </button>
        )}
      </div>

      {/* Admin Analytics Summary Banner (if Admin) */}
      {canManageEvents && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-100 dark:border-indigo-800/40">
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Total Active Events
            </span>
            <span className="text-xl font-extrabold text-indigo-950 dark:text-indigo-200 mt-0.5 block">
              {events.length}
            </span>
          </div>

          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-100 dark:border-emerald-800/40">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Confirmed Attendees
            </span>
            <span className="text-xl font-extrabold text-emerald-950 dark:text-emerald-200 mt-0.5 block">
              {events.reduce((acc, e) => acc + (e.total_headcount || 0), 0)} Headcount
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-100 dark:border-amber-800/40">
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <PieChart className="w-3.5 h-3.5" /> Household RSVPs
            </span>
            <span className="text-xl font-extrabold text-amber-950 dark:text-amber-200 mt-0.5 block">
              {rsvps.length} Submitted
            </span>
          </div>
        </div>
      )}

      {/* Events List */}
      <div className="space-y-4">
        {events.map(evt => {
          const userRsvp = rsvps.find(r => r.event_id === evt.id && r.family_id === family.id);
          const formattedDate = new Date(evt.event_date).toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });

          return (
            <div
              key={evt.id}
              className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700/80 shadow-sm hover:shadow-md transition"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {evt.form_type === 'student_awards' ? (
                      <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" /> Academic Awards Form
                      </span>
                    ) : (
                      <span className="bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> Family Attendance Checklist
                      </span>
                    )}

                    {userRsvp && (
                      <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" /> Response Submitted
                      </span>
                    )}
                  </div>

                  <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">
                    {evt.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {evt.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" /> {formattedDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" /> {evt.location}
                    </span>
                  </div>
                </div>

                {/* RSVP Action & Stats Button */}
                <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-700">
                  <div className="text-left sm:text-right">
                    <span className="text-[11px] font-medium text-slate-400">Current RSVPs</span>
                    <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                      {evt.total_rsvps || 0} Families ({evt.total_headcount || 0} Attending)
                    </div>
                  </div>

                  <button
                    onClick={() => openRSVPModal(evt)}
                    className={`w-full sm:w-auto px-5 py-2.5 rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm ${
                      userRsvp
                        ? 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-600'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                    }`}
                  >
                    <span>{userRsvp ? 'Edit Family RSVP' : 'Submit RSVP Form'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* STRUCTURED RSVP FORM MODAL */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Household Structured RSVP
                </span>
                <h3 className="font-extrabold text-slate-900 dark:text-white text-lg">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRSVPSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* FORM TYPE 1: Dinner / Gathering Attendance Checklist */}
              {selectedEvent.form_type !== 'student_awards' ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      Select Family Members Attending:
                    </label>
                    <div className="space-y-2">
                      {familyMembers.map(mem => {
                        const isSelected = selectedMemberIds.includes(mem.id);
                        return (
                          <div
                            key={mem.id}
                            onClick={() => toggleMemberSelection(mem.id)}
                            className={`p-3 rounded-2xl cursor-pointer transition flex items-center justify-between border ${
                              isSelected
                                ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-100'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-bold">{mem.full_name}</div>
                              <div className="text-[11px] text-slate-500">{mem.relation} ({mem.age} yrs)</div>
                            </div>
                            <div className={`w-5 h-5 rounded-lg flex items-center justify-center border ${
                              isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600'
                            }`}>
                              {isSelected && <CheckCircle className="w-3.5 h-3.5 fill-current" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Total Headcount
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={attendingCount}
                        onChange={e => setAttendingCount(parseInt(e.target.value) || 1)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-center"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Dietary Preference
                      </label>
                      <select
                        value={dietaryPreference}
                        onChange={e => setDietaryPreference(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Pure Vegetarian">Pure Vegetarian</option>
                        <option value="Jain Special">Jain Special</option>
                        <option value="No Sugar / Diabetic">Diabetic Special</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Special Requirements / Comments
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Senior citizen wheelchair seating needed"
                      value={comments}
                      onChange={e => setComments(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </>
              ) : (
                /* FORM TYPE 2: Student Merit Awards Form */
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Select Student / Child *
                    </label>
                    <select
                      value={selectedChildId}
                      onChange={e => setSelectedChildId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                    >
                      {familyMembers.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.full_name} ({m.relation}, {m.education || `${m.age} yrs`})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Award Category *
                      </label>
                      <select
                        value={awardCategory}
                        onChange={e => setAwardCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Grade 10 Board">Grade 10 Board</option>
                        <option value="Grade 12 Board">Grade 12 Board</option>
                        <option value="Undergraduate Degree">Undergraduate Degree</option>
                        <option value="Postgraduate">Postgraduate</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Latest Exam Result / % *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 96.4% or CGPA 9.8"
                        value={examResult}
                        onChange={e => setExamResult(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Upload Marksheet / Certificate Proof
                    </label>
                    <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-4 text-center bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 transition cursor-pointer">
                      <Upload className="w-6 h-6 mx-auto text-slate-400 mb-1" />
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                        {docFileName ? `Attached: ${docFileName}` : 'Click or tap to upload PDF/JPG proof'}
                      </p>
                      <input
                        type="file"
                        className="hidden"
                        id="doc-upload"
                        onChange={e => setDocFileName(e.target.files[0]?.name || 'marksheet_verified.pdf')}
                      />
                      <label htmlFor="doc-upload" className="text-[11px] text-indigo-600 font-bold cursor-pointer underline mt-1 block">
                        Browse Files
                      </label>
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20"
                >
                  Confirm & Submit RSVP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE EVENT MODAL (ADMIN) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Calendar className="w-5 h-5 text-violet-500" /> Create New Community Event
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEventSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Diwali Sneh Milan 2026"
                  value={eventTitle}
                  onChange={e => setEventTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Structured RSVP Form Type *
                  </label>
                  <select
                    value={formType}
                    onChange={e => setFormType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    <option value="attendance_checklist">Attendance & Headcount Checklist</option>
                    <option value="student_awards">Student Merit Awards Form</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Heritage Hall"
                    value={eventLocation}
                    onChange={e => setEventLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description & Details *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Explain event details..."
                  value={eventDesc}
                  onChange={e => setEventDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-600/20"
                >
                  Publish Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
