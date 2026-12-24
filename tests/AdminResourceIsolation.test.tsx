import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useAdminResource } from '../src/hooks/useAdminResource';
import { PrivatePhoto } from '../src/components/admin/PlatformControls';
import { deferred, json } from './fixtures';

function ResourceProbe({ request }: { request: (signal: AbortSignal) => Promise<string> }) {
  const { result, reload } = useAdminResource(request);
  return <><p>{result.state === 'ready' ? result.data : result.state === 'error' ? result.error.message : 'Loading current selection'}</p><button onClick={reload}>Reload</button></>;
}

describe('admin resource selection', () => {
  it('hides previous rows while another page or filter is loading', async () => {
    const next = deferred<string>();
    const first = vi.fn(async () => 'Page one customer');
    const second = vi.fn(() => next.promise);
    const { rerender } = render(<ResourceProbe request={first} />);
    await screen.findByText('Page one customer');
    rerender(<ResourceProbe request={second} />);
    expect(screen.queryByText('Page one customer')).toBeNull();
    expect(screen.getByText('Loading current selection')).toBeTruthy();
    await act(async () => next.resolve('Page two customer'));
    expect(screen.getByText('Page two customer')).toBeTruthy();
  });

  it('drops the old error and ignores late responses after selecting another resource', async () => {
    const old = deferred<string>(), current = deferred<string>();
    let oldSignal: AbortSignal | undefined;
    const first = (signal: AbortSignal) => { oldSignal = signal; return old.promise; };
    const second = () => current.promise;
    const { rerender } = render(<ResourceProbe request={first} />);
    rerender(<ResourceProbe request={second} />);
    expect(oldSignal?.aborted).toBe(true);
    await act(async () => current.resolve('Current customer'));
    await act(async () => old.resolve('Previous customer'));
    expect(screen.getByText('Current customer')).toBeTruthy();
    expect(screen.queryByText('Previous customer')).toBeNull();
    const fail = async () => { throw new Error('Previous filter error'); };
    rerender(<ResourceProbe request={fail} />);
    await screen.findByText('Previous filter error');
    const pending = deferred<string>();
    rerender(<ResourceProbe request={() => pending.promise} />);
    expect(screen.queryByText('Previous filter error')).toBeNull();
    expect(screen.getByText('Loading current selection')).toBeTruthy();
  });

  it('reloads the selected resource and rejects the previous request result', async () => {
    const old = deferred<string>(), current = deferred<string>();
    const request = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    render(<ResourceProbe request={request} />);
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    await act(async () => current.resolve('Reloaded stock'));
    await act(async () => old.resolve('Old stock'));
    expect(screen.getByText('Reloaded stock')).toBeTruthy();
    expect(screen.queryByText('Old stock')).toBeNull();
  });
});

describe('private evidence selection', () => {
  it('hides and revokes the previous image while the next evidence loads', async () => {
    const next = deferred<Response>();
    vi.mocked(fetch).mockResolvedValueOnce(new Response(new Blob(['first']))).mockReturnValueOnce(next.promise);
    const { rerender, unmount } = render(<PrivatePhoto token="owner" path="/admin/tickets/one/images/a" />);
    await screen.findByRole('img');
    rerender(<PrivatePhoto token="owner" path="/admin/tickets/two/images/b" />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:private-test-image');
    await act(async () => next.resolve(new Response(new Blob(['second']))));
    await screen.findByRole('img');
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it('clears the previous error when the actor changes and retries only the current image', async () => {
    const current = deferred<Response>();
    const fetcher = vi.mocked(fetch).mockResolvedValueOnce(json({ message: 'Old evidence unavailable' }, 404)).mockReturnValueOnce(current.promise).mockResolvedValueOnce(new Response(new Blob(['retried'])));
    const { rerender } = render(<PrivatePhoto token="old" path="/admin/tickets/one/images/a" />);
    await screen.findByRole('button', { name: /Old evidence unavailable/ });
    rerender(<PrivatePhoto token="owner" path="/admin/tickets/one/images/a" />);
    expect(screen.queryByRole('button', { name: /Old evidence unavailable/ })).toBeNull();
    await act(async () => current.resolve(json({ message: 'Retry current evidence' }, 503)));
    await userEvent.click(await screen.findByRole('button', { name: /Retry current evidence/ }));
    await screen.findByRole('img');
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(3));
    expect(fetcher.mock.calls[2][1]?.headers).toMatchObject({ Authorization: 'Bearer owner' });
  });
});
