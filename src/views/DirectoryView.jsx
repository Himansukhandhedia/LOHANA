import { matchesAny } from '../lib/textSearch';
import { DIRECTORY_CATEGORIES, URGENT_CATEGORIES, STANDARD_HELPLINES } from '../lib/directoryCategories';
import { BHARUCH_CONTACTS } from '../lib/bharuchContacts';
import { toDialable, formatPhone } from '../lib/phone';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { PhoneCall, Building2, Globe, Users, ExternalLink, ShieldAlert, Plus, Trash2, X, Search, Shield, Flame, Stethoscope, GraduationCap, Landmark, Zap, Bus, Pencil } from 'lucide-react';

export const DirectoryView = () => {
  const { t } = useTranslation();
  const { directory, currentRole, addDirectoryItem, updateDirectoryItem, deleteDirectoryItem } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [seeding, setSeeding] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('emergency');
  const [contactNumber, setContactNumber] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);

  const canManageDirectory = ['super_admin', 'admin', 'content_manager'].includes(currentRole);

  const filteredDirectory = directory.filter(item =>
    matchesAny([item.title, item.description, item.category], searchTerm)
  );

  // Compare on the dialable form, not the raw string. Stored numbers are
  // normalised to +91…, so matching raw digits would never find `02642 243515`
  // against a saved `+912642243515` — the seed would duplicate on every visit.
  const digitsOf = (n) => toDialable(n).replace(/\D/g, '');

  const existingNumbers = new Set(
    (directory || []).map(i => digitsOf(i.contact_number)).filter(Boolean)
  );
  const hasStandardHelplines = STANDARD_HELPLINES.every(h => existingNumbers.has(digitsOf(h.number)));

  /** Adds only entries whose number is not already listed. */
  const seedEntries = async (entries) => {
    setSeeding(true);
    try {
      for (const e of entries) {
        if (existingNumbers.has(digitsOf(e.number))) continue;
        await addDirectoryItem({
          title: e.title,
          category: e.category,
          contact_number: toDialable(e.number),
          description: e.description,
          link_url: e.link_url || null,
          is_emergency: URGENT_CATEGORIES.has(e.category),
        });
      }
    } finally {
      setSeeding(false);
    }
  };

  const seedStandardHelplines = () =>
    seedEntries(STANDARD_HELPLINES.map(h => ({
      title: t(`seedContacts.${h.key}`),
      category: h.category,
      number: h.number,
      description: t('seedContacts.nationalNote'),
    })));

  const seedBharuchContacts = () =>
    seedEntries(BHARUCH_CONTACTS.map(c => ({
      ...c,
      // Provenance travels with the entry so an admin can tell later whether
      // a number came from the samaj directory or a government listing.
      description: [c.description, c.source].filter(Boolean).join(' · '),
      link_url: c.link,
    })));

  const hasBharuchContacts = BHARUCH_CONTACTS.every(c => existingNumbers.has(digitsOf(c.number)));

  const isUrgent = (i) => i.is_emergency || URGENT_CATEGORIES.has(i.category);
  const emergencyItems = filteredDirectory.filter(isUrgent);
  const generalItems = filteredDirectory.filter(i => !isUrgent(i));

  const CATEGORY_ICONS = {
    emergency: [PhoneCall, 'text-rose-500'],
    police: [Shield, 'text-blue-600'],
    fire: [Flame, 'text-orange-500'],
    hospital: [Stethoscope, 'text-rose-500'],
    school: [GraduationCap, 'text-sky-500'],
    government: [Landmark, 'text-amber-600'],
    utility: [Zap, 'text-yellow-500'],
    transport: [Bus, 'text-teal-500'],
    committee: [Users, 'text-emerald-500'],
    website: [Globe, 'text-indigo-500'],
  };

  const getIcon = (iconName, category) => {
    const [Icon, tone] = CATEGORY_ICONS[category] || [Building2, 'text-slate-500'];
    return <Icon className={`w-5 h-5 ${tone}`} />;
  };

  const resetForm = () => {
    setTitle('');
    setCategory('emergency');
    setContactNumber('');
    setLinkUrl('');
    setDescription('');
    setIsEmergency(false);
  };

  const openAdd = () => {
    setEditingItem(null);
    resetForm();
    setShowAddModal(true);
  };

  /** Loads an existing entry into the same form the add flow uses. */
  const openEdit = (item) => {
    setEditingItem(item);
    setTitle(item.title || '');
    setCategory(item.category || 'emergency');
    setContactNumber(item.contact_number || '');
    setLinkUrl(item.link_url || '');
    setDescription(item.description || '');
    setIsEmergency(Boolean(item.is_emergency));
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!title) return;

    const payload = {
      title,
      category,
      // Normalised on the way in, so a hand-typed 02642… is stored in the
      // same dialable form as everything the seed added.
      contact_number: contactNumber ? toDialable(contactNumber) : null,
      link_url: linkUrl,
      description,
      is_emergency: isEmergency || URGENT_CATEGORIES.has(category),
    };

    const ok = editingItem
      ? await updateDirectoryItem(editingItem.id, payload)
      : await addDirectoryItem(payload);

    if (ok) {
      setShowAddModal(false);
      setEditingItem(null);
      resetForm();
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            {t('directory.badge')}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
            {t('directory.title')}
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200 mt-1">
            {t('directory.subtitle')}
          </p>
        </div>

        {canManageDirectory && (
          <button
            onClick={openAdd}
            className="bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95 border border-emerald-400/30"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('directory.addEntry')}</span>
          </button>
        )}
      </div>

      {/* One-click seed of the nationally standardised helplines. Offered only
          while they are absent, and only to someone who can manage entries. */}
      {canManageDirectory && !hasStandardHelplines && (
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-500/5 p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {t('seedContacts.addStandard')}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t('seedContacts.addStandardHint')}
            </p>
          </div>
          <button
            type="button"
            onClick={seedStandardHelplines}
            disabled={seeding}
            className="shrink-0 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition disabled:opacity-60"
          >
            {seeding ? '…' : t('directory.addEntry')}
          </button>
        </div>
      )}

      {/* Bharuch district listings, transcribed from official government
          pages. Separate from the national helplines above because these are
          local, larger, and worth verifying before the samaj leans on them. */}
      {canManageDirectory && !hasBharuchContacts && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-500/5 p-4 flex items-start gap-3">
          <Landmark className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {t('seedContacts.addBharuch')}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {t('seedContacts.addBharuchHint', { count: BHARUCH_CONTACTS.length })}
            </p>
          </div>
          <button
            type="button"
            onClick={seedBharuchContacts}
            disabled={seeding}
            className="shrink-0 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition disabled:opacity-60"
          >
            {seeding ? '…' : t('directory.addEntry')}
          </button>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder={t('directory.searchPlaceholder')}
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Emergency Hotlines Section */}
      {emergencyItems.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5 px-1">
            <ShieldAlert className="w-4 h-4" /> {t('directory.emergencyHeading')}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {emergencyItems.map(item => (
              <div
                key={item.id}
                className="bg-rose-500/5 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm hover:border-rose-300 transition"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-xl bg-rose-500/10 text-rose-600">
                      <PhoneCall className="w-4 h-4" />
                    </span>
                    <h4 className="font-extrabold text-slate-900 dark:text-slate-100 text-sm">
                      {item.title}
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pl-8">
                    {item.description}
                  </p>
                </div>

                {item.contact_number && (
                  <a
                    href={`tel:${toDialable(item.contact_number)}`}
                    className="bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 shrink-0 shadow-md shadow-rose-600/20 active:scale-95 transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> {t('directory.call')}
                  </a>
                )}

                {/* Emergency entries are the ones most worth correcting, so
                    they get the same edit/delete controls as the rest. */}
                {canManageDirectory && (
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(item)}
                      aria-label={t('directory.edit')}
                      title={t('directory.edit')}
                      className="text-rose-400 hover:text-indigo-600 p-1 rounded-lg hover:bg-white/60 dark:hover:bg-slate-800 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteDirectoryItem(item.id)}
                      aria-label={t('gallery.remove')}
                      className="text-rose-400 hover:text-rose-600 p-1 rounded-lg hover:bg-white/60 dark:hover:bg-slate-800 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* General Directory & Portal Links Section */}
      <section className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-1">
          <Building2 className="w-4 h-4 text-indigo-500" /> {t('directory.portalsHeading')}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {generalItems.map(item => (
            <div
              key={item.id}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-sm hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700">
                      {getIcon(item.icon_name, item.category)}
                    </span>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                        {item.title}
                      </h4>
                      <span className="text-[10px] font-semibold uppercase text-indigo-600 dark:text-indigo-400">
                        {t(`directory.categories.${item.category}`, { defaultValue: item.category })}
                      </span>
                    </div>
                  </div>

                  {canManageDirectory && (
                    <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={() => openEdit(item)}
                      aria-label={t('directory.edit')}
                      title={t('directory.edit')}
                      className="text-slate-400 hover:text-indigo-500 p-1 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteDirectoryItem(item.id)}
                      aria-label={t('gallery.remove')}
                      className="text-slate-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                {item.contact_number && (
                  <a
                    href={`tel:${toDialable(item.contact_number)}`}
                    className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-500" /> {formatPhone(item.contact_number)}
                  </a>
                )}

                {item.link_url && (
                  <a
                    href={item.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition"
                  >
                    <span>{t('directory.visitLink')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ADD DIRECTORY ITEM MODAL (ADMIN / CONTENT MANAGER) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-500" /> {editingItem ? t('directory.modal.editTitle') : t('directory.modal.title')}
              </h3>
              <button
                onClick={() => { setShowAddModal(false); setEditingItem(null); }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('directory.modal.titleLabel')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('directory.modal.titlePlaceholder')}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('directory.modal.categoryLabel')}
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {DIRECTORY_CATEGORIES.map(c => (
                      <option key={c} value={c}>{t(`directory.categories.${c}`)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('directory.modal.phoneLabel')}
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98000 00000"
                    value={contactNumber}
                    onChange={e => setContactNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('directory.modal.urlLabel')}
                </label>
                <input
                  type="url"
                  placeholder="https://lohanacommunity.org"
                  value={linkUrl}
                  onChange={e => setLinkUrl(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('directory.modal.descriptionLabel')}
                </label>
                <textarea
                  rows={2}
                  placeholder={t('directory.modal.descriptionPlaceholder')}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditingItem(null); }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                >
                  {t('directory.modal.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
