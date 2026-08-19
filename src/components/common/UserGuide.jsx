import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  X, ChevronLeft, ChevronRight, Play, Pause, UserPlus, Home,
  Users, CalendarCheck, CheckCircle2, ShieldCheck,
} from 'lucide-react';

/**
 * Animated walkthrough, opened from the login screen.
 *
 * It has to work before anyone has an account, because the first thing a new
 * member needs explained is how to get one. So it sits outside the sign-in,
 * reads no data and makes no network calls.
 *
 * The illustrations are drawn mock-ups rather than screenshots: a screenshot
 * goes stale the moment a label changes, cannot show a finger tapping, and
 * would have to be recaptured in three languages.
 *
 * Every string lives under `guide.*` so the whole manual translates as one
 * block, and so a rename elsewhere in the app can never leave a raw key
 * showing on the screen a new member sees first.
 */

// ---------- drawing primitives for the mock screens ----------

const Screen = ({ title, children }) => (
  <div className="w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
    <div className="px-3 py-2 bg-indigo-600 text-white text-[10px] font-extrabold tracking-wide truncate">
      {title}
    </div>
    <div className="p-3 space-y-2">{children}</div>
  </div>
);

const Field = ({ label, value, highlight }) => (
  <div className="relative">
    <div
      className={`rounded-lg border px-2 py-1.5 transition ${
        highlight
          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 ring-2 ring-indigo-500/40'
          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
      }`}
    >
      <p className="text-[7px] uppercase tracking-wide text-slate-400 font-bold truncate">{label}</p>
      <p className="text-[9px] font-semibold text-slate-700 dark:text-slate-200 truncate">
        {value || ' '}
      </p>
    </div>
    {highlight && <Tap />}
  </div>
);

const Btn = ({ children, highlight, tone = 'indigo' }) => {
  const tones = {
    indigo: 'bg-indigo-600 text-white',
    emerald: 'bg-emerald-600 text-white',
    ghost: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
  };
  return (
    <span className="relative inline-flex">
      <span
        className={`rounded-lg px-2.5 py-1.5 text-[9px] font-extrabold ${tones[tone]} ${
          highlight ? 'ring-2 ring-offset-1 ring-indigo-500 dark:ring-offset-slate-900' : ''
        }`}
      >
        {children}
      </span>
      {highlight && <Tap />}
    </span>
  );
};

const Row = ({ name, meta, highlight, icon: Icon = Users }) => (
  <div className="relative">
    <div
      className={`flex items-center gap-2 rounded-lg px-2 py-1.5 border transition ${
        highlight
          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10'
          : 'border-slate-200 dark:border-slate-700'
      }`}
    >
      <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0">
        <Icon className="w-3 h-3 text-slate-500 dark:text-slate-300" />
      </span>
      <span className="min-w-0">
        <span className="block text-[9px] font-bold text-slate-800 dark:text-slate-100 truncate">{name}</span>
        {meta && <span className="block text-[7px] text-slate-400 truncate">{meta}</span>}
      </span>
    </div>
    {highlight && <Tap />}
  </div>
);

