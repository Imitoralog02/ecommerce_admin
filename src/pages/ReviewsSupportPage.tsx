import { useState } from 'react';
import { Check, EyeOff, MessageSquare, Send, Star } from 'lucide-react';
import { useAdmin } from '../context/adminStore';
import type { ProductReview, SupportTicket } from '../types/ecommerce';
import { Badge } from '../components/ui/Badge';
import { formatDateTime } from '../utils/format';
import { ProductThumb } from '../utils/productArt';

export function ReviewsSupportPage() {
  const {
    reviews,
    tickets,
    updateReviewStatus,
    replyToReview,
    replyToTicket,
    updateTicketStatus,
  } = useAdmin();

  const [subTab, setSubTab] = useState<'reviews' | 'tickets'>('reviews');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeTicketId, setActiveTicketId] = useState<string>(tickets[0]?.id ?? '');
  const [ticketReply, setTicketReply] = useState('');

  const activeTicket: SupportTicket | null =
    tickets.find((t) => t.id === activeTicketId) ?? tickets[0] ?? null;

  const handleReviewReply = (reviewId: string) => {
    const text = (replyDrafts[reviewId] ?? '').trim();
    if (!text) return;
    replyToReview(reviewId, text);
    setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
  };

  const handleTicketSend = () => {
    if (!activeTicket || !ticketReply.trim()) return;
    replyToTicket(activeTicket.id, ticketReply.trim());
    setTicketReply('');
  };

  const statusTone = (status: ProductReview['status']) =>
    status === 'published' ? 'success' : status === 'pending' ? 'warning' : 'neutral';

  const statusLabel = (status: ProductReview['status']) =>
    status === 'published' ? 'Đang hiển thị' : status === 'pending' ? 'Chờ duyệt' : 'Đã ẩn';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Đánh giá sản phẩm & CSKH</h1>
          <p className="page-desc">
            Kiểm duyệt nhận xét từ người mua trên App và xử lý các yêu cầu hỗ trợ / đổi trả.
          </p>
        </div>
      </div>

      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-pill ${subTab === 'reviews' ? 'active' : ''}`}
          onClick={() => setSubTab('reviews')}
        >
          <Star size={15} /> Đánh giá sản phẩm
          <span className="tab-count">{reviews.length}</span>
        </button>
        <button
          type="button"
          className={`tab-pill ${subTab === 'tickets' ? 'active' : ''}`}
          onClick={() => setSubTab('tickets')}
        >
          <MessageSquare size={15} /> Ticket hỗ trợ & Khiếu nại
          <span className="tab-count">{tickets.filter((t) => t.status !== 'resolved').length}</span>
        </button>
      </div>

      {subTab === 'reviews' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {reviews.map((rev) => (
            <div key={rev.id} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <ProductThumb artKey={rev.artKey} size={44} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{rev.productName}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 3, fontSize: 12.5, color: 'var(--text-muted)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>{rev.customerName}</strong>
                      <span>•</span>
                      <span style={{ display: 'inline-flex', gap: 2 }}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={13}
                            fill={s <= rev.rating ? '#F59E0B' : 'transparent'}
                            stroke={s <= rev.rating ? '#F59E0B' : '#CBD5E1'}
                          />
                        ))}
                      </span>
                      <span>•</span>
                      <span>{formatDateTime(rev.createdAt)}</span>
                      {rev.hasMedia && <Badge tone="info">Có ảnh/video</Badge>}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge tone={statusTone(rev.status)} dot>
                    {statusLabel(rev.status)}
                  </Badge>
                  {rev.status !== 'published' && (
                    <button
                      type="button"
                      className="btn btn-success-soft btn-xs"
                      onClick={() => updateReviewStatus(rev.id, 'published')}
                    >
                      <Check size={13} /> Duyệt hiển thị
                    </button>
                  )}
                  {rev.status !== 'hidden' && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-xs"
                      onClick={() => updateReviewStatus(rev.id, 'hidden')}
                    >
                      <EyeOff size={13} /> Ẩn
                    </button>
                  )}
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-primary)' }}>{rev.comment}</p>

              {rev.shopReply ? (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'var(--bg-subtle)',
                    borderLeft: '3px solid var(--brand)',
                    fontSize: 13,
                  }}
                >
                  <div style={{ fontWeight: 700, color: 'var(--brand-text)', marginBottom: 2 }}>
                    Phản hồi của VelaCart Official
                  </div>
                  <div>{rev.shopReply}</div>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    value={replyDrafts[rev.id] ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                    }
                    placeholder="Viết phản hồi chính thức từ Shop..."
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleReviewReply(rev.id)}
                  >
                    <Send size={14} /> Trả lời
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid-main-aside" style={{ alignItems: 'stretch' }}>
          {/* Ticket List */}
          <div className="card" style={{ overflow: 'hidden' }}>
            <div className="card-header">
              <h2 className="card-title">Hộp thư yêu cầu hỗ trợ</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {tickets.map((t) => {
                const isSelected = activeTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTicketId(t.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '14px 16px',
                      border: 'none',
                      borderBottom: '1px solid var(--border-color)',
                      background: isSelected ? 'var(--brand-soft)' : 'transparent',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontWeight: 700, fontSize: 12.5, color: 'var(--brand-text)' }}>
                        {t.code} • {t.topic}
                      </span>
                      <Badge
                        tone={
                          t.status === 'resolved'
                            ? 'success'
                            : t.status === 'in_progress'
                              ? 'info'
                              : 'danger'
                        }
                        dot
                      >
                        {t.status === 'resolved'
                          ? 'Đã giải quyết'
                          : t.status === 'in_progress'
                            ? 'Đang xử lý'
                            : 'Mới mở'}
                      </Badge>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t.customerName}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {t.messages[t.messages.length - 1]?.text}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat Thread */}
          {activeTicket && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', minHeight: 420 }}>
              <div className="card-header">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                    {activeTicket.customerName} ({activeTicket.customerPhone})
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {activeTicket.code} • {activeTicket.topic}
                    {activeTicket.orderCode ? ` • Đơn ${activeTicket.orderCode}` : ''}
                  </div>
                </div>
                <select
                  className="select"
                  style={{ width: 'auto', fontSize: 12.5 }}
                  value={activeTicket.status}
                  onChange={(e) =>
                    updateTicketStatus(activeTicket.id, e.target.value as SupportTicket['status'])
                  }
                >
                  <option value="open">Mới mở</option>
                  <option value="in_progress">Đang xử lý</option>
                  <option value="resolved">Đã giải quyết</option>
                </select>
              </div>

              <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
                {activeTicket.messages.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      alignSelf: m.sender === 'admin' ? 'flex-end' : 'flex-start',
                      maxWidth: '82%',
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: m.sender === 'admin' ? 'var(--brand)' : 'var(--bg-subtle)',
                      color: m.sender === 'admin' ? '#fff' : 'var(--text-primary)',
                    }}
                  >
                    <div style={{ fontSize: 13 }}>{m.text}</div>
                    <div style={{ fontSize: 10.5, opacity: 0.75, marginTop: 4, textAlign: 'right' }}>
                      {m.sender === 'admin' ? 'CSKH VelaCart' : activeTicket.customerName} • {m.time}
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  padding: '12px 16px',
                  borderTop: '1px solid var(--border-color)',
                  display: 'flex',
                  gap: 8,
                }}
              >
                <input
                  className="input"
                  value={ticketReply}
                  onChange={(e) => setTicketReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleTicketSend();
                  }}
                  placeholder="Nhập tin nhắn trả lời khách hàng..."
                />
                <button type="button" className="btn btn-primary" onClick={handleTicketSend}>
                  <Send size={15} /> Gửi
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
