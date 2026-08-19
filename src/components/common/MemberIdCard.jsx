import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'qrcode';
import { Printer, X, Droplets, Loader2 } from 'lucide-react';
import { COMMUNITY_NAME, COMMUNITY_SHORT_NAME, JALARAM_BAPA_IMAGE_URL } from '../../lib/supabase';
import { emergencyCardUrl } from '../../lib/publicUrl';

/**
 * Printable member ID card, roughly credit-card sized.
 *
 * Kept deliberately sparse: name, household, blood group, and a QR code. The
 * card cannot hold a household's whole emergency list legibly at 86mm wide,
 * and a list printed months ago goes stale — so the QR carries that instead,
 * resolving to a page that is always current.
 */
export const MemberIdCard = ({ member, familyName, onClose }) => {
  const { t } = useTranslation();
  const [qr, setQr] = useState(null);

  const cardUrl = emergencyCardUrl(member?.id_token);

  useEffect(() => {
    let cancelled = false;
    // No usable public address means no honest QR to draw.
    if (!cardUrl) return undefined;

    QRCode.toDataURL(cardUrl, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(url => { if (!cancelled) setQr(url); })
      .catch(() => { if (!cancelled) setQr(null); });

    return () => { cancelled = true; };
  }, [cardUrl, member?.id_token]);

  if (!member) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md my-auto">

        {/* Screen-only controls */}
        <div className="flex items-center justify-between mb-3 print:hidden">
          <h3 className="font-extrabold text-white text-sm">{t('idCard.title')}</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Printer className="w-4 h-4" /> {t('idCard.print')}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('common.close')}
              className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* The card itself — `print-card` is what the print stylesheet keeps */}
        <div className="print-card bg-white rounded-2xl overflow-hidden shadow-2xl">
          <div className="h-1.5 bg-gradient-to-r from-amber-500 via-indigo-600 to-amber-500" />

          <div className="p-4 flex gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-2">
                <img
                  src={JALARAM_BAPA_IMAGE_URL}
                  alt=""
                  className="w-8 h-8 rounded-lg object-contain ring-1 ring-amber-500/40 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-tight text-slate-900 leading-tight truncate">
                    {COMMUNITY_SHORT_NAME}
                  </p>
                  <p className="text-[7px] text-amber-700 font-bold uppercase tracking-wider">
                    {t('idCard.memberCard')}
                  </p>
                </div>
              </div>

              <p className="text-base font-black text-slate-900 leading-tight truncate">
                {member.full_name}
              </p>
              {familyName && (
                <p className="text-[10px] text-slate-500 truncate">{familyName}</p>
              )}

              <div className="flex items-center gap-3 mt-2">
                {member.blood_group && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 border border-rose-200">
                    <Droplets className="w-3 h-3 text-rose-600" />
                    <span className="text-[11px] font-black text-rose-700">{member.blood_group}</span>
                  </span>
                )}
                {member.mobile_number && (
                  <span className="text-[10px] text-slate-600 font-semibold truncate">
                    {member.mobile_number}
                  </span>
                )}
              </div>
            </div>

            <div className="shrink-0 text-center">
              {qr ? (
                <img src={qr} alt={t('idCard.qrAlt')} className="w-[74px] h-[74px]" />
              ) : cardUrl ? (
                <span className="w-[74px] h-[74px] flex items-center justify-center">
                  <Loader2 className="w-5 h-5 text-slate-300 animate-spin" />
                </span>
              ) : (
                // Spinning forever would read as "still loading" and end with a
                // blank square on a printed card. Say what is actually wrong.
                <span className="w-[74px] h-[74px] flex items-center justify-center rounded border border-dashed border-amber-400 bg-amber-50 p-1">
                  <span className="text-[6px] font-bold text-amber-700 leading-tight text-center">
                    {t('idCard.qrUnavailable')}
                  </span>
                </span>
              )}
              <p className="text-[6.5px] text-slate-500 mt-0.5 leading-tight max-w-[74px]">
                {t('idCard.scanHint')}
              </p>
            </div>
          </div>

          <div className="px-4 pb-3 pt-1 border-t border-slate-100">
            <p className="text-[7px] text-slate-400 leading-tight">{COMMUNITY_NAME}</p>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 mt-3 text-center print:hidden">
          {t('idCard.printHint')}
        </p>
      </div>
    </div>
  );
};
