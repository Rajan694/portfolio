import { cn } from '@/lib';

// a link in running text; away opens it in a new tab
const TextLink = ({ away, className, ...rest }) => (
  <a
    className={cn(
      'bg-[linear-gradient(currentColor,currentColor)] bg-size-[100%_1.5px] bg-position-[0_100%] bg-no-repeat font-semibold text-accent no-underline transition-[background-size] duration-500 ease-soft hover:bg-size-[0_1.5px] hover:bg-position-[100%_100%]',
      className,
    )}
    {...(away ? { target: '_blank', rel: 'noopener' } : null)}
    {...rest}
  />
);

export default TextLink;
