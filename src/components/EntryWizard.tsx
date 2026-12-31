import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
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

const LABELS = ['کوتاژ', 'بارنامه', 'پرونده', 'واردکننده', 'حمل‌ونقل', 'کالا', 'برند', 'تاریخ تخلیه', 'تریلی / پالت'];

export const EntryWizard: React.FC<Props> = ({ onClose, onSubmit, existingDocs, lists }) => {
  const [step, setStep] = useState(0);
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
    if (problem) return setError(problem);
    go(step + 1);
  };

  const save = () => {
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
  };

  const dateText = fa(`${date.jy}/${pad2(date.jm)}/${pad2(date.jd)}`);
  const summary = [v.cottage, `SEETEC${v.bl}`, v.file, v.importer, v.carrier, v.goods, v.brand || '—', dateText,
    `${fa(v.trailers)} / ${fa(v.pallets || '0')}`];

  const inputClass = 'glass-input w-full rounded-2xl px-4 py-4 text-2xl text-center font-mono outline-none';

  const numberInput = (key: 'cottage' | 'bl' | 'file', max: number) => (
    <div className="flex items-center gap-2" dir="ltr">
      {key === 'bl' && <span className="font-mono text-lg opacity-60">SEETEC</span>}
      <input
        autoFocus
        inputMode="numeric"
        value={v[key]}
        onChange={(e) => set(key, digits(e.target.value, max))}
        onKeyDown={(e) => e.key === 'Enter' && next()}
        placeholder={'•'.repeat(max)}
        className={`${inputClass} tracking-[0.3em]`}
      />
    </div>
  );

  const choices = (key: ListKey) => {
    const pick = (name: string) => {
      set(key, name);
      go(step + 1);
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
            <button
              key={name}
              type="button"
              onClick={() => pick(name)}
              className={`min-h-[48px] px-4 rounded-2xl border text-sm font-bold cursor-pointer active:scale-95 transition ${
                v[key] === name
                  ? 'bg-amber-500/25 border-amber-500'
                  : 'border-[#CFDCD5] dark:border-white/15 bg-[#F3F7F5] dark:bg-white/5'
              }`}
            >
              {name}
            </button>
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
        <input inputMode="numeric" value={v[key]} onChange={(e) => set(key, digits(e.target.value, 5))} className={inputClass} />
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
              <button key={label} type="button" onClick={() => go(i)}
                className="w-full flex items-center justify-between gap-3 rounded-xl px-4 py-3 bg-[#F3F7F5] dark:bg-white/5 text-sm cursor-pointer">
                <span className="opacity-70">{label}</span>
                <span className="font-bold text-left">{summary[i]}</span>
              </button>
            ))}
          </div>
        );
    }
  };

  const isReview = current.key === 'review';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xl font-vazir dir-rtl" dir="rtl">
      <div className="ios-glass-modal w-full sm:max-w-md h-[92dvh] sm:h-auto sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl p-5 text-[#17201B] dark:text-slate-100">
        <div className="flex items-center justify-between">
          <button type="button" aria-label="مرحله قبل" disabled={step === 0} onClick={() => go(step - 1)}
            className="w-11 h-11 flex items-center justify-center rounded-xl disabled:opacity-20 cursor-pointer">
            <ArrowRight className="w-5 h-5" />
          </button>
          <span className="text-xs opacity-70">{fa(step + 1)} از {fa(STEPS.length)}</span>
          <button type="button" aria-label="بستن" onClick={onClose} className="w-11 h-11 flex items-center justify-center rounded-xl cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden mt-2">
          <motion.div className="h-full bg-amber-500" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>

        <div className="flex-1 overflow-y-auto py-6">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.18 }} className="space-y-5">
              <div className="space-y-1">
                <h3 className="font-lalezar text-3xl font-normal">{current.title}</h3>
                <p className="text-xs opacity-60">{current.hint}</p>
              </div>
              {body()}
              {error && <p className="text-xs text-rose-600 dark:text-rose-400 font-bold">{error}</p>}
            </motion.div>
          </AnimatePresence>
        </div>

        <button type="button" onClick={isReview ? save : next}
          className="ios-glass-btn-primary w-full min-h-[52px] rounded-2xl font-black flex items-center justify-center gap-2 cursor-pointer">
          {isReview && <Check className="w-5 h-5" />}
          <span>{isReview ? 'ثبت سند' : 'ادامه'}</span>
        </button>
      </div>
    </div>,
    document.body
  );
};
