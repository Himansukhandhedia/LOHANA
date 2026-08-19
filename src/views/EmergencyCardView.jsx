import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { HeartPulse, Phone, Droplets, Home, AlertTriangle, Loader2 } from 'lucide-react';
import { PanicButton } from '../components/common/PanicButton';

/**
 * Public emergency page reached by scanning the QR on a member's ID card.
 *
 * Renders with no session — a paramedic or passer-by has no login and never
 * will, and a card that demands one is useless in the moment it matters.
 *
 * It uses its own throwaway Supabase client rather than the app's: this page
 * mounts before AuthProvider and must never touch, refresh or clobber a
 * stored session belonging to whoever happens to own the phone.
 */
const anonClient = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'https://unconfigured.supabase.co',
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'unconfigured',
  { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
);

const tel = (n) => String(n || '').replace(/[^\d+]/g, '');

export const EmergencyCardView = ({ token }) => {
  const [state, setState] = useState('loading');
  const [card, setCard] = useState(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const { data, error } = await anonClient.rpc('public_emergency_card', { card_token: token });
      if (cancelled) return;
      if (error || !data) {
        setState('notfound');
        return;
      }
      setCard(data);
      setState('ready');
    })();

    return () => { cancelled = true; };
  }, [token]);

  if (state === 'loading') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-rose-400 animate-spin" />
      </div>
    );
  }

  if (state === 'notfound') {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6">
        <div className="text-center max-w-sm">
          <AlertTriangle className="w-10 h-10 mx-auto text-amber-400 mb-3" />
          <h1 className="text-lg font-bold mb-2">Card not recognised</h1>
          <p className="text-sm text-slate-400">
            This code does not match any member card. Please check the card or contact the samaj office.
          </p>
        </div>
      </div>
    );
  }

  const contacts = card.contacts || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 px-4 py-8">
      <div className="max-w-md mx-auto space-y-4">

        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 text-[11px] font-extrabold uppercase tracking-wider border border-rose-500/30">
            <HeartPulse className="w-3.5 h-3.5" /> Emergency Information
          </span>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-6 text-center">
          <h1 className="text-2xl font-black">{card.full_name}</h1>
          {card.family_name && (
            <p className="text-sm text-slate-400 mt-1 flex items-center justify-center gap-1.5">
              <Home className="w-3.5 h-3.5" /> {card.family_name}
            </p>
          )}
          {card.village && <p className="text-xs text-slate-500 mt-0.5">{card.village}, Bharuch</p>}

          {card.blood_group && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-rose-500/15 border border-rose-500/30">
              <Droplets className="w-5 h-5 text-rose-400" />
              <span className="text-xs text-rose-200 font-semibold">Blood group</span>
              <span className="text-xl font-black text-rose-300">{card.blood_group}</span>
            </div>
          )}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-3xl p-5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-3">
            Call in an emergency
          </h2>

          {contacts.length === 0 ? (
            <p className="text-sm text-slate-400">
              No emergency contact has been recorded for this household yet.
            </p>
          ) : (
            <div className="space-y-2">
              {contacts.map((c, i) => (
                <a
                  key={`${c.phone}-${i}`}
                  href={`tel:${tel(c.phone)}`}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-emerald-600/90 hover:bg-emerald-600 transition active:scale-[0.98]"
                >
                  <Phone className="w-5 h-5 shrink-0" />
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block font-bold text-sm truncate">{c.name}</span>
                    {c.relation && <span className="block text-[11px] text-emerald-100">{c.relation}</span>}
                  </span>
                  <span className="text-sm font-extrabold tabular-nums shrink-0">{c.phone}</span>
                </a>
              ))}
            </div>
          )}
        </div>

        <PanicButton token={token} memberName={card.full_name} />

        {/* National numbers, in case the household's own contacts do not answer. */}
        <div className="grid grid-cols-3 gap-2">
          {[['112', 'All emergencies'], ['108', 'Ambulance'], ['101', 'Fire']].map(([num, label]) => (
            <a
              key={num}
              href={`tel:${num}`}
              className="text-center p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition"
            >
              <div className="text-lg font-black text-rose-300">{num}</div>
              <div className="text-[10px] text-slate-400">{label}</div>
            </a>
          ))}
        </div>

        <p className="text-center text-[11px] text-slate-600 pt-2">
          Raghuvanshi Lohana Samaj, Ankleshwar
        </p>
      </div>
    </div>
  );
};
