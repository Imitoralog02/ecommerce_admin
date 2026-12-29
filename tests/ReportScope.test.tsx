import {render,screen,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe,expect,it,vi} from 'vitest';
import {LiveOrdersPage} from '../src/pages/LiveOrdersPage';
import {FinancialReport} from '../src/components/admin/FinancialReport';
import {LiveCustomersPage} from '../src/pages/LiveCustomersPage';
import {setAdminToken} from '../src/api/adminSession';
import {getWorkspaceReport,getCustomerOrderSummaries} from '../src/api/adminWorkspace';
import {json} from './fixtures';

describe('business and QA data isolation in admin',()=>{
 it('sends the same explicit scope to dashboard and CRM aggregate APIs',async()=>{
  const fetcher=vi.mocked(fetch).mockImplementation(async()=>json({}));
  await getWorkspaceReport('token','2026-12-01','2026-12-25',undefined,'QA');
  await getCustomerOrderSummaries('token',['qa-id'],undefined,'QA');
  expect(String(fetcher.mock.calls[0][0])).toContain('dataScope=QA');
  expect(String(fetcher.mock.calls[1][0])).toContain('dataScope=QA');
 });
 it('changes the order list to QA and keeps scope during an explicit CSV export',async()=>{
  vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  const fetcher=vi.mocked(fetch).mockImplementation(async input=>{
   const url=String(input);if(url.includes('/admin/orders?'))return json({content:[],totalPages:0,totalElements:0,searchScope:'ALL',summary:{total:0,needsAction:0,shipped:0,delivered:0,statusCounts:{}}});
   throw Error('Unexpected '+url);
  });
  setAdminToken('owner');render(<LiveOrdersPage/>);
  await screen.findByText('Danh sách đơn hàng');
  expect((screen.getByLabelText('Phạm vi dữ liệu') as HTMLSelectElement).value).toBe('BUSINESS');
  await userEvent.selectOptions(screen.getByLabelText('Phạm vi dữ liệu'),'QA');
  await waitFor(()=>expect(fetcher.mock.calls.some(([p])=>String(p).includes('dataScope=QA'))).toBe(true));
  await userEvent.click(screen.getByRole('button',{name:'Xuất CSV'}));
  await waitFor(()=>expect(fetcher.mock.calls.some(([p])=>String(p).includes('dataScope=QA')&&String(p).includes('size=100'))).toBe(true));
 });
 it('uses the same scope for COD and refund and clears older figures on change',async()=>{
  const fetcher=vi.mocked(fetch).mockImplementation(async input=>String(input).includes('/refunds?')?json({refunds:[]}):json({orders:[],cod:[],timezone:'UTC'}));
  const {rerender}=render(<FinancialReport token="owner" dataScope="BUSINESS"/>);
  await screen.findByText('Chưa có phát sinh trong kỳ.');
  rerender(<FinancialReport token="owner" dataScope="QA"/>);
  await waitFor(()=>expect(fetcher.mock.calls.filter(([p])=>String(p).includes('dataScope=QA'))).toHaveLength(2));
  expect(screen.getByText('Phạm vi: Chỉ dữ liệu QA kiểm thử.')).toBeTruthy();
 });
 it('changes directory scope for QA accounts instead of filtering only the loaded page',async()=>{
  const fetcher=vi.mocked(fetch).mockImplementation(async input=>String(input).endsWith('/admin/access')?json({id:'owner',scope:'OWNER'}):json({customers:{content:[],totalPages:0,totalElements:0},summary:{total:0,active:0,blocked:0,fresh:0,vip:0},searchScope:'ALL'}));
  setAdminToken('owner');render(<LiveCustomersPage/>);
  await screen.findByText('Không có khách hàng phù hợp với từ khóa. Thử tìm theo tên hoặc email khác.');
  await userEvent.selectOptions(screen.getByLabelText('Phạm vi dữ liệu'),'ALL');
  await waitFor(()=>expect(fetcher.mock.calls.some(([p])=>String(p).includes('/directory?')&&String(p).includes('dataScope=ALL'))).toBe(true));
 });
 it.each(['QA','ALL'])('keeps the selected %s customer scope in every CSV page',async scope=>{
  vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  const fetcher=vi.mocked(fetch).mockImplementation(async input=>{
   const url=new URL(String(input),'http://localhost');
   if(url.pathname.endsWith('/admin/access'))return json({id:'owner',scope:'OWNER'});
   if(url.pathname.endsWith('/customer-summary'))return json([]);
   const exporting=url.searchParams.get('size')==='100';
   const second=url.searchParams.get('page')==='1';
   return json({customers:{content:exporting?[{id:second?'second':'first',full_name:'Khách QA',email:'qa@example.test',phone:null,enabled:true,note:''}]:[],totalPages:exporting?2:0,totalElements:exporting?2:0},summary:{total:0,active:0,blocked:0,fresh:0,vip:0},searchScope:'ALL'});
  });
  setAdminToken('owner');render(<LiveCustomersPage/>);
  await screen.findByText('Không có khách hàng phù hợp với từ khóa. Thử tìm theo tên hoặc email khác.');
  await userEvent.selectOptions(screen.getByLabelText('Phạm vi dữ liệu'),scope);
  await screen.findByText('Không có khách hàng phù hợp với từ khóa. Thử tìm theo tên hoặc email khác.');
  await userEvent.click(screen.getByRole('button',{name:'Xuất CSV'}));
  await screen.findByText('Đã xuất 2 dòng.');
  const requests=fetcher.mock.calls.map(([input])=>new URL(String(input),'http://localhost')).filter(url=>url.searchParams.get('size')==='100');
  expect(requests).toHaveLength(2);expect(requests.every(url=>url.searchParams.get('dataScope')===scope)).toBe(true);
 });
});
