import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion, type Variants } from 'motion/react';
import { ArrowRight, Check, Minus, Plus, X } from 'lucide-react';
import { EntryDoc, JalaliDate } from '../types';
import { JalaliDatePicker } from './JalaliDatePicker';
import { en, fa, pad2, todayJ } from '../utils/jalali';

type Data = Omit<EntryDoc, 'id' | 'createdAt' | 'unloaded' | 'invoicePaid' | 'receipt' | 'tasks'>;
type ListKey = 'importer' | 'carrier' | 'goods' | 'brand';

interface Props {
  onClose: () => void;
  onSubmit: (data: Data) => void;
  existingDocs: EntryDoc[];
  lists: Record<ListKey, { options: string[]; add: (name: string) => void }>;
}

const STEPS = [
  { key: 'cottage', title: 'شماره کوتاژ چنده؟', hint: '۷ رقم' },
  { key: 'bl', title: 'شماره بارنامه؟', hint: 'فقط ۵ رقم بعد از SEETEC' },
  { key: 'file', title: 'شماره پرونده؟', hint: '۶ رقم' },
  { key: 'importer', title: 'واردکننده کیه؟', hint: 'یکی رو انتخاب کن' },
  { key: 'carrier', title: 'با کدوم شرکت حمل اومده؟', hint: 'یکی رو انتخاب کن' },
  { key: 'goods', title: 'چه کالایی؟', hint: 'یکی رو انتخاب کن' },
  { key: 'brand', title: 'برندش چیه؟', hint: 'اختیاری' },
  { key: 'date', title: 'کی تخلیه شد؟', hint: 'تاریخ تخلیه' },
  { key: 'count', title: 'چند تریلی و چند پالت؟', hint: 'با + و − یا تایپ عدد' },
  { key: 'review', title: 'همه‌چی درسته؟', hint: 'برای اصلاح روی هر مورد بزن' },
] as const;

const ICONS = ['🧾', '🚢', '🗂️', '🏢', '🚛', '📦', '🏷️', '📅', '🔢', '✅'];

const spring = { type: 'spring', stiffness: 420, damping: 28 } as const;

// The page flips in 3D following the direction of travel; its rows then pop in one by one.
const page: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: -140 * dir, rotateY: 45 * dir, scale: 0.85, filter: 'blur(10px)' }),
  show: {
    opacity: 1, x: 0, rotateY: 0, scale: 1, filter: 'blur(0px)',
    transition: { ...spring, stiffness: 260, staggerChildren: 0.07, delayChildren: 0.08 },
  },
  leave: (dir: number) => ({ opacity: 0, x: 140 * dir, rotateY: -45 * dir, scale: 0.85, filter: 'blur(10px)', transition: { duration: 0.2 } }),
};
const rise: Variants = {
  enter: { opacity: 0, y: 28, scale: 0.9 },
  show: { opacity: 1, y: 0, scale: 1, transition: spring },
};

const LABELS = ['کوتاژ', 'بارنامه', 'پرونده', 'واردکننده', 'حمل‌ونقل', 'کالا', 'برند', 'تاریخ تخلیه', 'تریلی / پالت'];

