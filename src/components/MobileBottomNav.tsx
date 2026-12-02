import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import {
  LayoutGrid,
  PackageCheck,
  Truck,
  BarChart3,
  FileSignature,
  SlidersHorizontal,
} from 'lucide-react';
import { fa } from '../utils/jalali';
import { MainTabType } from '../types';

interface MobileBottomNavProps {
  activeTab: MainTabType;
  onSelectTab: (tab: MainTabType) => void;
  toolsAlertCount?: number;
  hasSecurityWarning?: boolean;
  canViewEntry: boolean;
  canViewExit: boolean;
  canViewReports: boolean;
  canViewLetters: boolean;
}

interface NavItemConfig {
  id: MainTabType;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badgeCount?: number;
  warningDot?: boolean;
}

interface TabSlotRect {
  left: number;
  width: number;
  center: number;
}

function findClosestSlotIndex(xWithinTrack: number, slots: TabSlotRect[]): number {
  if (slots.length === 0) return -1;
  let bestIndex = 0;
  let bestDist = Infinity;
  for (let i = 0; i < slots.length; i++) {
    const dist = Math.abs(xWithinTrack - slots[i].center);
    if (dist < bestDist) {
      bestDist = dist;
      bestIndex = i;
    }
  }
  return bestIndex;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  toolsAlertCount = 0,
  hasSecurityWarning = false,
  canViewEntry,
  canViewExit,
  canViewReports,
  canViewLetters,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const items = useMemo<NavItemConfig[]>(() => {
    const list: NavItemConfig[] = [
      {
        id: 'dashboard',
        label: 'داشبورد',
        icon: LayoutGrid,
      },
    ];

    if (canViewEntry) {
      list.push({
        id: 'entry',
        label: 'ورود',
        icon: PackageCheck,
      });
    }
    if (canViewExit) {
      list.push({
        id: 'exit',
        label: 'خروج',
        icon: Truck,
      });
    }
    if (canViewReports) {
      list.push({
        id: 'reports',
        label: 'گزارش',
        icon: BarChart3,
      });
    }
    if (canViewLetters) {
      list.push({
        id: 'letters',
        label: 'نامه‌ها',
        icon: FileSignature,
      });
    }

    list.push({
      id: 'tools',
      label: 'ابزارها',
      icon: SlidersHorizontal,
      badgeCount: toolsAlertCount > 0 ? toolsAlertCount : undefined,
      warningDot: toolsAlertCount === 0 && hasSecurityWarning,
    });

    return list;
  }, [
    canViewEntry,
    canViewExit,
    canViewReports,
    canViewLetters,
    toolsAlertCount,
    hasSecurityWarning,
  ]);

  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeTab)
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const slotsRef = useRef<TabSlotRect[]>([]);
  const hasMeasuredRef = useRef(false);

  // Drag / scrub state refs
  const activePointerIdRef = useRef<number | null>(null);
  const pointerDownXRef = useRef(0);
  const didDragRef = useRef(false);
  const suppressClickUntilRef = useRef(0);
  const previewIndexRef = useRef<number | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  // Compositor-only GPU motion values for 60fps Liquid Glass physics
  const rawX = useMotionValue(0);
  const pillWidth = useMotionValue(60);

  const smoothX = useSpring(rawX, {
    stiffness: prefersReducedMotion ? 1000 : 380,
    damping: prefersReducedMotion ? 60 : 28,
    mass: 0.85,
  });

  const smoothWidth = useSpring(pillWidth, {
    stiffness: 420,
    damping: 34,
  });

  const velocityX = useVelocity(smoothX);

  // Fluid horizontal elongation + subtle volume-preserving vertical squash while gliding
  const stretchX = useTransform(
    velocityX,
    [-1500, -450, 0, 450, 1500],
    prefersReducedMotion ? [1, 1, 1, 1, 1] : [1.24, 1.12, 1, 1.12, 1.24]
  );
  const squashY = useTransform(
    velocityX,
    [-1500, -450, 0, 450, 1500],
    prefersReducedMotion ? [1, 1, 1, 1, 1] : [0.89, 0.94, 1, 0.94, 0.89]
  );

  // Measure real DOM positions of each tab (100% accurate in RTL and across all screen widths)
  const measureSlots = (jumpImmediately: boolean) => {
    const track = trackRef.current;
    if (!track) return;
    const trackRect = track.getBoundingClientRect();
    if (trackRect.width <= 0) return;

    const measured: TabSlotRect[] = [];
    for (let i = 0; i < items.length; i++) {
      const btn = buttonRefs.current[i];
      if (!btn) continue;
      const rect = btn.getBoundingClientRect();
      const left = rect.left - trackRect.left;
      measured.push({
        left,
        width: rect.width,
        center: left + rect.width / 2,
      });
    }

    if (measured.length !== items.length) return;
    slotsRef.current = measured;

    const target = measured[activeIndex] || measured[0];
    if (!target) return;

    if (jumpImmediately || !hasMeasuredRef.current) {
      rawX.jump(target.left);
      smoothX.jump(target.left);
      pillWidth.jump(target.width);
      smoothWidth.jump(target.width);
      hasMeasuredRef.current = true;
      setIsReady(true);
    } else if (!isDragging) {
      rawX.set(target.left);
      pillWidth.set(target.width);
    }
  };

  useLayoutEffect(() => {
    measureSlots(!hasMeasuredRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, items.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const handleResize = () => measureSlots(true);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measureSlots(true));
      observer.observe(track);
    }
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, items.length]);

  const triggerHaptic = () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(8);
      }
    } catch {
      // Ignore unsupported browsers
    }
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;

    if (slotsRef.current.length !== items.length) {
      measureSlots(true);
    }

    activePointerIdRef.current = e.pointerId;
    pointerDownXRef.current = e.clientX;
    didDragRef.current = false;
    previewIndexRef.current = null;
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const track = trackRef.current;
    const slots = slotsRef.current;
    if (!track || slots.length === 0) return;

    const deltaX = Math.abs(e.clientX - pointerDownXRef.current);
    if (!didDragRef.current) {
      if (deltaX < 7) return;
      didDragRef.current = true;
      setIsDragging(true);
      try {
        track.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unavailable
      }
    }

    const trackRect = track.getBoundingClientRect();
    const xInTrack = e.clientX - trackRect.left;

    const closestIdx = findClosestSlotIndex(xInTrack, slots);
    if (closestIdx >= 0) {
      if (previewIndexRef.current !== closestIdx) {
        previewIndexRef.current = closestIdx;
        setPreviewIndex(closestIdx);
        triggerHaptic();
      }
      pillWidth.set(slots[closestIdx].width);
    }

    const currentPillWidth = slots[closestIdx]?.width || pillWidth.get();
    const minLeft = Math.min(...slots.map((s) => s.left));
    const maxLeft = Math.max(...slots.map((s) => s.left));

    const desiredLeft = xInTrack - currentPillWidth / 2;
    let dampedLeft = desiredLeft;
    if (desiredLeft < minLeft) {
      dampedLeft = minLeft + (desiredLeft - minLeft) * 0.22;
    } else if (desiredLeft > maxLeft) {
      dampedLeft = maxLeft + (desiredLeft - maxLeft) * 0.22;
    }

    rawX.set(dampedLeft);
  };

  const finishPointerGesture = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    const track = trackRef.current;
    const slots = slotsRef.current;
    const wasDrag = didDragRef.current;

    activePointerIdRef.current = null;
    didDragRef.current = false;

    if (wasDrag) {
      try {
        if (track?.hasPointerCapture(e.pointerId)) {
          track.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release errors
      }

      suppressClickUntilRef.current = Date.now() + 260;

      const targetIdx =
        !cancelled && previewIndexRef.current !== null
          ? previewIndexRef.current
          : activeIndex;

      setIsDragging(false);
      setPreviewIndex(null);
      previewIndexRef.current = null;

      const targetSlot = slots[targetIdx];
      if (targetSlot) {
        rawX.set(targetSlot.left);
        pillWidth.set(targetSlot.width);
      }

      const targetItem = items[targetIdx];
      if (!cancelled && targetItem && targetItem.id !== activeTab) {
        onSelectTab(targetItem.id);
      }
    }
  };

  const handleTabClick = (idx: number, tabId: MainTabType) => {
    if (Date.now() < suppressClickUntilRef.current) return;
    const slot = slotsRef.current[idx];
    if (slot) {
      rawX.set(slot.left);
      pillWidth.set(slot.width);
    }
    if (tabId !== activeTab) {
      triggerHaptic();
      onSelectTab(tabId);
    }
  };

  if (items.length === 0) return null;

  const highlightedIndex = previewIndex !== null ? previewIndex : activeIndex;

  return (
    <nav
      aria-label="ناوبری اصلی موبایل"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pt-1 pb-[max(0.65rem,env(safe-area-inset-bottom,0px))] pointer-events-none select-none print:hidden"
    >
      {/* Floating Liquid Glass Capsule Dock (Menu #1) */}
      <div className="liquid-glass-dock pointer-events-auto relative max-w-[440px] mx-auto w-full rounded-full p-[5px] overflow-hidden">
        {/* Subtle Curved Top Specular Glass Rim Overlay */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-[1px] h-[1px] bg-gradient-to-r from-transparent via-white/90 dark:via-white/35 to-transparent"
        />

        {/* Interactive Track (Supports both Tap and Smooth Finger Drag-to-Scrub) */}
        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerUp={(e) => finishPointerGesture(e, false)}
          onPointerCancel={(e) => finishPointerGesture(e, true)}
          className="relative grid items-stretch touch-none"
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {/* Animated Liquid Glass Refractive Lens Pill */}
          {isReady && (
            <motion.div
              aria-hidden="true"
              style={{
                x: smoothX,
                width: smoothWidth,
              }}
              animate={{
                scale: isDragging ? 1.045 : 1,
              }}
              transition={{ type: 'spring', stiffness: 460, damping: 30 }}
              className="pointer-events-none absolute top-0 bottom-0 left-0 will-change-transform"
            >
              <motion.div
                style={{
                  scaleX: stretchX,
                  scaleY: squashY,
                }}
                className={`liquid-glass-pill relative w-full h-full rounded-full overflow-hidden will-change-transform ${
                  isDragging ? 'liquid-glass-pill-dragging' : ''
                }`}
              >
                {/* Curved Liquid Specular Top Highlight Inside Lens */}
                <span className="pointer-events-none absolute inset-x-2 top-[2px] h-[42%] rounded-full bg-gradient-to-b from-white/75 via-white/20 to-transparent dark:from-white/30 dark:via-white/8 dark:to-transparent" />
                {/* Subtle Bottom Rim Refraction */}
                <span className="pointer-events-none absolute inset-x-4 bottom-[1px] h-[1px] bg-gradient-to-r from-transparent via-emerald-500/35 dark:via-emerald-300/35 to-transparent" />
              </motion.div>
            </motion.div>
          )}

          {/* Navigation Items */}
          {items.map((item, idx) => {
            const Icon = item.icon;
            const isHighlighted = highlightedIndex === idx;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                ref={(el) => {
                  buttonRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => handleTabClick(idx, item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative z-10 min-h-[50px] py-1.5 px-1 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                  isHighlighted
                    ? 'text-[#055B42] dark:text-white'
                    : 'text-[#5A6C63] dark:text-[#96ABA0] active:text-[#17201B] dark:active:text-white'
                }`}
              >
                <span
                  className={`relative flex items-center justify-center w-6 h-6 transition-transform duration-200 ${
                    isHighlighted ? 'scale-[1.07] -translate-y-[0.5px]' : 'scale-100'
                  }`}
                >
                  <Icon
                    className="w-[18px] h-[18px]"
                    strokeWidth={isHighlighted ? 2.15 : 1.75}
                  />

                  {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                    <span className="absolute -top-1.5 -left-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-mono tabular-nums font-bold flex items-center justify-center shadow-sm ring-2 ring-white/90 dark:ring-[#15201C]">
                      {item.badgeCount > 99 ? '+۹۹' : fa(item.badgeCount)}
                    </span>
                  )}

                  {item.warningDot && (
                    <span className="absolute -top-0.5 -left-0.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white/90 dark:ring-[#15201C]" />
                  )}
                </span>

                <span
                  className={`text-[10px] leading-none whitespace-nowrap tracking-tight transition-all duration-200 ${
                    isHighlighted ? 'font-bold opacity-100' : 'font-medium opacity-85'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
