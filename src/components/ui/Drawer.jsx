import { cn } from '@/lib';

// A dialog at the right edge of the screen. Escape and a click beside it call onDismiss; closing it is up to the owner.
const Drawer = ({ onDismiss, className, ...rest }) => (
  <dialog
    className={cn(
      'fixed inset-y-0 right-0 left-auto h-dvh max-h-none max-w-none overflow-visible bg-transparent',
      className,
    )}
    onCancel={(e) => {
      e.preventDefault();
      onDismiss();
    }}
    onClick={(e) => e.target === e.currentTarget && onDismiss()}
    {...rest}
  />
);

export default Drawer;
