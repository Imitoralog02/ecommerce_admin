import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ProductImage } from '../src/components/admin/ProductImage';

it('loads a new image URL after an earlier image failed', () => {
  const { rerender } = render(<ProductImage path="/api/v1/catalog-images/old" title="Sản phẩm thật" />);
  fireEvent.error(screen.getByRole('img', { name: 'Sản phẩm thật' }));
  expect(screen.queryByRole('img')).toBeNull();
  rerender(<ProductImage path="/api/v1/catalog-images/new" title="Sản phẩm thật" />);
  expect(screen.getByRole('img', { name: 'Sản phẩm thật' }).getAttribute('src')).toBe('/api/v1/catalog-images/new');
});
