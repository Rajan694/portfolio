import { useEffect } from 'react';
import { store } from '@/lib';

// the cursor (or a finger) is the wind over the field
export const usePointerWind = () => {
  useEffect(() => {
    const p = store.pointer;
    const move = (e) => {
      if (p.active) {
        p.vx = e.clientX - p.x;
        p.vy = e.clientY - p.y;
      }
      p.x = e.clientX;
      p.y = e.clientY;
      p.active = true;
    };
    const leave = () => (p.active = false);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('blur', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
    };
  }, []);
};
