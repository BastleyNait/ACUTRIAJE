'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';

/**
 * Page entrance animation — staggered card reveals
 */
export function usePageEntrance(selector: string, options?: {
  y?: number;
  duration?: number;
  stagger?: number;
  delay?: number;
}) {
  const { y = 40, duration = 0.6, stagger = 0.1, delay = 0.1 } = options ?? {};

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(selector, {
        y,
        opacity: 0,
        duration,
        stagger,
        delay,
        ease: 'power3.out',
        clearProps: 'all',
      });
    });
    return () => ctx.revert();
  }, [selector, y, duration, stagger, delay]);
}

/**
 * Animate a progress bar width from 0 to target
 */
export function animateProgressBar(el: HTMLElement | null, targetPercent: number, duration = 1.2) {
  if (!el) return;
  gsap.fromTo(el,
    { width: '0%' },
    { width: `${targetPercent}%`, duration, ease: 'power2.out', delay: 0.3 }
  );
}

/**
 * Fade + slide in a single element
 */
export function fadeSlideIn(el: HTMLElement | null, direction: 'up' | 'right' = 'up', delay = 0) {
  if (!el) return;
  const from = direction === 'up' ? { y: 30 } : { x: 30 };
  gsap.from(el, { ...from, opacity: 0, duration: 0.5, ease: 'power2.out', delay });
}

/**
 * Step transition for multi-step form
 */
export function animateStepEnter(el: HTMLElement | null, fromRight = true) {
  if (!el) return;
  gsap.fromTo(el,
    { x: fromRight ? 60 : -60, opacity: 0 },
    { x: 0, opacity: 1, duration: 0.4, ease: 'power2.out' }
  );
}

export function animateStepLeave(el: HTMLElement | null, toLeft = true): Promise<void> {
  return new Promise((resolve) => {
    if (!el) { resolve(); return; }
    gsap.to(el, {
      x: toLeft ? -60 : 60,
      opacity: 0,
      duration: 0.3,
      ease: 'power2.in',
      onComplete: resolve,
    });
  });
}

/**
 * Diagnosis reveal animation
 */
export function animateDiagnosisReveal(containerEl: HTMLElement | null) {
  if (!containerEl) return;
  const ctx = gsap.context(() => {
    gsap.from('.diagnosis-item', {
      scale: 0.92,
      opacity: 0,
      duration: 0.5,
      stagger: 0.12,
      ease: 'back.out(1.7)',
    });
    gsap.from('.risk-item', {
      x: -20,
      opacity: 0,
      duration: 0.45,
      stagger: 0.1,
      delay: 0.4,
      ease: 'power2.out',
    });
  }, containerEl);
  return () => ctx.revert();
}

/**
 * Counter animation for stats
 */
export function animateCounter(el: HTMLElement | null, target: number, suffix = '') {
  if (!el) return;
  const obj = { val: 0 };
  gsap.to(obj, {
    val: target,
    duration: 1.5,
    ease: 'power2.out',
    delay: 0.3,
    onUpdate: () => {
      el.textContent = Math.round(obj.val) + suffix;
    },
  });
}

/**
 * Pulse glow effect
 */
export function pulseGlow(el: HTMLElement | null) {
  if (!el) return;
  gsap.to(el, {
    boxShadow: '0 0 30px rgba(0, 212, 255, 0.4)',
    duration: 0.8,
    repeat: -1,
    yoyo: true,
    ease: 'power1.inOut',
  });
}
