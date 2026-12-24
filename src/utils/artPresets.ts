export interface ArtPalette {
  bg: string;
  fg: string;
  border: string;
}

export const ART_PALETTES: Record<string, ArtPalette> = {
  headphones: { bg: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)', fg: '#4338CA', border: '#C7D2FE' },
  sneakers: { bg: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)', fg: '#047857', border: '#A7F3D0' },
  shirt: { bg: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', fg: '#1D4ED8', border: '#BFDBFE' },
  watch: { bg: 'linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 100%)', fg: '#6D28D9', border: '#DDD6FE' },
  skincare: { bg: 'linear-gradient(135deg, #FDF2F8 0%, #FCE7F3 100%)', fg: '#BE185D', border: '#FBCFE8' },
  laptop: { bg: 'linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%)', fg: '#334155', border: '#CBD5E1' },
  bag: { bg: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)', fg: '#B45309', border: '#FDE68A' },
  coffee: { bg: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)', fg: '#C2410C', border: '#FED7AA' },
  camera: { bg: 'linear-gradient(135deg, #ECFEFF 0%, #CFFAFE 100%)', fg: '#0E7490', border: '#A5F3FC' },
  jacket: { bg: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)', fg: '#15803D', border: '#BBF7D0' },
  keyboard: { bg: 'linear-gradient(135deg, #FAF5FF 0%, #F3E8FF 100%)', fg: '#7E22CE', border: '#E9D5FF' },
  sunglasses: { bg: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)', fg: '#B91C1C', border: '#FECACA' },
  lamp: { bg: 'linear-gradient(135deg, #FEFCE8 0%, #FEF9C3 100%)', fg: '#A16207', border: '#FEF08A' },
};

export const ART_PRESET_KEYS = Object.keys(ART_PALETTES);
