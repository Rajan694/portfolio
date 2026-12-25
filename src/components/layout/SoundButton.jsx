import { SoundIcon } from '@/components/icons';
import { useStore } from '@/hooks';
import { toggleSound } from '@/lib';
import CornerButton from './CornerButton';

const SoundButton = () => {
  const on = useStore('sound');
  const label = on ? 'Turn sound off' : 'Turn sound on';
  return (
    <CornerButton late onClick={toggleSound} aria-label={label} title={label}>
      <SoundIcon on={on} />
    </CornerButton>
  );
};

export default SoundButton;
