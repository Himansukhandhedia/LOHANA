import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { CelebrationsCard } from '../components/common/CelebrationsCard';
import { PanicAlertBanner } from '../components/common/PanicAlertBanner';
import { NewsRibbon } from '../components/common/NewsRibbon';
import { PhotoGallery } from '../components/common/PhotoGallery';
import { RoleBadge } from '../components/common/RoleBadge';
import { Megaphone, Plus, Pin, Trophy, Sparkles, HeartHandshake, AlertCircle, Trash2, Image, Filter, X } from 'lucide-react';

export const HomeView = () => {
  const { t } = useTranslation();
  const { broadcasts, currentRole, createBroadcast, deleteBroadcast } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State for creating Broadcasts
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('announcement');
  const [imageUrl, setImageUrl] = useState('');

  const canPostBroadcast = ['super_admin', 'admin', 'content_manager'].includes(currentRole);

  const categories = [
    { id: 'all' },
    { id: 'announcement', icon: Megaphone },
    { id: 'achievement', icon: Trophy },
    { id: 'good_news', icon: Sparkles },
    { id: 'condolence', icon: HeartHandshake },
  ];

  const filteredBroadcasts = selectedCategory === 'all'
    ? broadcasts
    : broadcasts.filter(b => b.category === selectedCategory);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !content) return;
    createBroadcast({
      title,
      content,
      category,
      image_url: imageUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80',
    });
    setTitle('');
    setContent('');
    setImageUrl('');
    setShowAddModal(false);
  };

  const getCategoryBadge = (cat) => {
    switch (cat) {
      case 'achievement':
        return <span className="bg-amber-500/10 text-amber-600 border border-amber-500/20 px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1"><Trophy className="w-3 h-3" /> {t('home.badge.achievement')}</span>;
      case 'good_news':
        return <span className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1"><Sparkles className="w-3 h-3" /> {t('home.badge.good_news')}</span>;
      case 'condolence':
        return <span className="bg-slate-500/10 text-slate-600 border border-slate-500/20 px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1"><HeartHandshake className="w-3 h-3" /> {t('home.badge.condolence')}</span>;
      default:
        return <span className="bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 px-2 py-0.5 rounded-full text-xs font-medium flex items-center gap-1"><Megaphone className="w-3 h-3" /> {t('home.badge.announcement')}</span>;
    }
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">

      {/* Above everything, including the page heading: somebody needs help. */}
      <PanicAlertBanner />

      {/* Top Banner & Action */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-3xl p-5 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex items-center justify-between relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md">
                {t('home.feedLabel')}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              {t('home.title')}
            </h2>
            <p className="text-xs sm:text-sm text-indigo-200 mt-1 max-w-lg">
              {t('home.subtitle')}
            </p>
          </div>

          {canPostBroadcast && (
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-indigo-500 hover:bg-indigo-600 text-white p-3 rounded-2xl shadow-lg font-bold text-xs flex items-center gap-1.5 shrink-0 transition hover:scale-105 active:scale-95 border border-indigo-400/30"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">{t('home.postBroadcast')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Headlines sit under the heading, not above it — the page identifies
          itself first. Clicking one jumps to that post in the feed below. */}
      <NewsRibbon />

      {/* Renders nothing at all when there is nothing to celebrate. */}
      <CelebrationsCard />

      {/* Category Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 border ${
              selectedCategory === cat.id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/20'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {cat.icon && <cat.icon className="w-3.5 h-3.5" />}
            {t(`home.categories.${cat.id}`)}
          </button>
        ))}
      </div>

      {/* Broadcast Cards Feed */}
      <div className="space-y-4">
        {filteredBroadcasts.map(item => (
          <article
            key={item.id}
            id={`broadcast-${item.id}`}
            className="bg-white dark:bg-slate-800 rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-700/80 shadow-sm hover:shadow-md transition duration-200 scroll-mt-24"
          >
            {item.image_url && (
              <div className="relative h-48 sm:h-56 w-full overflow-hidden bg-slate-900">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-full h-full object-cover hover:scale-105 transition duration-500"
                />
                {item.is_pinned && (
                  <span className="absolute top-3 left-3 bg-rose-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1 border border-rose-400/40">
                    <Pin className="w-3 h-3 fill-current" /> {t('home.pinned')}
                  </span>
                )}
                <div className="absolute bottom-3 left-3">
                  {getCategoryBadge(item.category)}
                </div>
              </div>
            )}

            <div className="p-5">
              {!item.image_url && (
                <div className="flex items-center justify-between mb-2">
                  {getCategoryBadge(item.category)}
                  {item.is_pinned && (
                    <span className="text-rose-600 font-bold text-xs flex items-center gap-1">
                      <Pin className="w-3 h-3 fill-current" /> {t('home.pinnedNotice')}
                    </span>
                  )}
                </div>
              )}

              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg leading-snug">
                {item.title}
              </h3>

              <p className="text-slate-600 dark:text-slate-300 text-sm mt-2.5 leading-relaxed whitespace-pre-line">
                {item.content}
              </p>

              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium">{t('home.issuedBy')} <strong className="text-slate-700 dark:text-slate-200">{item.author_name}</strong></span>
                <span>{new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>

              {canPostBroadcast && (
                <div className="mt-3 flex justify-end">
                  <button
                    onClick={() => deleteBroadcast(item.id)}
                    className="text-xs text-rose-500 hover:text-rose-600 font-medium flex items-center gap-1 p-1 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> {t('home.deleteNotice')}
                  </button>
                </div>
              )}
            </div>
          </article>
        ))}

        {filteredBroadcasts.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 p-6">
            <Megaphone className="w-10 h-10 mx-auto text-slate-400 mb-2" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{t('home.empty')}</p>
          </div>
        )}
      </div>

      <PhotoGallery />

      {/* Post Broadcast Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-lg flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-indigo-500" /> {t('home.modal.title')}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('home.modal.titleLabel')}
                </label>
                <input
                  type="text"
                  required
                  placeholder={t('home.modal.titlePlaceholder')}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('home.modal.categoryLabel')}
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="announcement">{t('home.badge.announcement')}</option>
                    <option value="achievement">{t('home.badge.achievement')}</option>
                    <option value="good_news">{t('home.badge.good_news')}</option>
                    <option value="condolence">{t('home.badge.condolence')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('home.modal.imageUrlLabel')}
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('home.modal.contentLabel')}
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder={t('home.modal.contentPlaceholder')}
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20"
                >
                  {t('home.modal.publish')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
