import React, { useState } from 'react';
import { EntryDoc, JalaliDate } from '../types';
import { fa, todayJ } from '../utils/jalali';
import { Chips, Counter, DateStep, DigitBoxes, StepWizard, WizardStep, dateText } from './StepWizard';

type Data = Omit<EntryDoc, 'id' | 'createdAt' | 'unloaded' | 'invoicePaid' | 'receipt' | 'tasks'>;
type ListKey = 'importer' | 'carrier' | 'goods' | 'brand';

interface Props {
  onClose: () => void;
  onSubmit: (data: Data) => void;
  existingDocs: EntryDoc[];
  lists: Record<ListKey, { options: string[]; add: (name: string) => void }>;
}

export const EntryWizard: React.FC<Props> = ({ onClose, onSubmit, existingDocs, lists }) => {
  const [date, setDate] = useState<JalaliDate>(todayJ());
  const [v, setV] = useState({
    cottage: '', bl: '', file: '', importer: '', carrier: '', goods: '', brand: '', trailers: '5', pallets: '40',
  });
  const set = (key: keyof typeof v) => (value: string) => setV((prev) => ({ ...prev, [key]: value }));

  const list = (key: ListKey, icon: string, title: string, label: string, optional = false): WizardStep => ({
    icon, title, label,
    hint: optional ? 'اختیاری' : 'یکی رو انتخاب کن',
    value: v[key],
    check: () => (optional || v[key] ? '' : 'یک گزینه را انتخاب کنید'),
    body: (next) => (
      <Chips options={lists[key].options.map((n) => ({ value: n, label: n }))} value={v[key]}
        onAdd={lists[key].add} onPick={(name) => { set(key)(name); next(); }} />
    ),
  });

  const steps: WizardStep[] = [
    {
      icon: '🧾', title: 'شماره کوتاژ چنده؟', hint: '۷ رقم', label: 'کوتاژ', value: v.cottage,
      check: () =>
        v.cottage.length !== 7 ? 'کوتاژ باید دقیقاً ۷ رقم باشد'
          : existingDocs.some((d) => d.cottage === v.cottage) ? 'این کوتاژ قبلاً ثبت شده است' : '',
      body: (next) => <DigitBoxes label="کوتاژ" length={7} value={v.cottage} onChange={set('cottage')} onComplete={next} />,
    },
    {
      icon: '🚢', title: 'شماره بارنامه؟', hint: 'فقط ۵ رقم بعد از SEETEC', label: 'بارنامه', value: v.bl && `SEETEC${v.bl}`,
      check: () =>
        v.bl.length !== 5 ? '۵ رقم وارد کنید'
          : existingDocs.some((d) => d.bl === `SEETEC${v.bl}`) ? 'این بارنامه قبلاً ثبت شده است' : '',
      body: (next) => <DigitBoxes label="بارنامه" prefix="SEETEC" length={5} value={v.bl} onChange={set('bl')} onComplete={next} />,
    },
    {
      icon: '🗂️', title: 'شماره پرونده؟', hint: '۶ رقم', label: 'پرونده', value: v.file,
      check: () => (v.file.length === 6 ? '' : 'شماره پرونده باید ۶ رقم باشد'),
      body: (next) => <DigitBoxes label="پرونده" length={6} value={v.file} onChange={set('file')} onComplete={next} />,
    },
    list('importer', '🏢', 'واردکننده کیه؟', 'واردکننده'),
    list('carrier', '🚛', 'با کدوم شرکت حمل اومده؟', 'حمل‌ونقل'),
    list('goods', '📦', 'چه کالایی؟', 'کالا'),
    list('brand', '🏷️', 'برندش چیه؟', 'برند', true),
    {
      icon: '📅', title: 'کی تخلیه شد؟', label: 'تاریخ تخلیه', value: dateText(date),
      body: () => <DateStep value={date} onChange={setDate} days={[['امروز', 0], ['دیروز', -1], ['پریروز', -2]]} />,
    },
    {
      icon: '🔢', title: 'چند تریلی و چند پالت؟', hint: 'با + و − یا تایپ عدد', label: 'تریلی / پالت',
      value: `${fa(v.trailers || '0')} / ${fa(v.pallets || '0')}`,
      check: () => (Number(v.trailers) >= 1 ? '' : 'تعداد تریلی حداقل ۱ باشد'),
      body: () => (
        <div className="space-y-5">
          <Counter label="تریلی" value={v.trailers} onChange={set('trailers')} />
          <Counter label="پالت" value={v.pallets} onChange={set('pallets')} />
        </div>
      ),
    },
  ];

  return (
    <StepWizard steps={steps} submitLabel="ثبت سند" doneLabel="سند ثبت شد" onClose={onClose}
      onFinish={() =>
        onSubmit({
          cottage: v.cottage, bl: `SEETEC${v.bl}`, file: v.file,
          importer: v.importer, carrier: v.carrier, goods: v.goods, brand: v.brand,
          unloadDate: date, trailers: Number(v.trailers) || 1, pallets: Number(v.pallets) || 0,
        })
      }
    />
  );
};
