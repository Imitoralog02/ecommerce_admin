import { useSyncExternalStore } from 'react';
import { getAdminSessionKey, subscribeAdminSession } from '../api/adminSession';

export function useAdminSession() {
  return useSyncExternalStore(subscribeAdminSession, getAdminSessionKey, () => '');
}
