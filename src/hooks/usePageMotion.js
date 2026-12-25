import { useEffect } from 'react';
import { loadScroll, store } from '@/lib';

// Starts the smooth scroll, and the cursor ring for a mouse, and keeps an eye on the visitor's wish for less motion.
export const usePageMotion = () => {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    store.reduced = mq.matches;
    const onMq = () => (store.reduced = mq.matches);
    mq.addEventListener?.('change', onMq);
    let alive = true;
    let stopScroll;
    let stopCursor;
    loadScroll().then(({ startScroll }) => {
      if (!alive) return;
      stopScroll = startScroll();
      if (!store.reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches)
        import('@/lib/cursor').then(({ startCursor }) => alive && (stopCursor = startCursor()));
    });
    return () => {
      alive = false;
      stopScroll?.();
      stopCursor?.();
      mq.removeEventListener?.('change', onMq);
    };
  }, []);
};
