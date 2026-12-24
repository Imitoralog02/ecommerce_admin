import { act, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AdminProvider } from '../src/context/AdminContext';
import { AdminAccessProvider } from '../src/auth/AdminAccessProvider';
import { Sidebar } from '../src/components/layout/Sidebar';
import { setAdminToken, clearAdminToken } from '../src/api/adminSession';
import { json } from './fixtures';
it('shows the verified OWNER scope and returns to signed-out status after logout', async () => {
  vi.mocked(fetch).mockResolvedValue(json({ id: 'owner', scope: 'OWNER' }));
  setAdminToken('qa-owner');
  render(<AdminProvider><AdminAccessProvider><Sidebar /></AdminAccessProvider></AdminProvider>);
  await screen.findByText('Quyền OWNER');
  expect(screen.queryByText('Đăng nhập quản trị')).toBeNull();
  act(() => clearAdminToken('qa-owner'));
  expect(screen.getByText('Chưa đăng nhập')).toBeTruthy();
});
