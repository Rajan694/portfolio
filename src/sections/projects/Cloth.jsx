import { cn } from '@/lib';

const PEG =
  'absolute -top-[13px] hidden h-6.5 w-2 rounded-[2px] bg-[linear-gradient(90deg,#d8b27a_45%,#8f6a3c_45%_55%,#c79b60_55%)] rail:block';

// A screenshot pegged to the line. In the live field the wind moves a cloth in its place (data-cloth, stage/cloth.js).
// phone: the small one, which lies over the corner of the big one when there is no line
const Cloth = ({ src, alt, w, h, phone }) => (
  <span
    className={cn(
      'block aspect-(--ar)',
      phone
        ? 'absolute right-[4%] -bottom-[8%] w-[21%] rail:relative rail:right-auto rail:bottom-auto rail:h-[calc(var(--h)*1.08)] rail:w-auto'
        : 'relative rail:h-(--h)',
    )}
    style={{ '--ar': w / h }}
  >
    <img
      className="size-full border-8 border-[#f8f6ef] object-cover shadow-[0_24px_50px_rgb(20_32_26/0.22)] rail:shadow-none gl:rail:opacity-0"
      src={src}
      alt={alt}
      width={w}
      height={h}
      loading="lazy"
      decoding="async"
      data-cloth
    />
    <i className={cn(PEG, 'left-2.5 rotate-4')} />
    <i className={cn(PEG, 'right-2.5 -rotate-5')} />
  </span>
);

export default Cloth;
