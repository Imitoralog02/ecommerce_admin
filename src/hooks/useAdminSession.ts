import { useSyncExternalStore } from 'react';
import { getAdminToken, subscribeAdminSession } from '../api/adminSession';

export function useAdminSession() {
  return useSyncExternalStore(subscribeAdminSession, getAdminToken, () => '');
}
