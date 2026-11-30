import { createContext, useContext } from 'react';

export const ManagerPortalContext = createContext(null);

export function useManagerPortal() {
  const ctx = useContext(ManagerPortalContext);
  if (!ctx) {
    throw new Error('useManagerPortal must be used within ManagerPortalProvider');
  }
  return ctx;
}
