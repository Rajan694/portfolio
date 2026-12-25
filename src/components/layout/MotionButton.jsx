import { useEffect } from 'react';
import { MotionIcon } from '@/components/icons';
import { useStore } from '@/hooks';
import { setStill } from '@/lib';
import CornerButton from './CornerButton';

const MotionButton = () => {
  const still = useStore('still');
  useEffect(() => {
    if (localStorage.getItem('still') === '1') setStill(true);
  }, []);
  const label = still ? 'Resume motion' : 'Pause motion';
  return (
    <CornerButton
      late
      className="motion-reduce:hidden"
      onClick={() => setStill(!still)}
      aria-label={label}
      title={label}
    >
      <MotionIcon still={still} />
    </CornerButton>
  );
};

export default MotionButton;
