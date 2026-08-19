import { useTranslation } from 'react-i18next';
import { matchesAny } from '../lib/textSearch';
import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, Clock, CheckCircle, XCircle, Filter, UserPlus, Search, AlertCircle, Eye, X, ArrowLeft, UserCheck, Home } from 'lucide-react';

export const AdminApprovalView = () => {
  const { t } = useTranslation();
  const {
    registrationRequests, approveRegistration, rejectRegistration,
    acknowledgeAutoApproval, currentRole,
  } = useAuth();
  const [filterStatus, setFilterStatus] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);

  if (!['super_admin', 'admin'].includes(currentRole)) {
    return (
      <div className="text-center py-16">
        <ShieldCheck className="w-12 h-12 mx-auto text-slate-400 mb-3" />
        <h3 className="font-bold text-slate-600 dark:text-slate-300">{t('approvals.denied')}</h3>
        <p className="text-sm text-slate-500 mt-1">{t('approvals.deniedBody')}</p>
      </div>
    );
  }

  const filteredRequests = registrationRequests
    .filter(r => filterStatus === 'all' || r.status === filterStatus)
    .filter(r =>
      matchesAny([r.full_name, r.email, r.family_name, r.village, r.taluka], searchTerm)
    );

  // Joined through the household-roster rule, so no committee decided it.
  // They are already inside; this list exists so somebody looks at them.
  const needsReview = registrationRequests.filter(
    r => r.auto_approved && !r.review_acknowledged_at && r.status !== 'rejected'
  );

  const statusCounts = {
    pending: registrationRequests.filter(r => r.status === 'pending').length,
    approved: registrationRequests.filter(r => r.status === 'approved').length,
    rejected: registrationRequests.filter(r => r.status === 'rejected').length,
  };

  const handleApprove = (id) => {
    approveRegistration(id);
  };

  const handleReject = () => {
    if (rejectTarget) {
      rejectRegistration(rejectTarget.id, rejectionReason);
      setShowRejectModal(false);
      setRejectTarget(null);
      setRejectionReason('');
    }
  };

  const openRejectModal = (req) => {
    setRejectTarget(req);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1"><Clock className="w-3 h-3" /> Pending</span>;
      case 'approved':
        return <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Approved</span>;
      case 'rejected':
        return <span className="bg-rose-500/10 text-rose-600 border border-rose-500/20 px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1"><XCircle className="w-3 h-3" /> Rejected</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-rose-900 via-pink-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl">
        <span className="bg-rose-500/30 text-rose-200 border border-rose-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
          {t('approvals.badge')}
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
          {t('approvals.title')}
        </h2>
        <p className="text-xs sm:text-sm text-rose-200 mt-1">
          {t('approvals.subtitle')}
        </p>
      </div>

      {needsReview.length > 0 && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-3">
          <div className="flex items-start gap-2">
            <UserCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-amber-800 dark:text-amber-200">
                {t('approvals.reviewTitle', { count: needsReview.length })}
              </h3>
              <p className="text-xs text-amber-700 dark:text-amber-300/90 leading-relaxed mt-0.5">
                {t('approvals.reviewBody')}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {needsReview.map(req => (
              <div
                key={req.id}
                className="flex flex-wrap items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/40 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {req.full_name}
                    <span className="ml-2 font-normal text-slate-500">{req.email}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                    <Home className="w-3 h-3 shrink-0" /> {req.family_name}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => acknowledgeAutoApproval(req.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition"
                  >
                    {t('approvals.reviewKeep')}
                  </button>
                  <button
                    type="button"
                    onClick={() => openRejectModal(req)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition"
                  >
                    {t('approvals.reviewRevoke')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800/40 text-center">
          <span className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{statusCounts.pending}</span>
          <p className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase mt-0.5">{t('approvals.pending')}</p>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800/40 text-center">
          <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{statusCounts.approved}</span>
          <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase mt-0.5">{t('approvals.approved')}</p>
        </div>
        <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-800/40 text-center">
          <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{statusCounts.rejected}</span>
          <p className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase mt-0.5">{t('approvals.rejected')}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder={t('approvals.searchPlaceholder')}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'pending', 'approved', 'rejected'].map(status => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold capitalize transition border ${
                filterStatus === status
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Requests List */}
      <div className="space-y-3">
        {filteredRequests.map(req => (
          <div
            key={req.id}
            className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {getStatusBadge(req.status)}
                  {req.declaration_accepted && (
                    <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> Declaration Signed
                    </span>
                  )}
                </div>

                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                  {req.full_name}
                </h3>

                <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <div><span className="text-slate-400 font-medium">{t('approvals.email')}</span>{req.email}</div>
                  <div><span className="text-slate-400 font-medium">{t('approvals.phone')}</span>{req.phone}</div>
                  <div><span className="text-slate-400 font-medium">{t('approvals.family')}</span>{req.family_name}</div>
                  <div><span className="text-slate-400 font-medium">{t('approvals.village')}</span>{req.village || '—'}</div>
                  <div><span className="text-slate-400 font-medium">{t('approvals.city')}</span>{req.city || '—'}{req.pincode ? ` — ${req.pincode}` : ''}</div>
                  <div className="col-span-2"><span className="text-slate-400 font-medium">{t('approvals.address')}</span>{req.address || '—'}</div>
                </div>

                <div className="text-[11px] text-slate-400 mt-1">
                  Applied: {new Date(req.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>

                {req.status === 'rejected' && req.rejection_reason && (
                  <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 rounded-xl p-2.5 text-xs text-rose-600 dark:text-rose-400 mt-2">
                    <strong>{t('approvals.rejectionReason')}</strong> {req.rejection_reason}
                  </div>
                )}

                {req.reviewed_at && (
                  <div className="text-[11px] text-slate-400">
                    Reviewed: {new Date(req.reviewed_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                )}
              </div>

              {/* Actions */}
              {req.status === 'pending' && (
                <div className="flex sm:flex-col gap-2 shrink-0">
                  <button
                    onClick={() => handleApprove(req.id)}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    onClick={() => openRejectModal(req)}
                    className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 flex items-center justify-center gap-1.5 transition active:scale-95"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {filteredRequests.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700">
            <UserPlus className="w-10 h-10 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('approvals.empty')}</p>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && rejectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-500" /> Reject Registration
              </h3>
              <button
                onClick={() => setShowRejectModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                You are rejecting the registration of <strong className="text-slate-900 dark:text-white">{rejectTarget.full_name}</strong> ({rejectTarget.email}).
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('approvals.reasonLabel')}
                </label>
                <textarea
                  rows={3}
                  placeholder={t('approvals.reasonPlaceholder')}
                  value={rejectionReason}
                  onChange={e => setRejectionReason(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleReject}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20"
                >
                  {t('approvals.confirmReject')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
