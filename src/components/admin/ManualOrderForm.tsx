import { useCallback, useState } from 'react';
import { getProducts, getAvailability } from '../../api/catalog';
import type { CatalogProduct } from '../../api/catalog';
import { platformGet, platformSave } from '../../api/adminPlatform';
import type { Customer, Page } from '../../api/adminPlatform';
import type { BackendOrder } from '../../api/adminOrders';
import { ResourceError } from './AdminPage';
import { useAdminResource } from '../../hooks/useAdminResource';
import { useAdminMutation } from '../../hooks/useAdminMutation';
import { useCreationRequest } from '../../hooks/useCreationRequest';
import { CreationStatus } from '../../components/admin/CreationStatus';
import { formatVND } from '../../utils/format';

type Line = { product: CatalogProduct; size: string; color: string; quantity: number };
type Draft = { customerId: string; shippingType: string; couponCode: string | null; lines: { productId: string; size: string; color: string; quantity: number }[] };
type Delivery = { recipientName: string; phone: string; addressLine: string; note: string };
interface Quote { pricing: { subtotal: number; shippingFee: number; discount: number; total: number; quoteFingerprint: string }; lines: { title: string; size: string; color: string; quantity: number; unitPrice: number }[] }

function CustomerSearch({ token, choose }: { token: string; choose: (customer: Customer) => void }) {
  const [query, setQuery] = useState(''), [keyword, setKeyword] = useState(''), [page, setPage] = useState(0);
  const load = useCallback((signal: AbortSignal) => platformGet<Page<Customer>>(token, `/admin/customers?page=${page}&size=20&keyword=${encodeURIComponent(keyword)}`, signal), [token, page, keyword]);
  const { result, reload } = useAdminResource(load);
  return <section><h3>1. Chọn tài khoản khách hàng</h3><div className="admin-inline"><input className="input" aria-label="Tìm khách đặt đơn" value={query} onChange={e => setQuery(e.target.value)} placeholder="Tên hoặc email" /><button type="button" className="btn btn-secondary" onClick={() => { setPage(0); setKeyword(query); }}>Tìm khách</button></div>
    {result.state === 'loading' ? <p role="status">Đang tải khách…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><div className="admin-list">{result.data.content.map(customer => <button type="button" className="btn btn-secondary" key={customer.id} disabled={!customer.enabled} onClick={() => choose(customer)}>{customer.full_name} · {customer.email}{!customer.enabled && ' · Đã khóa'}</button>)}</div><div className="admin-inline"><button type="button" className="btn btn-secondary" disabled={!page} onClick={() => setPage(page - 1)}>Khách trước</button><span>Trang {page + 1}/{Math.max(1, result.data.totalPages)}</span><button type="button" className="btn btn-secondary" disabled={page + 1 >= result.data.totalPages} onClick={() => setPage(page + 1)}>Khách sau</button></div></>}
  </section>;
}

function ProductSearch({ add }: { add: (product: CatalogProduct) => void }) {
  const [query, setQuery] = useState(''), [keyword, setKeyword] = useState(''), [page, setPage] = useState(0);
  const load = useCallback((signal: AbortSignal) => getProducts({ page, size: 20, keyword }, signal), [page, keyword]);
  const { result, reload } = useAdminResource(load);
  return <section><h3>2. Thêm sản phẩm đang mở bán</h3><div className="admin-inline"><input className="input" aria-label="Tìm sản phẩm đặt đơn" placeholder="Tên sản phẩm" value={query} onChange={e => setQuery(e.target.value)} /><button type="button" className="btn btn-secondary" onClick={() => { setPage(0); setKeyword(query); }}>Tìm hàng</button></div>
    {result.state === 'loading' ? <p>Đang tải catalog…</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <><div className="admin-list">{result.data.content.map(product => <button className="btn btn-secondary" type="button" key={product.id} onClick={() => add(product)}>{product.title} · {formatVND(product.price)}</button>)}</div><div className="admin-inline"><button type="button" className="btn btn-secondary" disabled={!page} onClick={() => setPage(page - 1)}>Hàng trước</button><span>Trang {page + 1}/{Math.max(1, result.data.totalPages)}</span><button type="button" className="btn btn-secondary" disabled={page + 1 >= result.data.totalPages} onClick={() => setPage(page + 1)}>Hàng sau</button></div></>}
  </section>;
}

function Availability({ line }: { line: Line }) {
  const load = useCallback((signal: AbortSignal) => getAvailability(line.product.id, line.size, line.color, signal), [line.product.id, line.size, line.color]);
  const { result, reload } = useAdminResource(load);
  return result.state === 'ready' ? <p>Khả dụng hiện tại: {result.data.available}</p> : result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : <p>Đang kiểm tra tồn…</p>;
}

