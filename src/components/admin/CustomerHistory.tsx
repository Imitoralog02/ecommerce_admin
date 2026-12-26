import type { ReportDataScope } from './ReportScopeSelect';
import { useCallback,useState } from 'react';
import { searchAdminOrders } from '../../api/adminOrders';
import { useAdminResource } from '../../hooks/useAdminResource';
import { useLiveNavigation } from '../../hooks/useLiveNavigation';
import { ResourceError } from './AdminPage';
import { Pagination,RecordId } from './WorkspaceUi';
import { Badge } from '../ui/Badge';
import { formatDateTime,formatVND } from '../../utils/format';

export function CustomerHistory({token,id,dataScope='BUSINESS'}:{token:string;id:string;dataScope?:ReportDataScope}) {
  const [page,setPage]=useState(0),navigation=useLiveNavigation();
  const load=useCallback((signal:AbortSignal)=>searchAdminOrders(token,{page,keyword:'',status:'',customerId:id,dataScope},signal),[token,id,page,dataScope]);
  const {result,reload}=useAdminResource(load);
  return <section className="workspace-detail-section"><h3>Lịch sử mua hàng</h3>{result.state==='loading'?<p role="status">Đang tải đơn của khách…</p>:result.state==='error'?<ResourceError error={result.error} reload={reload}/>:<><div className="table-wrap"><table className="data-table"><thead><tr><th>Đơn hàng</th><th className="numeric">Tổng tiền</th><th>Trạng thái</th><th/></tr></thead><tbody>{result.data.content.map(({order})=><tr key={order.id}><td><RecordId value={order.id}/><div className="workspace-secondary">{formatDateTime(order.createdAt)}</div></td><td className="numeric">{formatVND(order.total)}</td><td><Badge>{order.status}</Badge></td><td>{navigation&&<button className="btn btn-ghost" onClick={()=>{navigation.setSelectedOrderId(order.id);navigation.setActivePage('orders');}}>Chi tiết đơn</button>}</td></tr>)}</tbody></table></div>{!result.data.totalElements&&<p>Khách hàng chưa có đơn.</p>}<Pagination page={page} totalPages={result.data.totalPages} onChange={setPage} summary={`${result.data.totalElements} đơn của khách hàng này`}/></>}</section>;
}
