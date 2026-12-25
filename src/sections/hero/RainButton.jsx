import { SoundIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { useStore } from '@/hooks';
import { toggleSound } from '@/lib';

// The sound switch of the corner in words, on the first screen, where it is raining.
const RainButton = () => {
  const on = useStore('sound');
  return (
    <Button variant="light" size="hero" className="gap-2" type="button" onClick={toggleSound}>
      <SoundIcon on={on} className="mt-0.5 -ml-1 size-5 flex-none" />
      {on ? 'Quiet the rain' : 'Hear the rain'}
    </Button>
  );
};

export default RainButton;
