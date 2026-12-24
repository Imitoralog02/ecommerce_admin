import { useState } from 'react';
import {
  Camera,
  Coffee,
  Footprints,
  Glasses,
  Headphones,
  Keyboard,
  Lamp,
  Laptop,
  Package,
  Shirt,
  ShoppingBag,
  Sparkles,
  Watch,
  Wind,
} from 'lucide-react';
import { ART_PALETTES } from './artPresets';

function renderArtIcon(artKey: string, size: number) {
  switch (artKey) {
    case 'headphones':
      return <Headphones size={size} strokeWidth={1.8} />;
    case 'sneakers':
      return <Footprints size={size} strokeWidth={1.8} />;
    case 'shirt':
      return <Shirt size={size} strokeWidth={1.8} />;
    case 'watch':
      return <Watch size={size} strokeWidth={1.8} />;
    case 'skincare':
      return <Sparkles size={size} strokeWidth={1.8} />;
    case 'laptop':
      return <Laptop size={size} strokeWidth={1.8} />;
    case 'bag':
      return <ShoppingBag size={size} strokeWidth={1.8} />;
    case 'coffee':
      return <Coffee size={size} strokeWidth={1.8} />;
    case 'camera':
      return <Camera size={size} strokeWidth={1.8} />;
    case 'jacket':
      return <Wind size={size} strokeWidth={1.8} />;
    case 'keyboard':
      return <Keyboard size={size} strokeWidth={1.8} />;
    case 'sunglasses':
      return <Glasses size={size} strokeWidth={1.8} />;
    case 'lamp':
      return <Lamp size={size} strokeWidth={1.8} />;
    default:
      return <Package size={size} strokeWidth={1.8} />;
  }
}

export function ProductThumb({
  artKey,
  imageUrl,
  size = 44,
  radius = 10,
}: {
  artKey: string;
  imageUrl?: string;
  size?: number;
  radius?: number;
}) {
  const [imgError, setImgError] = useState(false);
  const palette = ART_PALETTES[artKey] ?? {
    bg: 'linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%)',
    fg: '#475569',
    border: '#CBD5E1',
  };

  if (imageUrl && !imgError) {
    return (
      <img
        src={imageUrl}
        alt=""
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          objectFit: 'cover',
          border: `1px solid ${palette.border}`,
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: palette.bg,
        color: palette.fg,
        border: `1px solid ${palette.border}`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {renderArtIcon(artKey, Math.round(size * 0.46))}
    </div>
  );
}
