import { ReportScopeSelect } from '../components/admin/ReportScopeSelect';
import type { ReportDataScope } from '../components/admin/ReportScopeSelect';
import { useCallback, useState } from 'react';
import { RefreshCw, UserRound } from 'lucide-react';
import { platformGet, platformSave } from '../api/adminPlatform';
import type { Customer, Page } from '../api/adminPlatform';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { ConfirmAction, RecordForm } from '../components/admin/PlatformControls';
import { EmptyResults, Pagination, RecordId, SearchField, WorkspaceMetrics } from '../components/admin/WorkspaceUi';
import { Badge } from '../components/ui/Badge';
import { Drawer } from '../components/ui/Drawer';
import { formText } from '../utils/platformForms';
import { useAdminResource } from '../hooks/useAdminResource';
import { getCustomerOrderSummaries } from '../api/adminWorkspace';
import { CustomerHistory } from '../components/admin/CustomerHistory';
import { CustomerMembership } from '../components/admin/CustomerMembership';
import { ExportButton, LiveTabs } from '../components/admin/LiveTools';
import { collectExport } from '../utils/pagedExport';
import { formatDateTime, formatVND } from '../utils/format';
import { useLiveNavigation } from '../hooks/useLiveNavigation';

interface Directory { customers: Page<Customer>; summary: { total:number;active:number;blocked:number;fresh:number;vip:number };searchScope:'ALL' }

