import React from 'react';
import { Megaphone, Trophy, Sparkles, HeartHandshake } from 'lucide-react';
import { variantFor } from '../../lib/broadcastDisplay';

/**
 * The artwork at the head of an announcement that carries no photograph.
 *
 * Most notices are typed on a phone with nothing to attach, and the feed used
 * to give every one of them the same stock image. This draws a banner instead
 * — gradient, motif and icon chosen from the category — so a condolence and a
 * prize-giving are told apart before either is read.
 */

const CATEGORY_ICON = {
  announcement: Megaphone,
  achievement: Trophy,
  good_news: Sparkles,
  condolence: HeartHandshake,
};

/** Decorative only; never carries meaning, so it stays out of the a11y tree. */
const Motif = ({ motif, accent }) => {
  if (motif === 'plain') return null;

  if (motif === 'dots') {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(currentColor 1.5px, transparent 1.5px)',
          backgroundSize: '14px 14px',
        }}
      />
    );
  }

  if (motif === 'waves') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <div className={`absolute -bottom-16 -left-10 w-80 h-40 rounded-[100%] ${accent} blur-xl`} />
        <div className={`absolute -bottom-24 right-0 w-96 h-44 rounded-[100%] ${accent} blur-2xl`} />
      </div>
    );
  }

  if (motif === 'rays') {
    return (
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        {[0, 1, 2, 3, 4].map(i => (
          <div
            key={i}
            className={`absolute top-[-40%] h-[180%] w-10 ${accent} blur-md`}
            style={{ left: `${8 + i * 21}%`, transform: 'rotate(18deg)' }}
          />
        ))}
      </div>
    );
  }

  // rings
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      <div className="absolute -top-16 -right-10 w-56 h-56 rounded-full border-[14px] border-white/10" />
      <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full border-[18px] border-white/[0.07]" />
    </div>
  );
};

export const BroadcastBanner = ({ broadcast, height = 'h-36 sm:h-40', children }) => {
  const variant = variantFor(broadcast);
  const Icon = CATEGORY_ICON[broadcast?.category] || Megaphone;

  return (
    <div className={`relative w-full ${height} overflow-hidden bg-gradient-to-br ${variant.gradient} text-white`}>
      <Motif motif={variant.motif} accent={variant.accent} />

      {/* Sits behind the title and keeps it legible whatever the gradient does. */}
      <Icon
        aria-hidden="true"
        className="absolute right-4 bottom-2 w-24 h-24 opacity-20"
        strokeWidth={1.25}
      />

      <div className="relative h-full flex flex-col justify-end p-4 sm:p-5">{children}</div>
    </div>
  );
};
