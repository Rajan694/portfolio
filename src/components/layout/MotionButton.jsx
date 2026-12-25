import { useEffect } from 'react';
import { MotionIcon } from '@/components/icons';
import { useStore } from '@/hooks';
import { setStill, wasStill } from '@/lib';
import CornerButton from './CornerButton';

// Holds the whole field still. There from the first screen on, and the choice outlives a reload.
const MotionButton = () => {
  const still = useStore('still');
  useEffect(() => {
    if (wasStill()) setStill(true);
  }, []);
  const label = still ? 'Resume motion' : 'Pause motion';
  return (
    <CornerButton className="motion-reduce:hidden" onClick={() => setStill(!still)} aria-label={label} title={label}>
      <MotionIcon still={still} />
    </CornerButton>
  );
};

export default MotionButton;
