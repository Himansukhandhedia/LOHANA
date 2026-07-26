import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { PhoneCall, Building2, Globe, Users, ExternalLink, ShieldAlert, Plus, Trash2, X, Search } from 'lucide-react';

export const DirectoryView = () => {
  const { directory, currentRole, addDirectoryItem, deleteDirectoryItem } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('emergency');
  const [contactNumber, setContactNumber] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [description, setDescription] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);

  const canManageDirectory = ['super_admin', 'admin', 'content_manager'].includes(currentRole);

  const filteredDirectory = directory.filter(item =>
    item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const emergencyItems = filteredDirectory.filter(i => i.is_emergency || i.category === 'emergency');
  const generalItems = filteredDirectory.filter(i => !i.is_emergency && i.category !== 'emergency');

  const getIcon = (iconName, category) => {
    if (category === 'emergency') return <PhoneCall className="w-5 h-5 text-rose-500" />;
    if (category === 'website') return <Globe className="w-5 h-5 text-indigo-500" />;
    if (category === 'committee') return <Users className="w-5 h-5 text-emerald-500" />;
    return <Building2 className="w-5 h-5 text-slate-500" />;
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!title) return;
    addDirectoryItem({
      title,
      category,
      contact_number: contactNumber,
      link_url: linkUrl,
      description,
      is_emergency: isEmergency || category === 'emergency',
    });
    setTitle('');
    setContactNumber('');
    setLinkUrl('');
    setDescription('');
    setIsEmergency(false);
    setShowAddModal(false);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-3xl p-5 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
            Verified Community Resources
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
            Emergency Contacts & Directory
          </h2>
          <p className="text-xs sm:text-sm text-emerald-200 mt-1">
            Important community hotlines, official websites, and committee contact desks.
          </p>
        </div>

        {canManageDirectory && (
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95 border border-emerald-400/30"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Entry</span>
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search directory by title, category, or description..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Emergency Hotlines Section */}
      {emergencyItems.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1.5 px-1">
            <ShieldAlert className="w-4 h-4" /> 24/7 Emergency Helplines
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
                    href={`tel:${item.contact_number}`}
                    className="bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 shrink-0 shadow-md shadow-rose-600/20 active:scale-95 transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5" /> Call
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* General Directory & Portal Links Section */}
      <section className="space-y-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-1">
          <Building2 className="w-4 h-4 text-indigo-500" /> Community Portals & Helpdesks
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
                        {item.category}
                      </span>
                    </div>
                  </div>

                  {canManageDirectory && (
                    <button
                      onClick={() => deleteDirectoryItem(item.id)}
                      className="text-slate-400 hover:text-rose-500 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
                {item.contact_number && (
                  <a
                    href={`tel:${item.contact_number}`}
                    className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-500" /> {item.contact_number}
                  </a>
                )}

                {item.link_url && (
                  <a
                    href={item.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition"
                  >
                    <span>Visit Link</span>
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
                <Building2 className="w-5 h-5 text-emerald-500" /> Add Directory Record
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Title / Desk Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Medical Relief Helpline"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="emergency">Emergency Helpline</option>
                    <option value="committee">Committee Desk</option>
                    <option value="website">Website / Portal</option>
                    <option value="facility">Community Hall / Facility</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Contact Phone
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
                  Website URL (Optional)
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
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Operating hours, services, office details..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20"
                >
                  Save Directory Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
