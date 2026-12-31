import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, MotionConfig, motion, type Variants } from 'motion/react';
import { ArrowRight, Check, Minus, Plus, X } from 'lucide-react';
import { JalaliDatePicker } from './JalaliDatePicker';
import { JalaliDate } from '../types';
import { en, fa, pad2, toJalali } from '../utils/jalali';

export interface WizardStep {
  icon: string;
  title: string;
  hint?: string;
  /** Short name used in the answers strip and the review screen. */
  label: string;
  /** Current answer as text; empty when unanswered. */
  value?: string;
  check?: () => string;
  body: (next: () => void) => React.ReactNode;
}

interface Props {
  steps: WizardStep[];
  submitLabel: string;
  doneLabel: string;
  /** Extra validation of the whole record, run on the review screen. */
  finalCheck?: () => string;
  onFinish: () => void;
  onClose: () => void;
}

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

export const StepWizard: React.FC<Props> = (props) => {
  const { steps, submitLabel, doneLabel, onClose } = props;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  // Delayed actions must see the latest answers, not the ones from the render that scheduled them.
  const latest = useRef(props);
  latest.current = props;
  const stepRef = useRef(step);
  stepRef.current = step;
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const total = steps.length + 1;
  const isReview = step >= steps.length;
  const current = steps[Math.min(step, steps.length - 1)];
  const icon = isReview ? '✅' : current.icon;
  const title = isReview ? 'همه‌چی درسته؟' : current.title;
  const hint = isReview ? 'برای اصلاح روی هر مورد بزن' : current.hint;

  const go = (to: number) => {
    window.clearTimeout(timer.current);
    setDir(to > stepRef.current ? 1 : -1);
    setError('');
    setStep(to);
  };

  const fail = (problem: string) => {
    setShake((n) => n + 1);
    navigator.vibrate?.(60);
    setError(problem);
  };

  const advance = () => {
    const at = stepRef.current;
    const problem = latest.current.steps[at]?.check?.();
    if (problem) return fail(problem);
    go(at + 1);
  };

  const next = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(advance, 320);
  };

  const save = () => {
    const all = latest.current;
    const problem = all.steps.map((s) => s.check?.()).find(Boolean) || all.finalCheck?.();
    if (problem) return fail(problem);
    setDone(true);
    navigator.vibrate?.([30, 50, 30]);
    timer.current = window.setTimeout(() => {
      latest.current.onFinish();
      latest.current.onClose();
    }, 1500);
  };

  const review = (
    <div className="space-y-2">
      {steps.map((s, i) => (
        <motion.button key={s.label} type="button" variants={rise} whileTap={{ scale: 0.96 }} onClick={() => go(i)}
          className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 bg-[#F3F7F5] dark:bg-white/5 text-sm cursor-pointer">
          <span className="opacity-70 shrink-0">{s.icon} {s.label}</span>
          <span className="font-bold text-left break-words min-w-0">{s.value || '—'}</span>
        </motion.button>
      ))}
    </div>
  );

  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={(e) => e.stopPropagation()}
        className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xl font-vazir dir-rtl" dir="rtl">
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
                {doneLabel}
              </motion.h3>
            </div>
          ) : (
            <>
              <div className="relative flex items-center justify-between">
                <button type="button" aria-label="مرحله قبل" disabled={step === 0} onClick={() => go(step - 1)}
                  className="w-11 h-11 flex items-center justify-center rounded-xl disabled:opacity-20 cursor-pointer">
                  <ArrowRight className="w-5 h-5" />
                </button>
                <span className="text-xs opacity-70">{fa(step + 1)} از {fa(total)}</span>
                <button type="button" aria-label="بستن" onClick={onClose} className="w-11 h-11 flex items-center justify-center rounded-xl cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative h-2 rounded-full bg-black/10 dark:bg-white/10 mt-2">
                <motion.div className="h-full rounded-full bg-gradient-to-l from-amber-400 via-orange-500 to-cyan-400 shadow-[0_0_14px_rgba(245,158,11,0.8)]"
                  animate={{ width: `${((step + 1) / total) * 100}%` }} transition={{ ...spring, stiffness: 160, damping: 16 }} />
              </div>

              {!isReview && (
                <div className="relative flex gap-1.5 overflow-x-auto no-scrollbar mt-3 min-h-[30px] shrink-0">
                  <AnimatePresence>
                    {steps.slice(0, step).map((s, i) => s.value && (
                      <motion.button key={s.label} type="button" onClick={() => go(i)} layout
                        initial={{ scale: 0, y: 24, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={spring}
                        className="shrink-0 max-w-[150px] truncate rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold cursor-pointer">
                        {s.icon} {s.value}
                      </motion.button>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              <div className="relative flex-1 overflow-y-auto overflow-x-hidden py-6 [perspective:1000px]">
                <AnimatePresence mode="wait" custom={dir}>
                  <motion.div key={step} custom={dir} variants={page} initial="enter" animate="show" exit="leave" className="space-y-5 px-1 touch-pan-y"
                    onPanEnd={(_, info) => {
                      // Swiping towards the reading direction (right) returns to the previous question.
                      if (info.offset.x > 90 && Math.abs(info.offset.y) < 60 && step > 0) go(step - 1);
                    }}>
                    <motion.div variants={rise} className="text-center space-y-2">
                      <motion.div aria-hidden className="text-6xl inline-block"
                        animate={{ y: [0, -10, 0], rotate: [0, -8, 8, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}>
                        {icon}
                      </motion.div>
                      <h3 className="font-lalezar text-3xl font-normal">{title}</h3>
                      <p className="text-xs opacity-60">{hint}</p>
                    </motion.div>
                    <motion.div animate={{ x: shake ? [0, shake % 2 ? -14 : 14, shake % 2 ? 14 : -14, -8, 8, 0] : 0 }}>
                      {isReview ? review : current.body(next)}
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

              <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={isReview ? save : advance}
                className="relative overflow-hidden ios-glass-btn-primary w-full min-h-[52px] shrink-0 rounded-2xl font-black flex items-center justify-center gap-2 cursor-pointer">
                <motion.span aria-hidden className="pointer-events-none absolute inset-y-0 w-16 -skew-x-12 bg-white/30 blur-md"
                  animate={{ left: ['-30%', '130%'] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.6 }} />
                {isReview && <Check className="w-5 h-5" />}
                <span>{isReview ? submitLabel : 'ادامه'}</span>
              </motion.button>
            </>
          )}
        </motion.div>
      </motion.div>
    </MotionConfig>,
    document.body
  );
};

/* ---------------------------------- inputs ---------------------------------- */

const inputClass = 'glass-input w-full rounded-2xl px-4 py-4 text-lg text-center outline-none';
const chipClass = (on: boolean) =>
  `min-h-[48px] px-4 rounded-2xl border text-sm font-bold cursor-pointer flex items-center justify-center gap-2 transition-colors ${
    on ? 'bg-amber-500/25 border-amber-500' : 'border-[#CFDCD5] dark:border-white/15 bg-[#F3F7F5] dark:bg-white/5'
  }`;

export const toDigits = (s: string, max: number) => en(s).replace(/\D/g, '').slice(0, max);
export const dateText = (d: JalaliDate) => fa(`${d.jy}/${pad2(d.jm)}/${pad2(d.jd)}`);

export const DigitBoxes: React.FC<{
  value: string; length: number; label: string; prefix?: string;
  onChange: (v: string) => void; onComplete: () => void;
}> = ({ value, length, label, prefix, onChange, onComplete }) => (
  <div className="space-y-3" dir="ltr">
    {prefix && <p className="text-center font-mono text-lg tracking-[0.3em] opacity-60">{prefix}</p>}
    <div className="relative">
      <div className="flex justify-center gap-1.5">
        {Array.from({ length }, (_, i) => {
          const char = value[i];
          return (
            <motion.div key={i} variants={rise}
              className={`flex-1 max-w-[48px] h-14 rounded-2xl border-2 flex items-center justify-center text-2xl font-mono font-bold overflow-hidden transition-colors ${
                char ? 'border-amber-500 bg-amber-500/15 shadow-lg shadow-amber-500/30'
                  : i === value.length ? 'border-cyan-400 animate-pulse' : 'border-[#CFDCD5] dark:border-white/15'
              }`}>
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
      <input autoFocus aria-label={label} inputMode="numeric" value={value}
        onChange={(e) => {
          const clean = toDigits(e.target.value, length);
          onChange(clean);
          if (clean.length === length && value.length < length) onComplete();
        }}
        onKeyDown={(e) => e.key === 'Enter' && onComplete()}
        className="absolute inset-0 w-full h-full opacity-0 text-base cursor-text" />
    </div>
  </div>
);

export const Chips: React.FC<{
  options: { value: string; label: React.ReactNode }[];
  value: string;
  onPick: (v: string) => void;
  onAdd?: (name: string) => void;
  column?: boolean;
}> = ({ options, value, onPick, onAdd, column }) => {
  const [name, setName] = useState('');
  const add = () => {
    const clean = name.trim();
    if (!clean) return;
    onAdd?.(clean);
    setName('');
    onPick(clean);
  };
  return (
    <div className="space-y-4">
      <div className={column ? 'flex flex-col gap-2' : 'flex flex-wrap justify-center gap-2'}>
        {options.map((o) => (
          <motion.button key={o.value} type="button" variants={rise} whileHover={{ y: -3 }} whileTap={{ scale: 0.88 }}
            onClick={() => { navigator.vibrate?.(20); onPick(o.value); }} className={chipClass(value === o.value)}>
            {value === o.value && (
              <motion.span initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={spring}>
                <Check className="w-4 h-4" />
              </motion.span>
            )}
            {o.label}
          </motion.button>
        ))}
      </div>
      {onAdd && (
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="مورد جدید…" className="glass-input flex-1 min-w-0 rounded-2xl px-4 py-3 text-sm outline-none" />
          <button type="button" onClick={add} className="ios-glass-btn rounded-2xl px-4 text-sm font-bold cursor-pointer">افزودن</button>
        </div>
      )}
    </div>
  );
};

export const Counter: React.FC<{ label: string; value: string; onChange: (v: string) => void }> = ({ label, value, onChange }) => {
  const current = Number(en(value)) || 0;
  const button = 'ios-glass-btn w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center cursor-pointer';
  return (
    <div className="space-y-2 text-center">
      <span className="text-sm font-bold">{label}</span>
      <div className="flex items-center gap-3" dir="ltr">
        <motion.button type="button" whileTap={{ scale: 0.8 }} aria-label={`کم کردن ${label}`} className={button}
          onClick={() => onChange(String(Math.max(0, current - 1)))}>
          <Minus className="w-5 h-5" />
        </motion.button>
        <input inputMode="numeric" value={value} onChange={(e) => onChange(toDigits(e.target.value, 5))}
          className={`${inputClass} font-mono !text-2xl`} />
        <motion.button type="button" whileTap={{ scale: 0.8 }} aria-label={`اضافه کردن ${label}`} className={button}
          onClick={() => onChange(String(current + 1))}>
          <Plus className="w-5 h-5" />
        </motion.button>
      </div>
    </div>
  );
};

export const BigText: React.FC<{
  value: string; onChange: (v: string) => void; placeholder?: string; label: string; multiline?: boolean;
}> = ({ value, onChange, placeholder, label, multiline }) =>
  multiline ? (
    <textarea rows={4} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      className={`${inputClass} resize-none`} />
  ) : (
    <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputClass} />
  );

const shiftDays = (days: number): JalaliDate => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
};

export const DateStep: React.FC<{ value: JalaliDate; onChange: (d: JalaliDate) => void; days: [string, number][] }> = ({
  value, onChange, days,
}) => (
  <div className="space-y-4">
    <div className="flex justify-center gap-2">
      {days.map(([label, offset]) => {
        const d = shiftDays(offset);
        return (
          <motion.button key={label} type="button" variants={rise} whileTap={{ scale: 0.88 }} onClick={() => onChange(d)}
            className={chipClass(dateText(d) === dateText(value))}>
            {label}
          </motion.button>
        );
      })}
    </div>
    <JalaliDatePicker value={value} onChange={(d) => d && onChange(d)} />
  </div>
);
