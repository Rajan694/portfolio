import { useEffect, useState } from 'react';

const canRunGL = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
};

// Starts the live field on the canvas once the page has loaded. Returns true when this browser can't run it.
// Turning a phone sideways swaps the crop, so the field starts again on a new canvas.
// The page itself stays, with everything typed into the form.
export const useLiveField = (canvas, phone) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (phone === null) return;
    const html = document.documentElement;
    let stop;
    let cancelled = false;
    const fail = () => {
      html.classList.remove('gl');
      html.classList.add('no-gl');
      setFailed(true);
    };
    const start = async () => {
      if (cancelled) return;
      if (!canRunGL() || navigator.connection?.saveData) return fail();
      try {
        const { startWorld } = await import('@/stage/world');
        if (!cancelled) stop = startWorld(canvas.current, { phone, onReady: () => html.classList.add('gl'), onFail: fail });
      } catch {
        fail();
      }
    };
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 150));
    if (document.readyState === 'complete') idle(start);
    else window.addEventListener('load', () => idle(start), { once: true });
    return () => {
      cancelled = true;
      html.classList.remove('gl'); // the still picture and the plain letters stand in until the new field is ready
      stop?.();
    };
  }, [canvas, phone]);
  return failed;
};
