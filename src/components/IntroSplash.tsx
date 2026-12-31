import React, { useEffect, useState } from 'react';

const SHOW_MS = 3500;
const FADE_MS = 500;

const css = `
.intro{position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;overflow:hidden;background:#0b1d33;color:#fff;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl;transition:opacity ${FADE_MS}ms ease,transform ${FADE_MS}ms ease;cursor:pointer}
.intro.out{opacity:0;transform:scale(1.08);pointer-events:none}
.intro-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:bottom}
.intro-shade{position:absolute;inset:0;background:linear-gradient(rgba(6,18,32,.75),rgba(6,18,32,.35) 60%,rgba(6,18,32,0))}
.intro>.in{position:relative}
.intro-box{width:150px;height:170px;margin-top:-90px}
.intro-crate{animation:intro-drop 1.3s cubic-bezier(.3,1.4,.5,1) both}
.intro-rope{transform-origin:75px 0;animation:intro-rope 1.3s cubic-bezier(.3,1.4,.5,1) both}
.intro-stamp{transform-origin:75px 118px;animation:intro-stamp .45s 1.5s cubic-bezier(.2,1.8,.4,1) both}
.intro-title{margin:0;font-family:Lalezar,Vazirmatn,Tahoma,sans-serif;font-weight:400;font-size:38px;text-shadow:0 4px 18px rgba(0,0,0,.5);animation:intro-up .6s .6s both}
.intro-sub{margin:-16px 0 0;font-size:14px;opacity:.85;animation:intro-up .6s .9s both}
.intro-bar{width:190px;height:6px;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden}
.intro-bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(to left,#fbbf24,#f97316,#22d3ee);transform-origin:right;animation:intro-fill ${SHOW_MS}ms linear both}
@keyframes intro-drop{from{transform:translateY(-320px)}to{transform:translateY(0)}}
@keyframes intro-rope{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes intro-stamp{from{opacity:0;transform:scale(3) rotate(-30deg)}to{opacity:1;transform:scale(1) rotate(-10deg)}}
@keyframes intro-up{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes intro-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.intro-crate,.intro-rope,.intro-stamp,.intro-title,.intro-sub{animation:none}}
`;

/** Short customs-themed opening shown once each time the app is launched. Tap to skip. */
export const IntroSplash: React.FC = () => {
  const [phase, setPhase] = useState<'show' | 'out' | 'gone'>('show');

  useEffect(() => {
    if (phase === 'gone') return;
    const timer = window.setTimeout(
      () => setPhase(phase === 'show' ? 'out' : 'gone'),
      phase === 'show' ? SHOW_MS : FADE_MS
    );
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase === 'gone') return null;

  return (
    <div className={`intro ${phase === 'out' ? 'out' : ''}`} onClick={() => setPhase('out')} role="status" aria-label="در حال آماده‌سازی سامانه">
      <style>{css}</style>
      <img className="intro-bg" src={`${import.meta.env.BASE_URL}customs-scene.svg`} alt="" />
      <div className="intro-shade" />
      <svg className="in intro-box" viewBox="0 0 150 170" overflow="visible" aria-hidden="true">
        <path className="intro-rope" d="M75 -200V30M75 30L20 70M75 30L130 70" stroke="#e2e8f0" strokeWidth="3" fill="none" />
        <g className="intro-crate">
          <rect x="10" y="70" width="130" height="90" rx="8" fill="#e8743b" />
          {[28, 46, 64, 82, 100, 118].map((x) => (
            <path key={x} d={`M${x} 80v70`} stroke="#000" strokeOpacity=".18" strokeWidth="6" />
          ))}
          <g className="intro-stamp">
            <rect x="27" y="98" width="96" height="40" rx="8" fill="#fff" stroke="#15803d" strokeWidth="4" />
            <text x="75" y="125" textAnchor="middle" fontSize="19" fontWeight="800" fill="#15803d" style={{ direction: 'rtl' }}>
              ترخیص شد
            </text>
          </g>
        </g>
      </svg>
      <h1 className="in intro-title">مدیریت کارهای گمرک</h1>
      <p className="in intro-sub">ورود، خروج و پیگیری اسناد در یک جا</p>
      <div className="in intro-bar"><i /></div>
    </div>
  );
};
