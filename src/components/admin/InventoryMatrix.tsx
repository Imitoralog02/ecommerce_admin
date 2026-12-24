import { useCallback, useState } from 'react';
import { getInventoryOverview } from '../../api/adminWorkspace';
import { useAdminResource } from '../../hooks/useAdminResource';
import { ResourceError } from './AdminPage';
import { EmptyResults, Pagination, SearchField, WorkspaceMetrics } from './WorkspaceUi';
import { ExportButton, LiveTabs } from './LiveTools';
import { ProductImage } from './ProductImage';
import { Badge } from '../ui/Badge';
import { collectExport } from '../../utils/pagedExport';

export function InventoryMatrix({ token }: { token: string }) {
  const [query,setQuery] = useState(''), [keyword,setKeyword] = useState(''), [page,setPage] = useState(0);
  const [stockFilter,setStockFilter] = useState<'ALL'|'LOW'|'EMPTY'>('ALL');
  const load = useCallback((signal:AbortSignal) => getInventoryOverview(token,{page,keyword,stockFilter},signal),[token,page,keyword,stockFilter]);
  const {result,reload}=useAdminResource(load);
  const reset=()=>{setQuery('');setKeyword('');setPage(0);setStockFilter('ALL');};
  return <section className="card workspace-section"><div className="workspace-section-heading"><div><h2>Phân bổ tồn kho</h2><p>Tổng khả dụng và số lượng tại từng kho. Hàng đang giữ cho đơn được tách riêng.</p></div><div className="admin-inline"><button className="btn btn-secondary" onClick={reload}>Tải lại</button>{result.state==='ready'&&<ExportButton filename="phan-bo-ton-kho.csv" headers={['Mã sản phẩm','Tên sản phẩm','Khả dụng','Đang giữ','Biến thể',...result.data.warehouses.map(row=>row.name)]} load={async signal=>{
    const warehouses=result.data.warehouses;
    const rows=await collectExport(async(current,abort)=>(await getInventoryOverview(token,{page:current,keyword,stockFilter,size:100},abort)).page,row=>row.id,signal);
    return rows.map(row=>[row.piece_number,row.title,row.available,row.held,row.variant_count,...warehouses.map(warehouse=>row.warehouses[warehouse.id]??0)]);
  }} />}</div></div>
    <LiveTabs label="Lọc tồn kho" value={stockFilter} onChange={value=>{setStockFilter(value);setPage(0);}} options={[{value:'ALL',label:'Tất cả sản phẩm'},{value:'LOW',label:result.state==='ready'?`Sắp hết (≤ ${result.data.lowStockThreshold})`:'Sắp hết hàng'},{value:'EMPTY',label:'Hết hàng'}]} />
    <form className="workspace-filters" onSubmit={event=>{event.preventDefault();setPage(0);setKeyword(query.trim());}}><SearchField label="Tìm tồn kho toàn bộ sản phẩm" placeholder="Tên, mã sản phẩm hoặc thương hiệu…" value={query} onChange={setQuery} /><button className="btn btn-primary">Tìm toàn bộ kho</button>{(keyword||query||stockFilter!=='ALL')&&<button type="button" className="btn btn-ghost" onClick={reset}>Xóa bộ lọc</button>}</form>
    {result.state==='loading'?<p className="admin-card" role="status">Đang tải phân bổ tồn kho…</p>:result.state==='error'?<ResourceError error={result.error} reload={reload} />:<>
      <WorkspaceMetrics items={[{label:'Sản phẩm khớp bộ lọc',value:result.data.summary.products,hint:'Toàn bộ dữ liệu'},{label:'Tổng khả dụng',value:result.data.summary.available,hint:'Có thể bán',tone:'success'},{label:'Đang giữ cho đơn',value:result.data.summary.held,hint:'Chưa tính vào khả dụng',tone:'warning'},{label:'Sản phẩm hết hàng',value:result.data.summary.empty,hint:'Trong kết quả đã lọc',tone:'danger'}]} />
      <div className="table-wrap workspace-table-scroll" tabIndex={0} aria-label="Bảng phân bổ tồn kho"><table className="data-table"><thead><tr><th>Sản phẩm</th>{result.data.warehouses.map(row=><th className="numeric" key={row.id}>{row.name}{!row.active&&<div className="workspace-secondary">Ngừng hoạt động</div>}</th>)}<th className="numeric">Tổng khả dụng</th><th className="numeric">Đang giữ</th><th>Cảnh báo</th></tr></thead><tbody>{result.data.page.content.map(row=><tr key={row.id}><td><div className="workspace-identity"><ProductImage path={row.image_path} title={row.title} /><div><strong>{row.title}</strong><div className="workspace-secondary">{row.piece_number} · {row.variant_count} biến thể</div></div></div></td>{result.data.warehouses.map(warehouse=><td className="numeric" key={warehouse.id}>{row.warehouses[warehouse.id]??0}</td>)}<td className="numeric"><strong>{row.available}</strong></td><td className="numeric">{row.held}</td><td><Badge dot tone={row.available===0?'danger':row.available<=result.data.lowStockThreshold?'warning':'success'}>{row.available===0?'Hết hàng':row.available<=result.data.lowStockThreshold?'Sắp hết':'Đủ hàng'}</Badge></td></tr>)}</tbody></table></div>
      {!result.data.page.content.length&&<EmptyResults description="Không có sản phẩm khớp bộ lọc tồn kho." reset={reset} />}<Pagination page={page} totalPages={result.data.page.totalPages} onChange={setPage} summary={`${result.data.summary.products} sản phẩm · Bộ lọc áp dụng toàn bộ dữ liệu`} />
    </>}
  </section>;
}

