import { useEffect, useState } from 'react';
import { store } from '@/lib';

export const PHONE_QUERY = '(max-width: 700px) and (orientation: portrait)';

// which crop of the painting this screen needs; null until the page runs, because the server can't know
export const usePhoneCrop = () => {
  const [phone, setPhone] = useState(null);
  useEffect(() => {
    const mq = window.matchMedia(PHONE_QUERY);
    const turn = () => {
      store.phone = mq.matches;
      setPhone(mq.matches);
    };
    turn();
    mq.addEventListener?.('change', turn);
    return () => mq.removeEventListener?.('change', turn);
  }, []);
  return phone;
};
