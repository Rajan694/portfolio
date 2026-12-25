import { useSyncExternalStore } from 'react';
import { listen, store } from '@/lib';

// a switch in the store that several buttons can show at once
export const useStore = (key) =>
  useSyncExternalStore(
    listen,
    () => store[key],
    () => false,
  );