const Notice = ({ icon: Icon, tone, title, body }) => (
  <div className="py-3 text-center space-y-1.5">
    <span className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center ${tone}`}>
      <Icon className="w-4 h-4" />
    </span>
    <p className="text-[9px] font-extrabold text-slate-800 dark:text-slate-100">{title}</p>
    <p className="text-[7px] text-slate-500 dark:text-slate-400 leading-relaxed px-2">{body}</p>
  </div>
);

/** Where the member should press: a ring that pulses on the target. */
const Tap = () => (
  <span className="pointer-events-none absolute -right-1 -bottom-1 flex h-4 w-4" aria-hidden="true">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-500 opacity-60" />
    <span className="relative inline-flex rounded-full h-4 w-4 bg-indigo-600 border-2 border-white dark:border-slate-900" />
  </span>
);

// ---------- the walkthrough ----------

/** Chapters mirror what a new member actually does, in the order they do it. */
const CHAPTERS = [
  { key: 'account', icon: UserPlus, steps: ['open', 'fill', 'declare', 'wait'] },
  { key: 'head', icon: Home, steps: ['household', 'addHead', 'address'] },
  { key: 'members', icon: Users, steps: ['addMember', 'relation', 'emergency'] },
  { key: 'event', icon: CalendarCheck, steps: ['openEvents', 'respond', 'done'] },
];

const FLAT = CHAPTERS.flatMap((c) => c.steps.map((s) => ({ chapter: c.key, step: s })));

const ART = {
  'account.open': (t) => (
    <Screen title={t('guide.art.signIn')}>
      <Field label={t('guide.art.email')} value="ramesh@example.com" />
      <Field label={t('guide.art.password')} value="••••••••" />
      <div className="flex justify-between items-center gap-2 pt-1">
        <Btn tone="ghost">{t('guide.art.signInBtn')}</Btn>
        <Btn highlight>{t('guide.art.registerBtn')}</Btn>
      </div>
    </Screen>
  ),
  'account.fill': (t) => (
    <Screen title={t('guide.art.newAccount')}>
      <Field label={t('guide.art.fullName')} value="Ramesh Thakkar" highlight />
      <Field label={t('guide.art.surname')} value="Thakkar" />
      <Field label={t('guide.art.mobile')} value="98250 12345" />
      <Field label={t('guide.art.email')} value="ramesh@example.com" />
    </Screen>
  ),
  'account.declare': (t) => (
    <Screen title={t('guide.art.newAccount')}>
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2">
        <p className="text-[7px] leading-relaxed text-slate-500 dark:text-slate-400">
          {t('guide.art.declarationBlurb')}
        </p>
      </div>
      <Row name={t('guide.art.iAgree')} icon={CheckCircle2} highlight />
      <div className="pt-1"><Btn tone="emerald">{t('guide.art.submit')}</Btn></div>
    </Screen>
  ),
  'account.wait': (t) => (
    <Screen title={t('guide.art.status')}>
      <Notice
        icon={ShieldCheck}
        tone="bg-amber-100 dark:bg-amber-500/15 text-amber-600"
        title={t('guide.art.pendingTitle')}
        body={t('guide.art.pendingBody')}
      />
    </Screen>
  ),
  'head.household': (t) => (
    <Screen title={t('guide.art.menu')}>
      <Row name={t('tabs.home')} icon={Home} />
      <Row name={t('tabs.directory')} icon={Users} />
      <Row name={t('tabs.household')} icon={Home} highlight />
      <Row name={t('tabs.events')} icon={CalendarCheck} />
    </Screen>
  ),
  'head.addHead': (t) => (
    <Screen title={t('tabs.household')}>
      <p className="text-[7px] text-slate-400 font-bold uppercase tracking-wide">
        {t('guide.art.noMembers')}
      </p>
      <Field label={t('guide.art.relation')} value={t('guide.art.relationSelf')} />
      <div className="pt-1"><Btn highlight>{t('guide.art.addMember')}</Btn></div>
    </Screen>
  ),
  'head.address': (t) => (
    <Screen title={t('guide.art.householdAddress')}>
      <Field label={t('guide.art.society')} value="Shreeji Society" />
      <Field label={t('guide.art.village')} value="Anklesvar" highlight />
      <Field label={t('guide.art.taluka')} value="Ankleshwar" />
      <Field label={t('guide.art.pin')} value="393001" />
    </Screen>
  ),
  'members.addMember': (t) => (
    <Screen title={t('tabs.household')}>
      <Row name="Ramesh Thakkar" meta={t('guide.art.relationSelf')} />
      <div className="pt-1"><Btn highlight>{t('guide.art.addMember')}</Btn></div>
    </Screen>
  ),
  'members.relation': (t) => (
    <Screen title={t('guide.art.newMember')}>
      <Field label={t('guide.art.fullName')} value="Sunita Thakkar" />
      <Field label={t('guide.art.relation')} value={t('guide.art.relationSpouse')} highlight />
      <Field label={t('guide.art.dob')} value="14 / 03 / 1982" />
      <Field label={t('guide.art.blood')} value="B+" />
    </Screen>
  ),
  'members.emergency': (t) => (
    <Screen title={t('guide.art.emergencyContacts')}>
      <Row name="Mehul Anadkat" meta="+91 98250 44556" />
      <Row name="Kirit Khandhedia" meta="+91 99045 22110" />
      <div className="pt-1"><Btn highlight>{t('guide.art.addContact')}</Btn></div>
    </Screen>
  ),
  'event.openEvents': (t) => (
    <Screen title={t('guide.art.menu')}>
      <Row name={t('tabs.home')} icon={Home} />
      <Row name={t('tabs.events')} icon={CalendarCheck} highlight />
      <Row name={t('tabs.directory')} icon={Users} />
    </Screen>
  ),
  'event.respond': (t) => (
    <Screen title={t('tabs.events')}>
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-2">
        <p className="text-[9px] font-extrabold text-slate-800 dark:text-slate-100 truncate">
          {t('guide.art.eventName')}
        </p>
        <p className="text-[7px] text-slate-400 truncate">{t('guide.art.eventWhen')}</p>
      </div>
      <div className="flex gap-2 pt-1">
        <Btn tone="emerald" highlight>{t('guide.art.attending')}</Btn>
        <Btn tone="ghost">{t('guide.art.notAttending')}</Btn>
      </div>
      <Field label={t('guide.art.guests')} value="4" />
    </Screen>
  ),
  'event.done': (t) => (
    <Screen title={t('tabs.events')}>
      <Notice
        icon={CheckCircle2}
        tone="bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600"
        title={t('guide.art.rsvpSaved')}
        body={t('guide.art.rsvpBody')}
      />
    </Screen>
  ),
};

const STEP_MS = 7000;

export const UserGuide = ({ onClose }) => {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const dialogRef = useRef(null);

  const total = FLAT.length;
  const current = FLAT[index];
  const artKey = `${current.chapter}.${current.step}`;

  const go = useCallback((next) => {
    // Manual navigation means the member is reading at their own pace. Racing
    // them to the next slide is worse than not animating at all.
    setPlaying(false);
    setIndex((i) => {
      const target = typeof next === 'function' ? next(i) : next;
      return Math.min(total - 1, Math.max(0, target));
    });
  }, [total]);

  useEffect(() => {
    if (!playing) return undefined;
    if (index >= total - 1) {
      setPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => setIndex((i) => i + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [index, playing, total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go((i) => i + 1);
      if (e.key === 'ArrowLeft') go((i) => i - 1);
    };
    window.addEventListener('keydown', onKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  const chapterIndex = useMemo(
    () => CHAPTERS.findIndex((c) => c.key === current.chapter),
    [current.chapter]
  );

  const jumpToChapter = (key) => {
    const at = FLAT.findIndex((s) => s.chapter === key);
    if (at >= 0) go(at);
  };

  const art = ART[artKey];

  return (
    <div className="fixed inset-0 z-[90] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('guide.title')}
        tabIndex={-1}
        className="w-full max-w-lg my-auto rounded-3xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden outline-none"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {t('guide.title')}
            </h2>
            <p className="text-[10px] text-slate-500">
              {t('guide.progress', { current: index + 1, total })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Chapter rail, so someone who only wants the events part can skip to it. */}
        <div className="flex gap-1 px-3 pt-3 overflow-x-auto">
          {CHAPTERS.map((c, i) => {
            const Icon = c.icon;
            const active = i === chapterIndex;
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => jumpToChapter(c.key)}
                aria-current={active ? 'step' : undefined}
                className={`flex-1 min-w-[86px] flex items-center gap-1.5 px-2 py-1.5 rounded-xl text-[10px] font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t(`guide.chapters.${c.key}`)}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4 grid sm:grid-cols-[1fr_1.15fr] gap-4 items-start">
          <div className="space-y-2">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {t(`guide.chapters.${current.chapter}`)}
            </p>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug">
              {t(`guide.steps.${artKey}.title`)}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {t(`guide.steps.${artKey}.body`)}
            </p>
          </div>

          <div key={artKey} className="animate-[guideIn_260ms_ease-out]">
            {art ? art(t) : null}
          </div>
        </div>

        <div className="h-1 bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? t('guide.pause') : t('guide.play')}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go((i) => i - 1)}
              disabled={index === 0}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1 disabled:opacity-40 transition"
            >
              <ChevronLeft className="w-4 h-4" /> {t('guide.back')}
            </button>

            {index === total - 1 ? (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
              >
                {t('guide.finish')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => go((i) => i + 1)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1 transition"
              >
                {t('guide.next')} <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