function Customers({ token }: { token: string }) {
  const navigation=useLiveNavigation();
  const target=navigation?.liveTarget?.page==='customers'?navigation.liveTarget.id:'';
  const [page, setPage] = useState(0), [query, setQuery] = useState(target), [keyword, setKeyword] = useState(target), [localSelected, setLocalSelected] = useState<Customer | null>(null);
  const [dataScope,setDataScope]=useState<ReportDataScope>('BUSINESS');
  const [group,setGroup]=useState('ALL');
  const load = useCallback(async (signal: AbortSignal) => {
    const [customers, access] = await Promise.all([
      platformGet<Directory>(token, `/admin/customers/directory?${new URLSearchParams({page:String(page),size:'20',keyword,group,dataScope})}`, signal),
      platformGet<{ id: string; scope: string }>(token, '/admin/access', signal),
    ]);
    if(customers.searchScope!=='ALL')throw new Error('Cần cập nhật dịch vụ tài khoản để tìm trên toàn bộ khách hàng.');
    const summaries=await getCustomerOrderSummaries(token,customers.customers.content.map(row=>row.id),signal,dataScope).then(rows=>({rows,error:''})).catch(failure=>({rows:[],error:failure instanceof Error?failure.message:'Chưa đọc được lịch sử đơn.'}));
    return { ...customers, access, summaries };
  }, [token, page, keyword,group,dataScope]);
  const { result, reload } = useAdminResource(load);
  const selected=localSelected??(target&&result.state==='ready'?result.data.customers.content.find(row=>row.id===target)??null:null);
  const setSelected=(row:Customer|null)=>{setLocalSelected(row);navigation?.setLiveTarget(null);};
  const reset = () => { setPage(0); setQuery(''); setKeyword('');setGroup('ALL'); };
  return <>
    <ReportScopeSelect value={dataScope} onChange={value=>{setDataScope(value);setPage(0);setSelected(null);}}/>
    {result.state === 'ready' && <WorkspaceMetrics items={[
      { label: keyword ? 'Kết quả tìm kiếm' : 'Tổng khách hàng', value: result.data.summary.total, hint: keyword ? `Theo từ khóa “${keyword}”` : 'Tài khoản đã đăng ký' },
      { label: 'Đang hoạt động', value: result.data.summary.active, hint: 'Toàn bộ kết quả tìm kiếm', tone: 'success' },
      { label: 'Thành viên VIP', value: result.data.summary.vip, hint: 'Hạng do quản trị phân loại',tone:'warning' },
      { label: 'Mới trong 30 ngày', value: result.data.summary.fresh, hint: 'Theo ngày đăng ký' },
    ]} />}
    <section className="card workspace-section"><div className="workspace-section-heading"><div><h2>Danh sách khách hàng</h2><p>Thông tin liên hệ, trạng thái tài khoản và ghi chú chăm sóc.</p></div><button type="button" className="btn btn-secondary" onClick={reload}><RefreshCw size={16} aria-hidden="true" />Tải lại</button></div>
      <LiveTabs label="Nhóm khách hàng" value={group} onChange={value=>{setGroup(value);setPage(0);}} options={[{value:'ALL',label:'Tất cả',count:result.state==='ready'?result.data.summary.total:undefined},{value:'NEW',label:'Mới trong 30 ngày'},{value:'VIP',label:'VIP'},{value:'ACTIVE',label:'Đang hoạt động'},{value:'BLOCKED',label:'Đã khóa'}]} />
      <form className="workspace-filters" onSubmit={event => { event.preventDefault(); setPage(0); setKeyword(query.trim()); }}><SearchField label="Tìm khách hàng" placeholder="Tên, email, số điện thoại hoặc mã khách…" value={query} onChange={setQuery} /><button className="btn btn-primary">Tìm khách hàng</button>{(query || keyword||group!=='ALL') && <button className="btn btn-ghost" type="button" onClick={reset}>Xóa bộ lọc</button>}<ExportButton filename="khach-hang.csv" headers={['Mã khách hàng','Họ tên','Email','Điện thoại','Hạng','Điểm','Trạng thái','Ghi chú']} load={async signal=>(await collectExport(async(current,abort)=>(await platformGet<Directory>(token,`/admin/customers/directory?${new URLSearchParams({page:String(current),size:'100',keyword,group,dataScope})}`,abort)).customers,row=>row.id,signal)).map(row=>[row.id,row.full_name,row.email,row.phone??'',row.tier??'NEW',row.points??0,row.enabled?'Hoạt động':'Đã khóa',row.note])} /></form>
      {result.state === 'loading' ? <p className="admin-card" role="status">Đang tải khách hàng…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <>
        {result.data.summaries.error&&<p role="status" className="workspace-scope">Chưa đọc được thống kê đơn: {result.data.summaries.error}</p>}<div className="table-wrap workspace-table-scroll" tabIndex={0} aria-label="Bảng khách hàng"><table className="data-table workspace-customers-table"><thead><tr><th>Khách hàng</th><th>Thông tin liên hệ</th><th>Thành viên</th><th className="numeric">Đơn hàng / COD đã thu</th><th>Trạng thái tài khoản</th><th>Chi tiết</th></tr></thead><tbody>{result.data.customers.content.map(row => <tr key={row.id}><td><div className="workspace-identity"><span className="workspace-avatar"><UserRound size={21} aria-hidden="true" /></span><div><strong>{row.full_name}</strong><RecordId value={row.id} /></div></div></td><td><div>{row.email}</div><div className="workspace-secondary">{row.phone || 'Chưa có số điện thoại'}</div></td><td><Badge tone={row.tier==='VIP'?'warning':'info'}>{row.tier??'NEW'}</Badge><div className="workspace-secondary">{row.points??0} điểm</div></td><td className="numeric">{(()=>{const summary=result.data.summaries.rows.find(item=>item.user_id===row.id);return summary?<><strong>{summary.order_count} đơn</strong><div>{formatVND(summary.collected)}</div><div className="workspace-secondary">Đã giao: {formatVND(summary.delivered_value)}</div></>:'—';})()}</td><td><Badge tone={row.enabled ? 'success' : 'danger'} dot>{row.enabled ? 'Hoạt động' : 'Đã khóa'}</Badge></td><td><button className="btn btn-secondary" onClick={() => setSelected(row)}>Xem {row.full_name}</button></td></tr>)}</tbody></table></div>
        {!result.data.customers.content.length && <EmptyResults description="Không có khách hàng phù hợp với từ khóa. Thử tìm theo tên hoặc email khác." reset={keyword ? reset : undefined} />}
        <Pagination page={page} totalPages={result.data.customers.totalPages} onChange={setPage} summary={`${result.data.customers.totalElements} tài khoản khách hàng${keyword ? ` · Từ khóa: ${keyword}` : ''}`} />
        {selected && <Drawer open onClose={() => setSelected(null)} title="Hồ sơ khách hàng" subtitle={selected.full_name}>
          <div className="workspace-detail-summary"><span className="workspace-avatar"><UserRound size={24} aria-hidden="true" /></span><strong>{selected.full_name}</strong><Badge tone={selected.enabled ? 'success' : 'danger'} dot>{selected.enabled ? 'Hoạt động' : 'Đã khóa'}</Badge></div>
          <section className="workspace-detail-section"><h3>Thông tin liên hệ</h3><dl className="return-metadata"><div><dt>Email</dt><dd>{selected.email}</dd></div><div><dt>Số điện thoại</dt><dd>{selected.phone || 'Chưa có'}</dd></div><div><dt>Ngày đăng ký</dt><dd>{selected.created_at?formatDateTime(selected.created_at):'Chưa có thông tin'}</dd></div><div><dt>Mã khách hàng</dt><dd><RecordId value={selected.id} /></dd></div></dl></section>
          <CustomerMembership token={token} id={selected.id} owner={result.data.access.scope==='OWNER'} changed={reload}/><CustomerHistory key={dataScope} dataScope={dataScope} token={token} id={selected.id}/><section className="workspace-detail-section"><h3>Hồ sơ & ghi chú nội bộ</h3>{result.data.access.scope === 'OWNER' ? <RecordForm key={selected.id} fields={[{ name: 'fullName', label: 'Họ tên', value: selected.full_name, required: true, max: 100 }, { name: 'phone', label: 'Số điện thoại', value: selected.phone, max: 20 }, { name: 'note', label: 'Ghi chú nội bộ', type: 'textarea', value: selected.note }]} save={(data, signal) => platformSave(token, `/admin/customers/${encodeURIComponent(selected.id)}`, 'PUT', { fullName: formText(data, 'fullName'), phone: formText(data, 'phone'), note: formText(data, 'note') }, signal)} saved={() => { setSelected(null); reload(); }} /> : <p>Ghi chú: {selected.note || 'Chưa có'}. Chỉ chủ quản trị được sửa hồ sơ hoặc khóa tài khoản.</p>}</section>
          {result.data.access.scope === 'OWNER' && <section className="workspace-detail-section"><h3>Quản lý truy cập</h3><ConfirmAction label={selected.enabled ? 'Khóa tài khoản' : 'Mở tài khoản'} explanation="Thay đổi quyền truy cập và thu hồi phiên hiện tại của khách hàng. Lịch sử đơn vẫn được giữ." action={signal => platformSave(token, `/admin/customers/${encodeURIComponent(selected.id)}/enabled`, 'PATCH', { enabled: !selected.enabled }, signal)} done={() => { setSelected(null); reload(); }} danger={selected.enabled} /></section>}
        </Drawer>}
      </>}
    </section>
  </>;
}

export function LiveCustomersPage() {
  return <AdminPage title="Khách hàng" description="Tra cứu tài khoản, kiểm tra thông tin liên hệ và quản lý hồ sơ khách hàng.">{token => <Customers token={token} />}</AdminPage>;
}
