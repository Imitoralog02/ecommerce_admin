import { useCallback,useState } from 'react';
import { Bell,Plus } from 'lucide-react';
import { useAdmin } from '../../context/adminStore';
import { useAdminAccess } from '../../auth/AdminAccessContext';
import { useAdminSession } from '../../hooks/useAdminSession';
import { getAdminNotifications,readAdminNotification } from '../../api/adminManagement';
import { useAdminResource } from '../../hooks/useAdminResource';
import { useAdminMutation } from '../../hooks/useAdminMutation';
import { Modal } from '../ui/Modal';
import { ResourceError } from '../admin/AdminPage';
import { formatDateTime } from '../../utils/format';

function Inbox({token,close}:{token:string;close:()=>void}) {
  const load=useCallback((signal:AbortSignal)=>getAdminNotifications(token,signal),[token]);const {result,reload,replace}=useAdminResource(load),action=useAdminMutation();
  return <Modal open onClose={close} closeDisabled={action.busy} title="Hộp thư quản trị"><p className="workspace-secondary">Thông báo thật của tài khoản đang đăng nhập.</p><button className="btn btn-secondary" onClick={reload}>Tải lại thông báo</button>{action.error&&<p role="alert">{action.error}</p>}{result.state==='loading'?<p role="status">Đang tải hộp thư…</p>:result.state==='error'?<ResourceError error={result.error} reload={reload}/>:<div className="admin-list">{result.data.map(row=><article key={row.id} className="return-callout"><strong>{!row.read&&'● '}{row.title}</strong><p>{row.message}</p><small>{formatDateTime(row.createdAt)}</small>{!row.read&&<button className="btn btn-ghost" disabled={action.busy} onClick={()=>void action.run(signal=>readAdminNotification(token,row.id,signal),updated=>replace(result.data.map(item=>item.id===updated.id?updated:item)))}>Đánh dấu đã đọc</button>}</article>)}{!result.data.length&&<p>Chưa có thông báo.</p>}</div>}</Modal>;
}
export function LiveToolbar(){const [inbox,setInbox]=useState(false),[quick,setQuick]=useState(false);const token=useAdminSession(),navigation=useAdmin(),access=useAdminAccess();return <>{token&&<><div style={{position:'relative'}}><button className="btn btn-primary btn-sm" onClick={()=>setQuick(value=>!value)} aria-expanded={quick}><Plus size={15}/><span className="desktop-only">Tạo nhanh</span></button>{quick&&<div className="card live-quick-menu">{access.can('products')&&<button className="nav-item" onClick={()=>{navigation.setLiveTarget({page:'products',id:'new'});navigation.setActivePage('products');setQuick(false);}}>Thêm sản phẩm</button>}{access.can('ordersWrite')&&<button className="nav-item" onClick={()=>{navigation.setActivePage('orders');navigation.setLiveTarget({page:'orders',id:'new'});setQuick(false);}}>Tạo đơn thủ công</button>}{access.can('promotions')&&<button className="nav-item" onClick={()=>{navigation.setLiveTarget({page:'promotions',id:'new'});navigation.setActivePage('promotions');setQuick(false);}}>Mã ưu đãi</button>}{access.can('campaigns')&&<button className="nav-item" onClick={()=>{navigation.setActivePage('app_storefront');navigation.setLiveTarget({page:'app_storefront',id:'new'});setQuick(false);}}>Thông báo trong app</button>}</div>}</div><button className="icon-btn" title="Hộp thư quản trị" aria-label="Thông báo hệ thống" onClick={()=>setInbox(true)}><Bell size={17}/></button>{inbox&&<Inbox token={token} close={()=>setInbox(false)}/>}</>}</>;}
