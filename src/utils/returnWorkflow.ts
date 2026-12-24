import type { ReturnCase, ReturnReason, ReturnStatus, ReturnStatusUpdate } from '../api/adminReturns';

export const RETURN_LABELS: Record<ReturnStatus, string> = {
  SUBMITTED: 'Chờ duyệt', APPROVED: 'Đã duyệt', RETURN_IN_TRANSIT: 'Đang gửi hàng về', RECEIVED: 'Đã nhận hàng trả',
  EXCHANGE_SHIPPED: 'Đang giao hàng đổi', COMPLETED: 'Đã hoàn tất đổi hàng', REFUND_RECORDED: 'Đã ghi nhận hoàn tiền',
  REJECTED: 'Không được duyệt', CANCELLED: 'Khách đã hủy',
};
export const REASON_LABELS: Record<ReturnReason, string> = {
  SIZE: 'Không vừa size', QUALITY: 'Lỗi chất liệu hoặc đường may', NOT_AS_DESCRIBED: 'Không giống mô tả',
  CHANGE_OF_MIND: 'Đổi ý / chọn thiết kế khác', OTHER: 'Lý do khác',
};
export function nextReturnStatuses(request: Pick<ReturnCase, 'status' | 'solution'>): ReturnStatus[] {
  switch (request.status) {
    case 'SUBMITTED': return ['APPROVED', 'REJECTED'];
    case 'APPROVED': return ['RETURN_IN_TRANSIT'];
    case 'RETURN_IN_TRANSIT': return ['RECEIVED'];
    case 'RECEIVED': return [request.solution === 'REFUND' ? 'REFUND_RECORDED' : 'EXCHANGE_SHIPPED'];
    case 'EXCHANGE_SHIPPED': return ['COMPLETED'];
    default: return [];
  }
}
export interface ReturnActionDraft { status: ReturnStatus; note: string; reference: string; amount: string; refundConfirmed: boolean }
export function returnUpdate(request: ReturnCase, draft: ReturnActionDraft): ReturnStatusUpdate {
  if (!nextReturnStatuses(request).includes(draft.status)) throw new Error('Trạng thái yêu cầu đã thay đổi. Vui lòng tải lại.');
  const note = draft.note.trim();
  if (note.length < 3 || note.length > 1000) throw new Error('Nội dung xử lý cần từ 3 đến 1000 ký tự.');
  const update: ReturnStatusUpdate = { status: draft.status, note };
  if (draft.status === 'EXCHANGE_SHIPPED' || draft.status === 'REFUND_RECORDED') {
    const reference = draft.reference.trim();
    if (!reference || reference.length > 100) throw new Error('Vui lòng nhập mã giao dịch hoặc vận đơn, tối đa 100 ký tự.');
    update.reference = reference;
  }
  if (draft.status === 'REFUND_RECORDED') {
    const amount = Number(draft.amount.trim());
    if (!/^\d+$/.test(draft.amount.trim()) || !Number.isSafeInteger(amount) || amount <= 0 || amount > request.maxRefundAmount) {
      throw new Error('Số tiền phải là số nguyên VND lớn hơn 0 và không vượt giới hạn hoàn tiền.');
    }
    if (!draft.refundConfirmed) throw new Error('Vui lòng xác nhận giao dịch hoàn tiền đã được thực hiện và đối soát.');
    update.amount = amount;
  }
  return update;
}
