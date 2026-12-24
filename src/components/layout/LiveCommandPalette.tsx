import { useCallback,useState } from 'react';
import { useAdmin } from '../../context/adminStore';
import { useAdminAccess } from '../../auth/AdminAccessContext';
import { canOpenPage } from '../../auth/adminPermissions';
import type { NavPageId } from '../../types/ecommerce';
import { useAdminSession } from '../../hooks/useAdminSession';
import { useAdminResource } from '../../hooks/useAdminResource';
import { searchAdminOrders } from '../../api/adminOrders';
import { listManagedProducts } from '../../api/adminManagement';
import { platformGet } from '../../api/adminPlatform';
import type { Customer,Page } from '../../api/adminPlatform';
import { Modal } from '../ui/Modal';
import { SearchField } from '../admin/WorkspaceUi';
import { matchesSearch } from '../../utils/search';
import { formatVND } from '../../utils/format';

const pages:[NavPageId,string][]=[['overview','Tổng quan'],['orders','Đơn hàng'],['returns','Đổi trả'],['products','Sản phẩm'],['inventory','Kho hàng'],['categories','Danh mục'],['customers','Khách hàng'],['promotions','Khuyến mãi'],['app_storefront','Nội dung app & Thông báo'],['reviews_support','Đánh giá & CSKH'],['analytics','Phân tích'],['settings','Cài đặt']];
function SearchResults({token,keyword,close}:{token:string;keyword:string;close:()=>void}) {
  const access=useAdminAccess(),navigation=useAdmin();
  const load=useCallback(async(signal:AbortSignal)=>{
    const results=await Promise.allSettled([
      access.can('ordersRead')?searchAdminOrders(token,{page:0,size:5,keyword,status:''},signal):Promise.resolve(null),
      access.can('products')?listManagedProducts(token,signal):Promise.resolve(null),
      access.can('customersRead')?platformGet<{customers:Page<Customer>}>(token,`/admin/customers/directory?${new URLSearchParams({keyword,size:'5'})}`,signal):Promise.resolve(null),
    ]);
    return {orders:results[0],products:results[1],customers:results[2]};
  },[token,keyword,access]);
  const {result,reload}=useAdminResource(load);
  return result.state==='loading'?<p role="status">Đang tìm trên toàn bộ dữ liệu…</p>:result.state==='error'?<button className="btn btn-secondary" onClick={reload}>Thử lại tìm kiếm</button>:<div className="admin-list">{Object.entries(result.data).filter(([,value])=>value.status==='rejected').map(([key])=><p role="alert" key={key}>Chưa tải được {key==='orders'?'đơn hàng':key==='products'?'sản phẩm':'khách hàng'}. <button className="workspace-text-button" onClick={reload}>Thử lại</button></p>)}
    {result.data.orders.status==='fulfilled'&&result.data.orders.value&&<section><h3>Đơn hàng ({result.data.orders.value.totalElements})</h3>{result.data.orders.value.content.map(({order})=><button className="live-search-result" key={order.id} onClick={()=>{navigation.setSelectedOrderId(order.id);navigation.setActivePage('orders');close();}}><strong>{order.recipientName}</strong><span>{order.id} · {formatVND(order.total)} · {order.status}</span></button>)}{!result.data.orders.value.totalElements&&<p>Không có đơn khớp.</p>}</section>}
    {result.data.products.status==='fulfilled'&&result.data.products.value&&<section><h3>Sản phẩm</h3>{result.data.products.value.filter(product=>matchesSearch(keyword,product.title,product.pieceNumber,product.brand,product.category)).slice(0,5).map(product=><button className="live-search-result" key={product.id} onClick={()=>{navigation.setLiveTarget({page:'products',id:product.id});navigation.setActivePage('products');close();}}><strong>{product.title}</strong><span>{product.pieceNumber} · {formatVND(product.price)}</span></button>)}</section>}
    {result.data.customers.status==='fulfilled'&&result.data.customers.value&&<section><h3>Khách hàng ({result.data.customers.value.customers.totalElements})</h3>{result.data.customers.value.customers.content.map(customer=><button className="live-search-result" key={customer.id} onClick={()=>{navigation.setLiveTarget({page:'customers',id:customer.id});navigation.setActivePage('customers');close();}}><strong>{customer.full_name}</strong><span>{customer.email} · {customer.phone||'Chưa có điện thoại'}</span></button>)}{!result.data.customers.value.customers.totalElements&&<p>Không có khách hàng khớp.</p>}</section>}
  </div>;
}
function Palette({token,close}:{token:string;close:()=>void}) {
  const [query,setQuery]=useState(''),[keyword,setKeyword]=useState('');const access=useAdminAccess(),navigation=useAdmin();
  return <Modal open onClose={close} title="Tìm kiếm & điều hướng" large><form className="workspace-filters" onSubmit={event=>{event.preventDefault();if(query.trim().length>=2)setKeyword(query.trim());}}><SearchField label="Tìm toàn bộ đơn, sản phẩm, khách hàng" placeholder="Nhập ít nhất 2 ký tự rồi Enter…" value={query} onChange={setQuery}/><button className="btn btn-primary" disabled={query.trim().length<2}>Tìm dữ liệu</button></form><div className="live-search-pages">{pages.filter(([page,label])=>canOpenPage(access.scope,page)&&matchesSearch(query,label)).map(([page,label])=><button className="btn btn-secondary btn-sm" key={page} onClick={()=>{navigation.setActivePage(page);close();}}>{label}</button>)}</div>{keyword&&<SearchResults key={keyword} token={token} keyword={keyword} close={close}/>}</Modal>;
}
export function LiveCommandPalette(){const {commandOpen,setCommandOpen}=useAdmin(),token=useAdminSession();return commandOpen&&token?<Palette token={token} close={()=>setCommandOpen(false)}/>:null;}
