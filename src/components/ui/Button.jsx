import { cn } from '@/lib';

const VARIANTS = {
  dark: 'bg-ink text-white hover:bg-accent',
  light: 'bg-tint text-ink hover:bg-white',
};

const SIZES = {
  normal: 'min-h-[52px] px-6.5 text-[17px] max-sm:portrait:px-5.5',
  // the three in a row on the first screen, which get tighter as it does
  hero: 'min-h-[52px] px-6.5 text-[17px] max-lg:px-[17px] max-xs:px-3 max-xs:text-[15px] max-xs:whitespace-nowrap short:landscape:min-h-[46px] short:landscape:px-[15px] short:landscape:text-[16px]',
};

// a link when it has an href, a button when it doesn't. It leans towards the cursor (data-magnet)
const Button = ({ variant = 'dark', size = 'normal', className, ...rest }) => {
  const Tag = rest.href ? 'a' : 'button';
  return (
    <Tag
      className={cn(
        'inline-flex cursor-pointer items-center justify-center rounded-full pb-0.5 font-semibold no-underline transition-[background-color] duration-300 aria-disabled:opacity-60',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      data-magnet
      {...rest}
    />
  );
};

export default Button;
