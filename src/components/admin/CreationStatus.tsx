import type { useCreationRequest } from '../../hooks/useCreationRequest';

export function CreationStatus({ request, done }: { request: ReturnType<typeof useCreationRequest>; done: () => void }) {
  const result = request.recovery;
  if (result.state === 'checking' && request.blocked) return <p role="status">Đang kiểm tra yêu cầu trước…</p>;
  if (result.state === 'error') return <div role="alert"><p>{result.message}</p><button type="button" className="btn btn-secondary" onClick={request.retry}>Kiểm tra lại yêu cầu</button></div>;
  if (result.state === 'recovered') return <div role="status"><p>Yêu cầu trước đã thành công: {result.id}</p><button type="button" className="btn btn-primary" onClick={() => { request.complete(); done(); }}>Đã kiểm tra, quay lại danh sách</button></div>;
  if (request.pending) return <p>Yêu cầu đang dùng cùng một mã để tránh tạo trùng. <button type="button" className="btn btn-secondary" onClick={request.retry}>Kiểm tra kết quả yêu cầu</button></p>;
  return null;
}
