import { ReportScopeSelect } from '../components/admin/ReportScopeSelect';
import type { ReportDataScope } from '../components/admin/ReportScopeSelect';
import { useCallback, useState } from 'react';
import { AdminSignIn } from '../components/admin/AdminPage';
import { logoutAdmin } from '../api/adminSession';
import { listAdminReturns } from '../api/adminReturns';
import { useAdminSession } from '../hooks/useAdminSession';
import { useAdminResource } from '../hooks/useAdminResource';
import { formatDateTime } from '../utils/format';
import { ReturnBadge, ReturnCaseDetail, ReturnError } from '../components/returns/ReturnCaseDetail';
import './LiveReturnsPage.css';

function ReturnList({ token, page, onSelect, onPage, dataScope }: { dataScope:ReportDataScope; token: string; page: number; onSelect: (id: string) => void; onPage: (page: number) => void }) {
  const load = useCallback((signal: AbortSignal) => listAdminReturns(token, page, signal,dataScope), [token, page,dataScope]);
  const { result, reload } = useAdminResource(load);
  if (result.state === 'loading') return <div className="card return-card" role="status">Đang tải yêu cầu đổi trả…</div>;
  if (result.state === 'error') return <ReturnError error={result.error} retry={reload} />;
  const data = result.data;
  return <>
    <div className="card"><div className="table-wrap"><table className="data-table return-table"><thead><tr>
      <th>Yêu cầu / Đơn hàng</th><th>Sản phẩm</th><th>Phương án</th><th>Trạng thái</th><th>Ngày tạo</th><th>Chi tiết</th>
    </tr></thead><tbody>
      {data.content.map(request => <tr key={request.id}>
        <td><button type="button" className="btn btn-ghost btn-xs" onClick={() => onSelect(request.id)} title={request.id}>{request.id.slice(0, 12)}…</button><div className="return-muted" title={request.orderId}>Đơn {request.orderId.slice(0, 12)}…</div></td>
        <td>{request.items.map(item => <div key={JSON.stringify([item.productId, item.selectedSize, item.selectedColor])}>{item.title}<div className="return-muted">{item.selectedSize} · {item.selectedColor} ×{item.quantity}{item.targetSize ? ` → ${item.targetSize}` : ''}</div></div>)}</td>
        <td>{request.solution === 'REFUND' ? 'Hoàn tiền' : 'Đổi size'}</td><td><ReturnBadge status={request.status} /></td><td>{formatDateTime(request.createdAt)}</td>
        <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelect(request.id)}>Xem yêu cầu</button></td>
      </tr>)}
      {data.content.length === 0 && <tr><td colSpan={6} className="return-empty">Chưa có yêu cầu đổi trả.</td></tr>}
    </tbody></table></div></div>
    <div className="return-pagination"><span>{data.totalElements} yêu cầu</span><div><button type="button" className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => onPage(page - 1)}>Trang trước</button><span>Trang {page + 1} / {Math.max(1, data.totalPages)}</span><button type="button" className="btn btn-secondary btn-sm" disabled={page + 1 >= data.totalPages} onClick={() => onPage(page + 1)}>Trang sau</button></div></div>
  </>;
}
function AuthenticatedReturns({ token }: { token: string }) {
  const [page, setPage] = useState(0);
  const [dataScope,setDataScope]=useState<ReportDataScope>('BUSINESS');
  const [revision, setRevision] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return <>
    <ReportScopeSelect value={dataScope} onChange={value=>{setDataScope(value);setPage(0);setSelectedId(null);}}/>
    <div className="return-toolbar"><p>Yêu cầu thật từ app NÉORA, mới nhất trước.</p><button type="button" className="btn btn-secondary" onClick={() => setRevision(value => value + 1)}>Làm mới danh sách</button></div>
    <ReturnList dataScope={dataScope} key={`${page}:${revision}`} token={token} page={page} onPage={setPage} onSelect={setSelectedId} />
    {selectedId && <ReturnCaseDetail key={selectedId} token={token} id={selectedId} onClose={() => setSelectedId(null)} onChanged={() => setRevision(value => value + 1)} />}
  </>;
}

export function LiveReturnsPage() {
  const token = useAdminSession();
  return <div className="returns-page">
    <div className="page-header"><div><h1 className="page-title">Đổi trả & Hoàn tiền</h1><p className="page-desc">Duyệt yêu cầu, kiểm tra minh chứng và theo dõi từng bước xử lý.</p></div>{token && <button type="button" className="btn btn-secondary" onClick={() => { void logoutAdmin(token); }}>Đăng xuất quản trị</button>}</div>
    {token ? <AuthenticatedReturns key={token} token={token} /> : <AdminSignIn />}
  </div>;
}