export function ManualOrderForm({ token, done, lock }: { token: string; done: (id: string) => void; lock: (busy: boolean) => void }) {
  const [customer, setCustomer] = useState<Customer | null>(null), [lines, setLines] = useState<Line[]>([]);
  const [review, setReview] = useState<{ draft: Draft; delivery: Delivery; quote: Quote } | null>(null);
  const action = useAdminMutation(lock), creation = useCreationRequest(token, 'manual-order');
  function prepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!customer || !lines.length) { action.setError('Cần chọn khách hàng và ít nhất một sản phẩm.'); return; }
    const data = new FormData(event.currentTarget), text = (name: string) => String(data.get(name) ?? '').trim();
    const draft: Draft = { customerId: customer.id, shippingType: text('shipping'), couponCode: text('coupon') || null, lines: lines.map(line => ({ productId: line.product.id, size: line.size, color: line.color, quantity: line.quantity })) };
    const delivery: Delivery = { recipientName: text('recipient'), phone: text('phone'), addressLine: text('address'), note: text('note') };
    void action.run(signal => platformSave<Quote>(token, '/admin/orders/quote', 'POST', draft, signal), quote => setReview({ draft, delivery, quote }));
  }
  function place() {
    if (!review) return;
    void action.run(signal => platformSave<BackendOrder>(token, '/admin/orders', 'POST', { draft: review.draft, ...review.delivery, quoteFingerprint: review.quote.pricing.quoteFingerprint }, signal, creation.key()), order => { creation.complete(); done(order.id); });
  }
  return <div className="admin-form"><CreationStatus request={creation} done={() => done('')} />{action.error && <p role="alert" className="return-error">{action.error}</p>}
    <fieldset disabled={action.busy || creation.blocked}>
      {review && <section className="return-callout"><h3>Xác nhận đơn COD</h3><p>{customer?.full_name} · {review.delivery.recipientName} · {review.delivery.phone}</p><p>{review.delivery.addressLine}</p><ul>{review.quote.lines.map((line, index) => <li key={index}>{line.title} · {line.size}/{line.color} ×{line.quantity} · {formatVND(line.unitPrice)}</li>)}</ul><p>Tiền hàng: {formatVND(review.quote.pricing.subtotal)}</p><p>Vận chuyển: {formatVND(review.quote.pricing.shippingFee)} · Giảm: {formatVND(review.quote.pricing.discount)}</p><p><strong>Tổng COD: {formatVND(review.quote.pricing.total)}</strong></p><p>Đơn sẽ chờ hệ thống giữ hàng và xác nhận tồn kho.</p><button type="button" className="btn btn-primary" onClick={place}>Xác nhận tạo đơn COD</button><button type="button" className="btn btn-secondary" onClick={() => setReview(null)}>Sửa và lấy lại báo giá</button></section>}<form style={{ display: review ? 'none' : undefined }} className="admin-form" onSubmit={prepare}>
        <CustomerSearch token={token} choose={setCustomer} />{customer && <p role="status">Khách đã chọn: {customer.full_name} · {customer.email}</p>}
        <ProductSearch add={product => { if (lines.length >= 50) { action.setError('Tối đa 50 dòng sản phẩm.'); return; } setLines(rows => [...rows, { product, size: product.availableSizes[0] ?? '', color: product.colorNames[0] ?? '', quantity: 1 }]); }} />
        {lines.map((line, index) => <div key={index} className="return-callout admin-form"><strong>{line.product.title}</strong><div className="admin-grid"><label className="form-field">Size dòng {index + 1}<select className="select" value={line.size} onChange={e => setLines(rows => rows.map((row, i) => i === index ? { ...row, size: e.target.value } : row))}>{line.product.availableSizes.map(size => <option key={size}>{size}</option>)}</select></label><label className="form-field">Màu dòng {index + 1}<select className="select" value={line.color} onChange={e => setLines(rows => rows.map((row, i) => i === index ? { ...row, color: e.target.value } : row))}>{line.product.colorNames.map(color => <option key={color}>{color}</option>)}</select></label><label className="form-field">Số lượng dòng {index + 1}<input className="input" type="number" min={1} max={99} required value={line.quantity} onChange={e => setLines(rows => rows.map((row, i) => i === index ? { ...row, quantity: Number(e.target.value) } : row))} /></label></div><Availability line={line} /><button type="button" className="btn btn-secondary" onClick={() => setLines(rows => rows.filter((_, i) => i !== index))}>Bỏ dòng {index + 1}</button></div>)}
        <h3>3. Giao hàng và báo giá</h3><label className="form-field">Người nhận<input key={customer?.id + ':name'} className="input" name="recipient" defaultValue={customer?.full_name} required maxLength={100} /></label><label className="form-field">Điện thoại nhận hàng<input key={customer?.id + ':phone'} className="input" name="phone" defaultValue={customer?.phone ?? ''} required maxLength={20} pattern={String.raw`[0-9+ .\(\)\-]{8,20}`} /></label><label className="form-field">Địa chỉ nhận hàng<textarea className="textarea" name="address" required maxLength={300} /></label><label className="form-field">Giao hàng<select className="select" name="shipping"><option value="STANDARD">Tiêu chuẩn</option><option value="EXPRESS">Nhanh</option><option value="STORE_PICKUP">Nhận tại cửa hàng</option></select></label><label className="form-field">Mã ưu đãi<input className="input" name="coupon" maxLength={32} /></label><label className="form-field">Ghi chú nội bộ<textarea className="textarea" name="note" maxLength={3000} /></label><button className="btn btn-primary" disabled={!customer || !lines.length}>Lấy báo giá để kiểm tra</button>
      </form>
    </fieldset>
  </div>;
}
