import { useState } from 'react';
import { Package } from 'lucide-react';
import { catalogImageUrl } from '../../api/adminPlatform';

export function ProductImage({ path, title, large = false }: { path: string | null | undefined; title: string; large?: boolean }) {
  return <ProductImageContent key={path ?? ''} path={path} title={title} large={large} />;
}

function ProductImageContent({ path, title, large }: { path: string | null | undefined; title: string; large: boolean }) {
  const [failed, setFailed] = useState(false);
  const url = path && (/^https?:\/\//.test(path) || path.startsWith('/api/')) ? catalogImageUrl(path) : null;
  return url && !failed ? <img loading="lazy" className={large ? undefined : 'live-mini-cover'} src={url} alt={title} onError={() => setFailed(true)} /> : <span className={large ? 'live-product-fallback' : 'workspace-avatar'} aria-label={title}><Package size={large ? 54 : 21} aria-hidden="true" /></span>;
}
