import { useContext } from 'react';
import { AdminContext } from '../context/adminStore';

export function useLiveNavigation() {
  const context = useContext(AdminContext);
  return context ? { activePage: context.activePage, setActivePage: context.setActivePage, selectedOrderId: context.selectedOrderId, setSelectedOrderId: context.setSelectedOrderId, setCommandOpen: context.setCommandOpen,liveTarget:context.liveTarget,setLiveTarget:context.setLiveTarget } : null;
}
