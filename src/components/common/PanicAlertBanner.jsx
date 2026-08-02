import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Siren, MapPin, Phone, Check, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { toDialable, formatPhone } from '../../lib/phone';

/** Alerts older than this are history, not something to sound an alarm over. */
const ACTIVE_WINDOW_MINUTES = 120;

/**
 * Plays a short repeating two-tone siren via the Web Audio API.
 *
 * Generated rather than shipped as a file: no asset to load at the moment it
 * is needed, and no dependency on a network that may be the reason the member
 * is looking at their phone in the first place.
 *
 * Browsers refuse audio until the user has interacted with the page, so this
 * can fail silently — the banner is the guarantee, the sound is a bonus.
 */
const playSiren = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;

    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 660, now + i * 0.35);
      gain.gain.setValueAtTime(0.0001, now + i * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.3, now + i * 0.35 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.35 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.35);
      osc.stop(now + i * 0.35 + 0.32);
    }

    setTimeout(() => ctx.close(), 2000);
  } catch {
    // Audio blocked or unavailable — the visual alert still stands.
  }
};

export const PanicAlertBanner = () => {
  const { t } = useTranslation();
  const { panicAlerts, allFamilyMembers, familyMembers, resolvePanicAlert } = useAuth();
  const [dismissed, setDismissed] = useState(() => new Set());
  const announced = useRef(new Set());

  const active = useMemo(() => {
    const cutoff = Date.now() - ACTIVE_WINDOW_MINUTES * 60 * 1000;
    return (panicAlerts || []).filter(
      a => !a.resolved_at && new Date(a.created_at).getTime() > cutoff && !dismissed.has(a.id)
    );
  }, [panicAlerts, dismissed]);

  // Sound once per alert, never on re-render or on alerts already seen.
  useEffect(() => {
    const fresh = active.filter(a => !announced.current.has(a.id));
    if (fresh.length === 0) return;
    fresh.forEach(a => announced.current.add(a.id));
    playSiren();
  }, [active]);

  if (active.length === 0) return null;

  const nameFor = (memberId) => {
    const pool = [...(allFamilyMembers || []), ...(familyMembers || [])];
    return pool.find(m => m.id === memberId)?.full_name || t('panic.aMember');
  };

  return (
    <div className="space-y-3">
      {active.map(alert => (
        <div
          key={alert.id}
          role="alert"
          className="rounded-3xl border-2 border-rose-500 bg-rose-600/10 dark:bg-rose-950/40 p-5 animate-pulse-glow"
        >
          <div className="flex items-start gap-3">
            <span className="p-2.5 rounded-2xl bg-rose-600 text-white shrink-0 animate-pulse">
              <Siren className="w-5 h-5" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                {t('panic.heading')}
              </p>
              <p className="text-base font-black text-slate-900 dark:text-white leading-snug">
                {t('panic.needsHelp', { name: nameFor(alert.member_id) })}
              </p>

              {alert.note && (
                <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">“{alert.note}”</p>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {new Date(alert.created_at).toLocaleString()}
                {alert.helper_name && <> · {t('panic.reportedBy', { name: alert.helper_name })}</>}
              </p>

              <div className="flex flex-wrap gap-2 mt-3">
                {alert.helper_phone && (
                  <a
                    href={`tel:${toDialable(alert.helper_phone)}`}
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-700 transition"
                  >
                    <Phone className="w-3.5 h-3.5" /> {formatPhone(alert.helper_phone)}
                  </a>
                )}

                {alert.latitude != null && alert.longitude != null && (
                  <a
                    href={`https://www.google.com/maps?q=${alert.latitude},${alert.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-indigo-700 transition"
                  >
                    <MapPin className="w-3.5 h-3.5" /> {t('panic.openMap')}
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => resolvePanicAlert(alert.id)}
                  className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-300 dark:hover:bg-slate-600 transition"
                >
                  <Check className="w-3.5 h-3.5" /> {t('panic.markHandled')}
                </button>
              </div>
            </div>

            {/* Hides it for this member only; the alert stays open for others. */}
            <button
              type="button"
              onClick={() => setDismissed(prev => new Set(prev).add(alert.id))}
              aria-label={t('common.close')}
              className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
