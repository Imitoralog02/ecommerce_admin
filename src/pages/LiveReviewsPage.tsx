import { useCallback, useState } from 'react';
import { API_BASE_URL } from '../api/catalog';
import { adminJson } from '../api/adminHttp';
import { listManagedProducts } from '../api/adminManagement';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { useAdminResource } from '../hooks/useAdminResource';
import { formatDateTime } from '../utils/format';

interface ReviewPage { content: { id: string; buyerLabel: string; verifiedPurchase: boolean; rating: number; comment: string; purchasedSize: string; purchasedColor: string; createdAt: string; imageIds: string[] }[]; totalPages: number; totalElements: number; summary: { count: number; averageRating: number } }
function ReviewResults({ token, id, page, filter, setPage }: { token: string; id: string; page: number; filter: string; setPage: (p: number) => void }) {
  const load = useCallback((signal: AbortSignal) => adminJson<ReviewPage>(token, `/products/${encodeURIComponent(id)}/reviews?page=${page}&size=20&filter=${filter}`, { signal }), [token, id, page, filter]); const { result, reload } = useAdminResource(load);
  if (result.state === 'loading') return <p role="status">Đang tải đánh giá…</p>; if (result.state === 'error') return <ResourceError error={result.error} reload={reload} />;
  return <><div className="admin-toolbar"><p>{result.data.summary.count} đánh giá · Trung bình {result.data.summary.averageRating.toFixed(1)}/5</p><button className="btn btn-secondary" onClick={reload}>Tải lại đánh giá</button></div>{result.data.content.map(r => <article className="card admin-card" key={r.id}><h3>{r.buyerLabel} · {r.rating}/5</h3><p>{r.verifiedPurchase ? 'Đã mua hàng · ' : ''}{r.purchasedSize} / {r.purchasedColor} · {formatDateTime(r.createdAt)}</p><p className="return-preserve-lines">{r.comment}</p><div className="admin-inline">{r.imageIds.map(image => <a key={image} href={`${API_BASE_URL}/reviews/${encodeURIComponent(r.id)}/images/${encodeURIComponent(image)}`} target="_blank" rel="noreferrer"><img className="admin-public-photo" src={`${API_BASE_URL}/reviews/${encodeURIComponent(r.id)}/images/${encodeURIComponent(image)}`} alt="Ảnh công khai trong đánh giá" /></a>)}</div></article>)}{result.data.totalElements === 0 && <p>Chưa có đánh giá phù hợp.</p>}<div className="admin-inline"><button className="btn btn-secondary" disabled={!page} onClick={() => setPage(page - 1)}>Trang trước đánh giá</button><span>Trang {page + 1} / {Math.max(1, result.data.totalPages)}</span><button className="btn btn-secondary" disabled={page + 1 >= result.data.totalPages} onClick={() => setPage(page + 1)}>Trang sau đánh giá</button></div></>;
}
function Reviews({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => listManagedProducts(token, signal), [token]); const { result, reload } = useAdminResource(load);
  const [id, setId] = useState(''), [page, setPage] = useState(0), [filter, setFilter] = useState('ALL');
  if (result.state === 'loading') return <p role="status">Đang tải sản phẩm…</p>; if (result.state === 'error') return <ResourceError error={result.error} reload={reload} />;
  const selected = result.data.find(p => p.id === id) ?? result.data[0];
  return <><p className="return-callout">Đọc đánh giá thật và ảnh đã được người mua đồng ý công khai. Backend chưa có API quản trị để ẩn/xóa/trả lời bài hoặc xử lý ticket hỗ trợ.</p>{selected ? <><div className="admin-inline"><label className="form-field">Sản phẩm xem đánh giá<select className="select" value={selected.id} onChange={e => { setId(e.target.value); setPage(0); }}>{result.data.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label className="form-field">Lọc đánh giá<select className="select" value={filter} onChange={e => { setFilter(e.target.value); setPage(0); }}><option value="ALL">Tất cả</option><option value="WITH_IMAGES">Có ảnh</option><option value="FIVE_STARS">5 sao</option><option value="MEASURED">Có số đo</option></select></label></div><ReviewResults key={`${selected.id}:${filter}:${page}`} token={token} id={selected.id} page={page} filter={filter} setPage={setPage} /></> : <p>Chưa có sản phẩm.</p>}</>;
}
export function LiveReviewsPage() { return <AdminPage title="Đánh giá sản phẩm" description="Xem dữ liệu đánh giá theo sản phẩm từ API thật.">{token => <Reviews token={token} />}</AdminPage>; }
