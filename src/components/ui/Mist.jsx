import { cn } from '@/lib';

const WASH = {
  full: 'before:bg-[linear-gradient(transparent,rgb(var(--tint)/0.93)_22vh,rgb(var(--tint)/0.93)_calc(100%-22vh),transparent)]',
  thin: 'before:bg-[linear-gradient(transparent,rgb(var(--tint)/0.76)_22vh,rgb(var(--tint)/0.76)_calc(100%-22vh),transparent)]',
};

// A part of the page with mist behind its text. The live field reads data-mist and draws the mist itself;
// until it is there (or when it can't be), the mist is a plain wash of colour.
// kind: 'thin' keeps more of the field in sight, 'low' lies under the line of projects
const Mist = ({ as: Tag = 'section', kind = 'full', className, ...rest }) => (
  <Tag
    className={cn(
      'relative before:absolute before:inset-x-0 before:-inset-y-[16vh] before:-z-1 before:transition-opacity before:duration-800 gl:before:opacity-0',
      kind === 'thin' ? WASH.thin : WASH.full,
      className,
    )}
    data-mist={kind}
    {...rest}
  />
);

export default Mist;
