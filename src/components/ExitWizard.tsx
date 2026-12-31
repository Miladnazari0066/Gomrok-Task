import React from 'react';
import { JalaliDate } from '../types';
import { fa } from '../utils/jalali';
import { BigText, Chips, Counter, DateStep, DigitBoxes, StepWizard, WizardStep, dateText, toDigits } from './StepWizard';

type ListKey = 'importer' | 'carrier' | 'goods' | 'brand';

interface Props {
  onClose: () => void;
  onFinish: () => void;
  /** Current validation errors of the exit form, keyed by field. */
  errors: Record<string, string>;
  values: {
    cottage: string; bl: string; file: string; importer: string; carrier: string; goods: string; brand: string;
    mdfThickness: string; trailers: string; pallets: string; unloadDate: JalaliDate; source: string;
    isPartialExit: boolean; exitPercent: string; exitPallets: string; totalPallets: string;
  };
  set: {
    cottage: (v: string) => void; bl: (v: string) => void; file: (v: string) => void; importer: (v: string) => void;
    carrier: (v: string) => void; goods: (v: string) => void; brand: (v: string) => void;
    mdfThickness: (v: string) => void; trailers: (v: string) => void; unloadDate: (v: JalaliDate) => void;
    source: (v: string) => void; pallets: (v: string) => void; togglePartial: () => void;
    percent: (v: string) => void; preset: (pct: number) => void;
  };
  sources: { value: string; label: string }[];
  lists: Record<ListKey, { options: string[]; add: (name: string) => void }>;
}

export const ExitWizard: React.FC<Props> = ({ onClose, onFinish, errors, values: v, set, sources, lists }) => {
  const list = (key: ListKey, icon: string, title: string, label: string): WizardStep => ({
    icon, title, label,
    hint: key === 'brand' ? 'اختیاری' : 'از پرونده مرجع پر می‌شه؛ لازم بود عوضش کن',
    value: v[key],
    check: () => errors[key] || '',
    body: (next) => (
      <Chips options={lists[key].options.map((n) => ({ value: n, label: n }))} value={v[key]}
        onAdd={lists[key].add} onPick={(name) => { set[key](name); next(); }} />
    ),
  });

  const digitsOfBl = toDigits(v.bl, 5);

  const steps: WizardStep[] = [
    {
      icon: '🔗', title: 'از کدوم پرونده خارج می‌شه؟', hint: 'تجمیع یا پرونده مرجع', label: 'مرجع',
      value: sources.find((s) => s.value === v.source)?.label || '',
      check: () => errors.batchId || '',
      body: (next) =>
        sources.length ? (
          <Chips column options={sources} value={v.source} onPick={(x) => { set.source(x); next(); }} />
        ) : (
          <p className="text-center text-sm">هنوز پرونده یا تجمیعی برای خروج آماده نیست.</p>
        ),
    },
    {
      icon: '🧾', title: 'کوتاژ خروج چنده؟', hint: '۷ رقم', label: 'کوتاژ خروج', value: v.cottage,
      check: () => errors.cottage || '',
      body: (next) => <DigitBoxes label="کوتاژ خروج" length={7} value={v.cottage} onChange={set.cottage} onComplete={next} />,
    },
    {
      icon: '🚢', title: 'شماره بارنامه خروج؟', hint: 'فقط ۵ رقم بعد از SEETEC', label: 'بارنامه', value: v.bl,
      check: () => errors.bl || '',
      body: (next) => (
        <DigitBoxes label="بارنامه" prefix="SEETEC" length={5} value={digitsOfBl}
          onChange={(x) => set.bl(x ? `SEETEC${x}` : '')} onComplete={next} />
      ),
    },
    {
      icon: '🗂️', title: 'شماره پرونده؟', hint: '۶ رقم', label: 'پرونده', value: v.file,
      check: () => errors.file || '',
      body: (next) => <DigitBoxes label="پرونده" length={6} value={v.file} onChange={set.file} onComplete={next} />,
    },
    list('importer', '🏢', 'واردکننده کیه؟', 'واردکننده'),
    list('carrier', '🚛', 'شرکت حمل‌ونقل؟', 'حمل‌ونقل'),
    list('goods', '📦', 'چه کالایی؟', 'کالا'),
    list('brand', '🏷️', 'برندش چیه؟', 'برند'),
    {
      icon: '📏', title: 'ضخامت MDF؟', hint: 'میلی‌متر، اختیاری', label: 'ضخامت', value: v.mdfThickness,
      body: (next) => (
        <div className="space-y-4">
          <Chips options={['3', '8', '16', '18'].map((n) => ({ value: n, label: fa(n) }))} value={v.mdfThickness}
            onPick={(x) => { set.mdfThickness(x); next(); }} />
          <BigText label="ضخامت MDF" placeholder="مقدار دیگه…" value={v.mdfThickness} onChange={set.mdfThickness} />
        </div>
      ),
    },
    {
      icon: '📅', title: 'تاریخ خروج؟', label: 'تاریخ', value: dateText(v.unloadDate),
      body: () => <DateStep value={v.unloadDate} onChange={set.unloadDate} days={[['امروز', 0], ['دیروز', -1], ['فردا', 1]]} />,
    },
    {
      icon: '🔢', title: 'چند تریلی و چند پالت؟', label: 'تریلی / پالت کل',
      value: `${fa(v.trailers || '0')} / ${fa((v.isPartialExit ? v.totalPallets : v.pallets) || '0')}`,
      check: () => errors.trailers || '',
      body: () => (
        <div className="space-y-5">
          <Counter label="تریلی" value={v.trailers} onChange={set.trailers} />
          {v.isPartialExit ? (
            <p className="text-center text-sm">مجموع پالت: {fa(v.totalPallets)}</p>
          ) : (
            <Counter label="پالت" value={v.pallets} onChange={set.pallets} />
          )}
        </div>
      ),
    },
    {
      icon: '⚖️', title: 'کامل خارج می‌شه یا بخشی؟', label: 'نوع خروج',
      value: v.isPartialExit ? `${fa(v.exitPercent)}٪ (${fa(v.exitPallets || '0')} پالت)` : 'کامل ۱۰۰٪',
      check: () => errors.partialExit || '',
      body: () => (
        <div className="space-y-4">
          <Chips options={[{ value: 'full', label: 'خروج کامل' }, { value: 'part', label: 'خروج درصدی' }]}
            value={v.isPartialExit ? 'part' : 'full'}
            onPick={(x) => { if ((x === 'part') !== v.isPartialExit) set.togglePartial(); }} />
          {v.isPartialExit && (
            <>
              <Chips options={[90, 80, 75, 50].map((n) => ({ value: String(n), label: `${fa(n)}٪` }))} value={v.exitPercent}
                onPick={(x) => set.preset(Number(x))} />
              <Counter label="درصد خروج" value={v.exitPercent} onChange={set.percent} />
              <p className="text-center text-sm font-bold">{fa(v.exitPallets || '0')} پالت خارج می‌شه</p>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <StepWizard steps={steps} submitLabel="ثبت خروج" doneLabel="خروج ثبت شد" onClose={onClose} onFinish={onFinish}
      finalCheck={() => Object.values(errors)[0] || ''} />
  );
};