export const EntryWizard: React.FC<Props> = ({ onClose, onSubmit, existingDocs, lists }) => {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState(0);
  const picking = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(picking.current), []);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [date, setDate] = useState<JalaliDate>(todayJ());
  const [v, setV] = useState({
    cottage: '', bl: '', file: '', importer: '', carrier: '', goods: '', brand: '', trailers: '5', pallets: '40',
  });

  const current = STEPS[step];
  const set = (key: keyof typeof v, value: string) => {
    setV((prev) => ({ ...prev, [key]: value }));
    setError('');
  };
  const digits = (s: string, max: number) => en(s).replace(/\D/g, '').slice(0, max);
  const go = (next: number) => {
    window.clearTimeout(picking.current);
    setDir(next > step ? 1 : -1);
    setError('');
    setNewName('');
    setStep(next);
  };

  const check = (): string => {
    switch (current.key) {
      case 'cottage':
        if (v.cottage.length !== 7) return 'کوتاژ باید دقیقاً ۷ رقم باشد';
        return existingDocs.some((d) => d.cottage === v.cottage) ? 'این کوتاژ قبلاً ثبت شده است' : '';
      case 'bl':
        if (v.bl.length !== 5) return '۵ رقم وارد کنید';
        return existingDocs.some((d) => d.bl === `SEETEC${v.bl}`) ? 'این بارنامه قبلاً ثبت شده است' : '';
      case 'file':
        return v.file.length === 6 ? '' : 'شماره پرونده باید ۶ رقم باشد';
      case 'importer':
      case 'carrier':
      case 'goods':
        return v[current.key] ? '' : 'یک گزینه را انتخاب کنید';
      case 'count':
        return Number(v.trailers) >= 1 ? '' : 'تعداد تریلی حداقل ۱ باشد';
      default:
        return '';
    }
  };

  const next = () => {
    const problem = check();
    if (problem) {
      setShake((n) => n + 1);
      navigator.vibrate?.(60);
      return setError(problem);
    }
    go(step + 1);
  };

  const save = () => {
    setDone(true);
    navigator.vibrate?.([30, 50, 30]);
    picking.current = window.setTimeout(() => {
    onSubmit({
      cottage: v.cottage,
      bl: `SEETEC${v.bl}`,
      file: v.file,
      importer: v.importer,
      carrier: v.carrier,
      goods: v.goods,
      brand: v.brand,
      unloadDate: date,
      trailers: Number(v.trailers) || 1,
      pallets: Number(v.pallets) || 0,
    });
    onClose();
    }, 1500);
  };

  const dateText = fa(`${date.jy}/${pad2(date.jm)}/${pad2(date.jd)}`);
  const summary = [v.cottage, `SEETEC${v.bl}`, v.file, v.importer, v.carrier, v.goods, v.brand || '—', dateText,
    `${fa(v.trailers)} / ${fa(v.pallets || '0')}`];

  const inputClass = 'glass-input w-full rounded-2xl px-4 py-4 text-2xl text-center font-mono outline-none';

  const numberInput = (key: 'cottage' | 'bl' | 'file', max: number) => (
    <div className="space-y-3" dir="ltr">
      {key === 'bl' && <p className="text-center font-mono text-lg tracking-[0.3em] opacity-60">SEETEC</p>}
      <div className="relative">
        <div className="flex justify-center gap-1.5">
          {Array.from({ length: max }, (_, i) => {
            const char = v[key][i];
            const active = i === v[key].length;
            return (
              <motion.div
                key={i}
                variants={rise}
                className={`flex-1 max-w-[48px] h-14 rounded-2xl border-2 flex items-center justify-center text-2xl font-mono font-bold overflow-hidden transition-colors ${
                  char
                    ? 'border-amber-500 bg-amber-500/15 shadow-lg shadow-amber-500/30'
                    : active
                      ? 'border-cyan-400 animate-pulse'
                      : 'border-[#CFDCD5] dark:border-white/15'
                }`}
              >
                <AnimatePresence mode="popLayout">
                  {char && (
                    <motion.span key={char} initial={{ y: 30, scale: 2, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }}
                      exit={{ y: -30, opacity: 0 }} transition={spring}>
                      {char}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
        <input
          autoFocus
          aria-label={current.title}
          inputMode="numeric"
          value={v[key]}
          onChange={(e) => set(key, digits(e.target.value, max))}
          onKeyDown={(e) => e.key === 'Enter' && next()}
          className="absolute inset-0 w-full h-full opacity-0 text-base cursor-text"
        />
      </div>
    </div>
  );

  const choices = (key: ListKey) => {
    const pick = (name: string) => {
      set(key, name);
      navigator.vibrate?.(20);
      window.clearTimeout(picking.current);
      picking.current = window.setTimeout(() => go(step + 1), 320);
    };
    const addNew = () => {
      const name = newName.trim();
      if (!name) return;
      lists[key].add(name);
      pick(name);
    };
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {lists[key].options.map((name) => (
            <motion.button
              key={name}
              type="button"
              variants={rise}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.88 }}
              onClick={() => pick(name)}
              className={`min-h-[48px] px-4 rounded-2xl border text-sm font-bold cursor-pointer flex items-center gap-2 transition-colors ${
                v[key] === name
                  ? 'bg-amber-500/25 border-amber-500'
                  : 'border-[#CFDCD5] dark:border-white/15 bg-[#F3F7F5] dark:bg-white/5'
              }`}
            >
              {v[key] === name && (
                <motion.span initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={spring}>
                  <Check className="w-4 h-4" />
                </motion.span>
              )}
              {name}
            </motion.button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addNew()}
            placeholder="مورد جدید…"
            className="glass-input flex-1 min-w-0 rounded-2xl px-4 py-3 text-sm outline-none"
          />
          <button type="button" onClick={addNew} className="ios-glass-btn rounded-2xl px-4 text-sm font-bold cursor-pointer">
            افزودن
          </button>
        </div>
      </div>
    );
  };

  const counter = (key: 'trailers' | 'pallets', label: string) => (
    <div className="space-y-2 text-center">
      <span className="text-sm font-bold">{label}</span>
      <div className="flex items-center gap-3" dir="ltr">
        <button type="button" aria-label={`کم کردن ${label}`} onClick={() => set(key, String(Math.max(0, Number(v[key]) - 1)))}
          className="ios-glass-btn w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center cursor-pointer">
          <Minus className="w-5 h-5" />
        </button>
        <input inputMode="numeric" value={v[key]}
          onChange={(e) => set(key, digits(e.target.value, 5))} className={inputClass} />
        <button type="button" aria-label={`اضافه کردن ${label}`} onClick={() => set(key, String(Number(v[key]) + 1))}
          className="ios-glass-btn w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center cursor-pointer">
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  const body = () => {
    switch (current.key) {
      case 'cottage': return numberInput('cottage', 7);
      case 'bl': return numberInput('bl', 5);
      case 'file': return numberInput('file', 6);
      case 'importer':
      case 'carrier':
      case 'goods':
      case 'brand': return choices(current.key);
      case 'date': return <JalaliDatePicker value={date} onChange={setDate} />;
      case 'count': return <div className="space-y-5">{counter('trailers', 'تریلی')}{counter('pallets', 'پالت')}</div>;
      default:
        return (
          <div className="space-y-2">
            {LABELS.map((label, i) => (
              <motion.button key={label} type="button" variants={rise} whileTap={{ scale: 0.96 }} onClick={() => go(i)}
                className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 bg-[#F3F7F5] dark:bg-white/5 text-sm cursor-pointer">
                <span className="opacity-70">{ICONS[i]} {label}</span>
                <span className="font-bold text-left">{summary[i]}</span>
              </motion.button>
            ))}
          </div>
        );
    }
  };

  const isReview = current.key === 'review';

  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xl font-vazir dir-rtl" dir="rtl">
        <motion.div initial={{ y: '100%', scale: 0.9 }} animate={{ y: 0, scale: 1 }} transition={{ ...spring, stiffness: 240 }}
          className="ios-glass-modal relative overflow-hidden w-full sm:max-w-md h-[92dvh] sm:h-[640px] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl p-5 text-[#17201B] dark:text-slate-100">
          {/* drifting background glow */}
          <motion.div aria-hidden className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full bg-amber-500/25 blur-3xl"
            animate={{ x: [0, -90, 0], y: [0, 60, 0], scale: [1, 1.3, 1] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-cyan-500/20 blur-3xl"
            animate={{ x: [0, 90, 0], y: [0, -60, 0], scale: [1.2, 1, 1.2] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }} />

          {done ? (
            <div role="status" className="relative flex-1 flex flex-col items-center justify-center gap-6">
              <div className="relative w-32 h-32 flex items-center justify-center">
                {Array.from({ length: 18 }, (_, i) => {
                  const angle = (i / 18) * Math.PI * 2;
                  const far = i % 2 ? 150 : 105;
                  return (
                    <motion.span key={i} aria-hidden
                      className={`absolute w-2.5 h-2.5 rounded-full ${['bg-amber-400', 'bg-cyan-400', 'bg-emerald-400'][i % 3]}`}
                      initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
                      animate={{ x: Math.cos(angle) * far, y: Math.sin(angle) * far, opacity: 0, scale: 1.6 }}
                      transition={{ duration: 1, delay: 0.2, ease: 'easeOut' }} />
                  );
                })}
                <motion.div initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={spring}
                  className="w-28 h-28 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-2xl shadow-emerald-500/50">
                  <svg viewBox="0 0 24 24" className="w-16 h-16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <motion.path d="M4 12.5l5 5L20 6.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.45 }} />
                  </svg>
                </motion.div>
              </div>
              <motion.h3 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
                className="font-lalezar text-3xl font-normal">
                در حال ثبت سند…
              </motion.h3>
            </div>
          ) : (
            <>
              <div className="relative flex items-center justify-between">
                <button type="button" aria-label="مرحله قبل" disabled={step === 0} onClick={() => go(step - 1)}
                  className="w-11 h-11 flex items-center justify-center rounded-xl disabled:opacity-20 cursor-pointer">
                  <ArrowRight className="w-5 h-5" />
                </button>
                <span className="text-xs opacity-70">{fa(step + 1)} از {fa(STEPS.length)}</span>
                <button type="button" aria-label="بستن" onClick={onClose} className="w-11 h-11 flex items-center justify-center rounded-xl cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative h-2 rounded-full bg-black/10 dark:bg-white/10 mt-2">
                <motion.div className="h-full rounded-full bg-gradient-to-l from-amber-400 via-orange-500 to-cyan-400 shadow-[0_0_14px_rgba(245,158,11,0.8)]"
                  animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} transition={{ ...spring, stiffness: 160, damping: 16 }} />
              </div>

              <div className="relative flex-1 overflow-y-auto overflow-x-hidden py-6 [perspective:1000px]">
                <AnimatePresence mode="wait" custom={dir}>
                  <motion.div key={step} custom={dir} variants={page} initial="enter" animate="show" exit="leave" className="space-y-5 px-1">
                    <motion.div variants={rise} className="text-center space-y-2">
                      <motion.div aria-hidden className="text-6xl inline-block"
                        animate={{ y: [0, -10, 0], rotate: [0, -8, 8, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
                        {ICONS[step]}
                      </motion.div>
                      <h3 className="font-lalezar text-3xl font-normal">{current.title}</h3>
                      <p className="text-xs opacity-60">{current.hint}</p>
                    </motion.div>
                    <motion.div animate={{ x: shake ? [0, shake % 2 ? -14 : 14, shake % 2 ? 14 : -14, -8, 8, 0] : 0 }}>
                      {body()}
                    </motion.div>
                    {error && (
                      <motion.p role="alert" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}
                        className="text-xs text-center text-rose-600 dark:text-rose-400 font-bold">
                        {error}
                      </motion.p>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={isReview ? save : next}
                className="relative overflow-hidden ios-glass-btn-primary w-full min-h-[52px] shrink-0 rounded-2xl font-black flex items-center justify-center gap-2 cursor-pointer">
                <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 w-16 -skew-x-12 bg-white/30 blur-md"
                  animate={{ left: ['-30%', '130%'] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.6 }} />
                {isReview && <Check className="w-5 h-5" />}
                <span>{isReview ? 'ثبت سند' : 'ادامه'}</span>
              </motion.button>
            </>
          )}
        </motion.div>
      </motion.div>
    </MotionConfig>,
    document.body
  );
};
