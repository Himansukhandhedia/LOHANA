import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Siren, MapPin, CheckCircle2, Loader2, AlertTriangle } from 'lucide-react';

/**
 * Raises a community-wide alert from a scanned ID card.
 *
 * Used by a stranger at a roadside, so everything is optional and the
 * happy path is a single press. Name, number, a note and location are
 * offered but never demanded — a form that must be completed is a form
 * nobody completes when someone is lying in the road.
 */
const anonClient = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://unconfigured.supabase.co',
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'unconfigured',
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
);

export const PanicButton = ({ token, memberName }) => {
  const [expanded, setExpanded] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  const [helperName, setHelperName] = useState('');
  const [helperPhone, setHelperPhone] = useState('');
  const [note, setNote] = useState('');
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);

  const shareLocation = () => {
    if (!navigator.geolocation) {
      setError('Location is not available on this device.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => {
        // Refusing location must not block the alert.
        setError('Could not get location. You can still send the alert.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const { data, error: rpcError } = await anonClient.rpc('raise_panic_alert', {
        card_token: token,
        helper_name: helperName || null,
        helper_phone: helperPhone || null,
        note: note || null,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        location_text: coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : null,
      });

      if (rpcError) throw new Error(rpcError.message);
      if (!data?.ok) {
        setError(
          data?.reason === 'rate_limited'
            ? 'An alert for this member was already sent moments ago. The samaj has been notified.'
            : 'This card was not recognised.'
        );
        return;
      }
      setSent(true);
    } catch {
      setError('Could not send the alert. Please call one of the numbers above.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="bg-emerald-600/15 border border-emerald-500/40 rounded-3xl p-5 text-center">
        <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
        <h2 className="font-extrabold text-emerald-300">Alert sent</h2>
        <p className="text-sm text-slate-300 mt-1 leading-relaxed">
          The samaj has been notified that {memberName} needs help
          {coords ? ', along with the location you shared' : ''}. Please stay with them
          if you can, and call the numbers above.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-rose-600/10 border border-rose-500/40 rounded-3xl p-5">
      <h2 className="text-xs font-extrabold uppercase tracking-wider text-rose-300 mb-1">
        Need help for this person?
      </h2>
      <p className="text-[11px] text-slate-400 mb-4 leading-relaxed">
        Press once to alert the community. Your own details are optional.
      </p>

      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="w-full py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 transition active:scale-[0.98]"
        >
          <Siren className="w-6 h-6" /> ALERT THE COMMUNITY
        </button>
      ) : (
        <div className="space-y-3">
          <input
            type="text"
            value={helperName}
            onChange={e => setHelperName(e.target.value)}
            placeholder="Your name (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          />
          <input
            type="tel"
            value={helperPhone}
            onChange={e => setHelperPhone(e.target.value)}
            placeholder="Your phone (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          />
          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="What has happened? (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
          />

          <button
            type="button"
            onClick={shareLocation}
            disabled={locating}
            className={`w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
              coords
                ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-white/5 text-slate-200 border border-white/10 hover:bg-white/10'
            }`}
          >
            {locating
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Getting location…</>
              : coords
                ? <><CheckCircle2 className="w-4 h-4" /> Location attached</>
                : <><MapPin className="w-4 h-4" /> Share this location (optional)</>}
          </button>

          {error && (
            <p className="text-xs text-amber-300 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {error}
            </p>
          )}

          <button
            type="button"
            onClick={send}
            disabled={sending}
            className="w-full py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 transition active:scale-[0.98] disabled:opacity-70"
          >
            {sending
              ? <><Loader2 className="w-5 h-5 animate-spin" /> Sending…</>
              : <><Siren className="w-6 h-6" /> SEND ALERT NOW</>}
          </button>
        </div>
      )}
    </div>
  );
};
