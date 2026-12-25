import * as m from 'motion/react-m';
import { cn, SOFT } from '@/lib';

// fades up as it comes into view
const Reveal = ({ as = 'div', delay = 0, y = 28, className, ...rest }) => {
  const Tag = m[as];
  return (
    <Tag
      className={cn('noscript:transform-none! noscript:opacity-100!', className)}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 1, delay, ease: SOFT }}
      {...rest}
    />
  );
};

export default Reveal;
