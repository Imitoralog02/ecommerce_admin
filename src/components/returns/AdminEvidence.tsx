import { useCallback, useEffect, useState } from 'react';
import { getAdminEvidence } from '../../api/adminReturns';
import { Modal } from '../ui/Modal';

export function AdminEvidence({ token, requestId, imageId, index, onPreviewChange }: { token: string; requestId: string; imageId: string; index: number; onPreviewChange: (open: boolean) => void }) {
  const [image, setImage] = useState<{ url: string } | { error: string } | null>(null);
  const [revision, setRevision] = useState(0);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    getAdminEvidence(token, requestId, imageId, controller.signal).then(blob => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setImage({ url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setImage({ error: error instanceof Error ? error.message : 'Không tải được ảnh.' });
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [token, requestId, imageId, revision]);
  const close = useCallback(() => { setExpanded(false); onPreviewChange(false); }, [onPreviewChange]);
  if (!image) return <div className="return-evidence-loading" role="status">Đang tải ảnh {index}…</div>;
  if ('error' in image) return <div className="return-evidence-error"><p role="alert">{image.error}</p><button type="button" className="btn btn-secondary btn-sm" onClick={() => { setImage(null); setRevision(value => value + 1); }}>Thử lại ảnh {index}</button></div>;
  return <>
    <button type="button" className="return-evidence" onClick={() => { setExpanded(true); onPreviewChange(true); }} aria-label={`Phóng to ảnh minh chứng ${index}`}>
      <img src={image.url} alt={`Minh chứng ${index}`} onError={() => setImage({ error: 'Không hiển thị được ảnh minh chứng.' })} />
    </button>
    <Modal open={expanded} onClose={close} title={`Ảnh minh chứng ${index}`} large>
      <img className="return-evidence-expanded" src={image.url} alt={`Minh chứng ${index} phóng to`} />
    </Modal>
  </>;
}
