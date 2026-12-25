import { useRef } from 'react';
import { SEASONS, still } from '@/content';
import { PHONE_QUERY, useLiveField, usePhoneCrop, useSeasonClock } from '@/hooks';
import { cn } from '@/lib';

// stacked: one of the five that crossfade; the season clock sets how much of it shows
const Still = ({ id, stacked }) => (
  <picture className={stacked ? 'opacity-0' : undefined}>
    <source media={PHONE_QUERY} srcSet={still(id, true)} />
    <img
      className={cn('absolute inset-0 size-full object-cover', stacked && 'opacity-[inherit]')}
      src={still(id)}
      alt=""
      width="1920"
      height="1080"
      decoding="async"
      {...(stacked ? { loading: 'lazy' } : { fetchPriority: 'high' })}
    />
  </picture>
);

/*
  The fixed field behind the whole page.
  First paint is a plain <img> of the flooded field (no JavaScript needed). After load, the live field fades
  in over it and the rice comes up. Without WebGL, stills of the five seasons crossfade instead,
  and the mist under the text is plain CSS.
*/
const Backdrop = () => {
  const canvas = useRef();
  const stack = useRef();
  useSeasonClock(stack);
  const phone = usePhoneCrop();
  const fallback = useLiveField(canvas, phone);

  return (
    <div className="fixed inset-0 -z-1 h-lvh overflow-hidden" data-backdrop aria-hidden="true">
      <Still id="opening" />
      {fallback ? (
        <div ref={stack}>
          {SEASONS.map((s) => (
            <Still key={s.id} id={s.id} stacked />
          ))}
        </div>
      ) : null}
      <canvas
        key={phone ? 'phone' : 'wide'}
        className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-1000 gl:opacity-100 no-gl:hidden"
        data-backdrop-gl
        ref={canvas}
      />
    </div>
  );
};

export default Backdrop;
