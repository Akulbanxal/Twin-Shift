import { useContext } from 'react';
import { AppStateContext, type AppStateContextValue } from '@/state/AppStateContext';

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within AppStateProvider');
  }
  return ctx;
}
