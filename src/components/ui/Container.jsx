import { cn } from '@/lib';

const Container = ({ as: Tag = 'div', className, ...rest }) => (
  <Tag className={cn('mx-auto w-full max-w-[1480px] px-edge', className)} {...rest} />
);

export default Container;
