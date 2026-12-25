import { cn } from '@/lib';

// a round button in the corner of the page; a late one waits until the first screen has gone
const CornerButton = ({ late, className, ...rest }) => (
  <button
    className={cn(
      'grid size-(--logo) cursor-pointer place-items-center rounded-full bg-white/88 text-ink [transition:background-color_0.3s,color_0.3s,opacity_0.4s,visibility_0.4s] hover:bg-ink hover:text-white [&_svg]:size-5.5',
      late && 'invisible opacity-0 past-hero:visible past-hero:opacity-100',
      className,
    )}
    type="button"
    {...rest}
  />
);

export default CornerButton;
