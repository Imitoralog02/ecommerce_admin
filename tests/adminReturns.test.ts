import { describe, expect, it, vi } from 'vitest';
import { AdminApiError, getAdminEvidence, getAdminReturn, getReturnOrder, listAdminReturns, updateAdminReturn } from '../src/api/adminReturns';
import { getAdminToken, setAdminToken } from '../src/api/adminSession';
import { nextReturnStatuses, returnUpdate } from '../src/utils/returnWorkflow';
import { caseData, deferred, ID, json, pageData, PHOTO } from './fixtures';

describe('return API contract', () => {
  it('uses real pagination, encoded IDs and Bearer without query tokens', async () => {
    const fetcher = vi.mocked(fetch).mockImplementation(async () => json(pageData()));
    await listAdminReturns('admin-session', 2); await getAdminReturn('admin-session', 'id &'); await getReturnOrder('admin-session', 'order &');
    expect(fetcher.mock.calls.map(([path]) => path)).toEqual(['/api/v1/admin/returns?page=2&size=20', '/api/v1/admin/returns/id%20%26', '/api/v1/admin/orders/order%20%26']);
    for (const [, options] of fetcher.mock.calls) { expect(options?.headers).toMatchObject({ Authorization: 'Bearer admin-session' }); expect(options?.cache).toBe('no-store'); }
  });
  it('PATCH sends only status note amount and transaction reference', async () => {
    const fetcher = vi.mocked(fetch).mockResolvedValue(json(caseData({ status: 'REFUND_RECORDED' })));
    const update = { status: 'REFUND_RECORDED' as const, note: 'Đã đối soát', amount: 80000, reference: 'BANK-TEST' };
    await updateAdminReturn('admin-session', ID, update);
    expect(fetcher.mock.calls[0][0]).toBe(`/api/v1/admin/returns/${ID}/status`);
    expect(fetcher.mock.calls[0][1]?.method).toBe('PATCH'); expect(JSON.parse(fetcher.mock.calls[0][1]?.body as string)).toEqual(update);
  });
  it('fetches private JPEG bytes and rejects HTML masquerading as photos', async () => {
    const fetcher = vi.mocked(fetch).mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/jpeg' } })).mockResolvedValueOnce(new Response('<html>error</html>', { headers: { 'Content-Type': 'text/html' } }));
    const blob = await getAdminEvidence('admin-session', ID, PHOTO);
    expect(blob.type).toBe('image/jpeg'); expect(blob.size).toBe(3);
    expect(fetcher.mock.calls[0][0]).toBe(`/api/v1/admin/returns/${ID}/images/${PHOTO}`);
    await expect(getAdminEvidence('admin-session', ID, PHOTO)).rejects.toMatchObject({ status: 502 });
  });
  it('expires the current session on 401', async () => {
    setAdminToken('old-session'); vi.mocked(fetch).mockResolvedValue(json({}, 401));
    await expect(listAdminReturns('old-session', 0)).rejects.toMatchObject({ status: 401 }); expect(getAdminToken()).toBe('');
  });
  it('late 401 from an old session cannot log out a newer admin', async () => {
    const pending = deferred<Response>(); setAdminToken('old'); vi.mocked(fetch).mockReturnValue(pending.promise);
    const request = listAdminReturns('old', 0); setAdminToken('new'); pending.resolve(json({}, 401));
    await expect(request).rejects.toBeInstanceOf(AdminApiError); expect(getAdminToken()).toBe('new');
  });
  it('403 and 409 retain the session and actual server error', async () => {
    setAdminToken('admin'); const fetcher = vi.mocked(fetch);
    for (const code of [403, 409]) { fetcher.mockResolvedValueOnce(json({ message: 'Nội dung xử lý đã thay đổi' }, code));
      await expect(listAdminReturns('admin', 0)).rejects.toMatchObject({ status: code, message: 'Nội dung xử lý đã thay đổi' }); expect(getAdminToken()).toBe('admin'); }
  });
  it('preserves aborted work and gives retryable network errors', async () => {
    const controller = new AbortController(); const pending = deferred<Response>(); vi.mocked(fetch).mockReturnValue(pending.promise);
    const request = getAdminReturn('admin', ID, controller.signal); controller.abort(); pending.resolve(json(caseData()));
    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
    vi.mocked(fetch).mockRejectedValue(new TypeError('Network unavailable')); await expect(listAdminReturns('admin', 0)).rejects.toMatchObject({ status: 0 });
  });
});

describe('allowed manual workflow', () => {
  it('follows branch-specific transitions without cancellation or order rewriting', () => {
    expect(nextReturnStatuses(caseData())).toEqual(['APPROVED', 'REJECTED']);
    expect(nextReturnStatuses(caseData({ status: 'APPROVED' }))).toEqual(['RETURN_IN_TRANSIT']);
    expect(nextReturnStatuses(caseData({ status: 'RETURN_IN_TRANSIT' }))).toEqual(['RECEIVED']);
    expect(nextReturnStatuses(caseData({ status: 'RECEIVED' }))).toEqual(['REFUND_RECORDED']);
    expect(nextReturnStatuses(caseData({ status: 'RECEIVED', solution: 'EXCHANGE' }))).toEqual(['EXCHANGE_SHIPPED']);
    expect(nextReturnStatuses(caseData({ status: 'EXCHANGE_SHIPPED' }))).toEqual(['COMPLETED']);
    for (const status of ['CANCELLED', 'REJECTED', 'REFUND_RECORDED', 'COMPLETED'] as const) expect(nextReturnStatuses(caseData({ status }))).toEqual([]);
  });
  it('refund needs actual positive integer amount, reference and confirmation', () => {
    const request = caseData({ status: 'RECEIVED' });
    const draft = { status: 'REFUND_RECORDED' as const, note: ' Đã đối soát ', reference: ' BANK ', amount: '80000', refundConfirmed: true };
    expect(returnUpdate(request, draft)).toEqual({ status: 'REFUND_RECORDED', note: 'Đã đối soát', reference: 'BANK', amount: 80000 });
    for (const amount of ['0', '-1', '90001', '1.5', '1e4', '9,000', '9007199254740993', '']) expect(() => returnUpdate(request, { ...draft, amount })).toThrow();
    expect(() => returnUpdate(request, { ...draft, reference: '' })).toThrow(); expect(() => returnUpdate(request, { ...draft, refundConfirmed: false })).toThrow();
  });
  it('exchange needs shipment reference and omits unrelated money inputs', () => {
    const request = caseData({ status: 'RECEIVED', solution: 'EXCHANGE' });
    const draft = { status: 'EXCHANGE_SHIPPED' as const, note: 'Đã gửi hàng đổi', reference: ' TRACK ', amount: '80000', refundConfirmed: false };
    expect(returnUpdate(request, draft)).toEqual({ status: 'EXCHANGE_SHIPPED', note: 'Đã gửi hàng đổi', reference: 'TRACK' });
    expect(() => returnUpdate(request, { ...draft, reference: '' })).toThrow();
    expect(() => returnUpdate(request, { ...draft, status: 'REFUND_RECORDED' })).toThrow();
  });
});
