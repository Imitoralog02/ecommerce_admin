import { createContext, useContext } from 'react';
import type { AdminScope, Permission } from './adminPermissions';
export interface AdminAccess {
  scope: AdminScope | null; actorId: string; loading: boolean; error: Error | null;
  can: (permission: Permission) => boolean; retry: () => void;
}
// Standalone preview/test pages retain their prior behavior; App always supplies a provider.
export const AdminAccessContext = createContext<AdminAccess>({ scope: 'OWNER', actorId: 'standalone', loading: false, error: null, can: () => true, retry: () => {} });
export const useAdminAccess = () => useContext(AdminAccessContext);
