import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Sparkles, ChevronDown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * "23 members wished you" on a member's card, expanding to the names.
 *
 * Renders nothing when nobody has wished — an empty line on every card would
 * be noise on a roster where most members have no celebration this year.
 */
export const MemberWishes = ({ memberId }) => {
  const { t } = useTranslation();
  const { wishes, registeredUsers } = useAuth();
  const [open, setOpen] = useState(false);

  const received = useMemo(
    () => (wishes || []).filter(w => w.member_id === memberId),
    [wishes, memberId]
  );

  const names = useMemo(() => {
    const byId = new Map((registeredUsers || []).map(u => [u.id, u.full_name]));
    // One person wishing both a birthday and an anniversary is still one
    // well-wisher as far as the name list is concerned.
    return [...new Set(received.map(w => byId.get(w.from_user_id)).filter(Boolean))];
  }, [received, registeredUsers]);

  if (received.length === 0) return null;

  return (
    <div className="flex items-start gap-2">
      <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
      <div className="min-w-0">
        <button
          type="button"
          onClick={() => setOpen(v => !v)}
          aria-expanded={open}
          className="text-left font-semibold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1"
        >
          {t('wishes.received', { count: received.length })}
          {names.length > 0 && (
            <ChevronDown className={`w-3 h-3 transition ${open ? 'rotate-180' : ''}`} />
          )}
        </button>

        {open && names.length > 0 && (
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            {names.join(', ')}
          </p>
        )}
      </div>
    </div>
  );
};
