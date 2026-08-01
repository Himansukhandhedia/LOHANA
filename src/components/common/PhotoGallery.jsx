import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Images, Plus, Trash2, X, Upload, Loader2, AlertCircle, ImageOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Community photo gallery — horizontally scrolling strip on the home page,
 * with a lightbox on tap.
 *
 * Content is curated: only admins and content managers can add or remove.
 * Ordinary members see the strip and nothing else.
 */
export const PhotoGallery = () => {
  const { t } = useTranslation();
  const {
    galleryPhotos, currentRole, addGalleryPhoto, removeGalleryPhoto, uploadGalleryImage,
  } = useAuth();

  const canManage = ['super_admin', 'admin', 'content_manager'].includes(currentRole);

  const [showAdd, setShowAdd] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploaded, setUploaded] = useState(null); // { path, previewUrl }
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const photos = galleryPhotos || [];

  // Nothing to show and nothing you could do about it — stay out of the way.
  if (photos.length === 0 && !canManage) return null;

  const resetForm = () => {
    setCaption(''); setImageUrl(''); setUploaded(null); setError(null);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      setUploaded(await uploadGalleryImage(file));
      setImageUrl('');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!uploaded && !imageUrl.trim()) {
      setError(t('gallery.needImage'));
      return;
    }
    setSaving(true);
    const ok = await addGalleryPhoto({
      photo_path: uploaded?.path || null,
      image_url: uploaded ? null : imageUrl.trim(),
      caption: caption.trim(),
    });
    setSaving(false);
    if (ok) { setShowAdd(false); resetForm(); }
  };

  return (
    <section className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <Images className="w-4 h-4 text-indigo-500" /> {t('gallery.heading')}
        </h3>
        {canManage && (
          <button
            type="button"
            onClick={() => { resetForm(); setShowAdd(true); }}
            className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-xs font-bold hover:bg-indigo-500/20 transition flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> {t('gallery.add')}
          </button>
        )}
      </div>

      {photos.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">{t('gallery.empty')}</p>
      ) : (
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {photos.map(p => (
            <figure key={p.id} className="relative shrink-0 w-40 group">
              <button
                type="button"
                onClick={() => p.display_url && setLightbox(p)}
                className="block w-full h-28 rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-700"
              >
                {p.display_url ? (
                  <img
                    src={p.display_url}
                    alt={p.caption || t('gallery.heading')}
                    loading="lazy"
                    className="w-full h-full object-cover hover:scale-105 transition duration-300"
                    // A dead external URL should read as "missing", not as a
                    // torn-page icon with the caption spilling out beside it.
                    onError={e => { e.currentTarget.style.display = 'none'; }}
                  />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-slate-400">
                    <ImageOff className="w-6 h-6" />
                  </span>
                )}
              </button>
              {p.caption && (
                <figcaption className="mt-1.5 text-[11px] text-slate-600 dark:text-slate-300 truncate">
                  {p.caption}
                </figcaption>
              )}
              {canManage && (
                <button
                  type="button"
                  onClick={() => removeGalleryPhoto(p.id, p.photo_path)}
                  aria-label={t('gallery.remove')}
                  className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-slate-950/60 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-rose-600 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </figure>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="max-w-3xl w-full" onClick={e => e.stopPropagation()}>
            <img src={lightbox.display_url} alt={lightbox.caption || ''} className="w-full max-h-[75vh] object-contain rounded-2xl" />
            <div className="flex items-center justify-between gap-3 mt-3">
              <p className="text-sm text-white/90">{lightbox.caption}</p>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="shrink-0 p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition"
                aria-label={t('common.close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add photo (admins / content managers) */}
      {showAdd && (
        <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 dark:border-slate-700">
              <h3 className="font-extrabold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Images className="w-5 h-5 text-indigo-500" /> {t('gallery.addTitle')}
              </h3>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-4">
              <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="w-full py-4 rounded-2xl border-2 border-dashed border-indigo-500/40 hover:border-indigo-500 bg-indigo-500/5 text-indigo-700 dark:text-indigo-300 font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {uploading
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('common.loading')}</>
                  : <><Upload className="w-4 h-4" /> {t('gallery.chooseFile')}</>}
              </button>

              {uploaded && (
                <img src={uploaded.previewUrl} alt="" className="w-full h-36 object-cover rounded-2xl" />
              )}

              {!uploaded && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {t('gallery.orUrl')}
                  </label>
                  <input
                    type="url"
                    placeholder="https://…"
                    value={imageUrl}
                    onChange={e => { setImageUrl(e.target.value); setError(null); }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t('gallery.caption')}
                </label>
                <input
                  type="text"
                  placeholder={t('gallery.captionPlaceholder')}
                  value={caption}
                  onChange={e => setCaption(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {error && (
                <p className="text-xs text-rose-500 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700">
                  {t('common.cancel')}
                </button>
                <button type="submit" disabled={saving || uploading} className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md disabled:opacity-60">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
