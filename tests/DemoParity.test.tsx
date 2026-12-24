import { fireEvent,render,screen,waitFor,within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe,expect,it,vi } from 'vitest';
import { collectExport } from '../src/utils/pagedExport';
import { exportToCSV } from '../src/utils/format';
import { BulkFulfillment } from '../src/components/admin/BulkFulfillment';
import { CustomerMembership } from '../src/components/admin/CustomerMembership';
import { ProductsWorkspace } from '../src/components/admin/ProductsWorkspace';
import { InventoryMatrix } from '../src/components/admin/InventoryMatrix';
import { CampaignComposer } from '../src/components/admin/CampaignComposer';
import { AdminProvider } from '../src/context/AdminContext';
import { useAdmin } from '../src/context/adminStore';
import { AdminAccessContext } from '../src/auth/AdminAccessContext';
import { LiveCommandPalette } from '../src/components/layout/LiveCommandPalette';
import { setAdminToken } from '../src/api/adminSession';
import { json } from './fixtures';
import { product,orderRow } from './managementFixtures';

describe('complete exports',()=>{
 it('loads every page only for an explicit export and preserves order',async()=>{
  const fetchPage=vi.fn(async(page:number)=>({content:[{id:String(page)}],totalPages:3,totalElements:3}));
  expect(await collectExport(fetchPage,row=>row.id,new AbortController().signal)).toEqual([{id:'0'},{id:'1'},{id:'2'}]);
  expect(fetchPage.mock.calls.map(([page])=>page)).toEqual([0,1,2]);
 });
 it('rejects changed counts and duplicate pages instead of exporting partial data',async()=>{
  await expect(collectExport(async page=>({content:[{id:String(page)}],totalPages:2,totalElements:page?3:2}),row=>row.id,new AbortController().signal)).rejects.toThrow('vừa thay đổi');
  await expect(collectExport(async()=>({content:[{id:'same'}],totalPages:2,totalElements:2}),row=>row.id,new AbortController().signal)).rejects.toThrow('vừa thay đổi');
 });
 it('honors cancellation and refuses oversized exports',async()=>{
  const controller=new AbortController();const fetchPage=vi.fn(async()=>{controller.abort();return {content:[{id:'a'}],totalPages:2,totalElements:2};});
  await expect(collectExport(fetchPage,row=>row.id,controller.signal)).rejects.toThrow();expect(fetchPage).toHaveBeenCalledTimes(1);
  await expect(collectExport(async()=>({content:[],totalPages:1001,totalElements:100001}),row=>String(row),new AbortController().signal)).rejects.toThrow('100.000');
 });
 it('escapes CSV formulas, quotes, line breaks and keeps numeric negatives',async()=>{
  vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  exportToCSV('file.csv',['Tên','Số'],[['=SUM(A1)','x,"y"\rnext'],[-20,'@unsafe']]);
  const blob=vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
  const csv=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsText(blob);});
  expect(csv).toContain("'=SUM(A1)");expect(csv).toContain('"x,""y""\rnext"');expect(csv).toContain("-20,'@unsafe");
 });
});

describe('live demo parity workflows',()=>{
 it('reviews exact COD per order and retries only failed rows',async()=>{
  const a=orderRow('a','SHIPPED'),b=orderRow('b','SHIPPED'),skip=orderRow('skip','PENDING');let failed=false;
  const fetcher=vi.mocked(fetch).mockImplementation(async input=>{if(String(input).includes('/b/fulfillment')&&!failed){failed=true;return json({message:'Thử lại đơn b'},503);}return json({});});
  render(<BulkFulfillment token="admin" rows={[a,b,skip]} close={()=>{}} changed={()=>{}}/>);
  await userEvent.selectOptions(screen.getByLabelText('Bước xử lý'),'DELIVERED');
  expect(screen.getByText(/2 \/ 3 đơn phù hợp/)).toBeTruthy();
  for(const id of ['a','b']){await userEvent.type(screen.getByLabelText('Số tiền COD '+id),id==='a'?'90000':'100000');await userEvent.type(screen.getByLabelText('Biên nhận COD '+id),'receipt-'+id);}
  for(const checkbox of screen.getAllByRole('checkbox'))await userEvent.click(checkbox);
  await userEvent.click(screen.getByRole('button',{name:'Xem lại 2 đơn'}));expect(await screen.findByText(/Mỗi đơn phải xác nhận/)).toBeTruthy();expect(fetcher).not.toHaveBeenCalled();
  await userEvent.clear(screen.getByLabelText('Số tiền COD a'));await userEvent.type(screen.getByLabelText('Số tiền COD a'),'100000');
  await userEvent.click(screen.getByRole('button',{name:'Xem lại 2 đơn'}));expect(fetcher).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button',{name:'Xác nhận xử lý'}));await screen.findByText('Thử lại đơn b');
  await userEvent.click(screen.getByRole('button',{name:'Thử lại các đơn chưa thành công'}));await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(3));
  expect(fetcher.mock.calls.filter(([url])=>String(url).includes('/a/fulfillment'))).toHaveLength(1);expect(fetcher.mock.calls.some(([url])=>String(url).includes('/skip/'))).toBe(false);
  expect(JSON.parse(fetcher.mock.calls[0][1]!.body as string).codCollection).toEqual({amount:100000,reference:'receipt-a'});
 });
 it('uses real inventory and delivered sales instead of imported product counters',async()=>{
  vi.mocked(fetch).mockImplementation(async input=>String(input).includes('/metrics')?json({products:[{product_id:'p',available:4,held:3,variant_count:2}],warehouses:[],lowStockThreshold:5}):json([{product_id:'p',units:2}]));
  render(<ProductsWorkspace token="admin" products={[product({soldCount:999})]} edit={()=>{}} images={()=>{}} reload={()=>{}}/>);
  await waitFor(()=>expect(screen.getByRole('option',{name:'Bán chạy nhất'}).hasAttribute('disabled')).toBe(false));
  const row=screen.getByText('Đầm kiểm thử').closest('tr')!;expect(within(row).getByText('Giữ: 3')).toBeTruthy();expect(within(row).getByText('4')).toBeTruthy();expect(within(row).getByText('2')).toBeTruthy();expect(screen.queryByText('999')).toBeNull();
  await userEvent.click(screen.getByRole('button',{name:'Dạng lưới'}));expect(screen.getByText('Đầm kiểm thử').closest('article')).toBeTruthy();
 });
 it('filters the inventory matrix on the server and retains criteria when paging',async()=>{
  const fetcher=vi.mocked(fetch).mockImplementation(async input=>{const url=new URL(String(input),'http://localhost');return json({page:{content:[{id:'p',title:'Áo ngoài trang đầu',piece_number:'P',available:3,held:7,variant_count:2,warehouses:{default:1,other:2}}],totalPages:2,totalElements:21},summary:{products:21,available:103,held:7,empty:0},warehouses:[{id:'default',name:'Kho chính',active:true},{id:'other',name:'Kho phụ',active:true}],lowStockThreshold:5,searchScope:'ALL',requested:url.searchParams.get('keyword')});});
  render(<InventoryMatrix token="admin"/>);await screen.findByText('Áo ngoài trang đầu');expect(screen.getByRole('columnheader',{name:'Kho phụ'})).toBeTruthy();expect(screen.getByText('103')).toBeTruthy();
  await userEvent.type(screen.getByRole('searchbox'),'ao');await userEvent.click(screen.getByRole('button',{name:'Tìm toàn bộ kho'}));await screen.findByText('Áo ngoài trang đầu');await userEvent.click(screen.getByRole('button',{name:'Trang sau'}));
  await waitFor(()=>expect(fetcher.mock.calls.some(([input])=>{const q=new URL(String(input),'http://localhost').searchParams;return q.get('page')==='1'&&q.get('keyword')==='ao';})).toBe(true));expect(fetcher.mock.calls.every(([,init])=>!init?.method)).toBe(true);
 });
 it('confirms a point grant and preserves its idempotency key after a failure',async()=>{
  let attempts=0;const fetcher=vi.mocked(fetch).mockImplementation(async(_input,init)=>init?.method==='POST'?(++attempts===1?json({message:'Mất phản hồi'},503):json({points:200,tier:'NEW'})):json({membership:{tier:'NEW',points:0},history:{content:[],totalElements:0,totalPages:0}}));
  render(<CustomerMembership token="admin" id="customer" owner changed={()=>{}}/>);await userEvent.click(await screen.findByRole('button',{name:'Tặng 200 điểm tri ân'}));expect(attempts).toBe(0);
  await userEvent.click(screen.getByRole('button',{name:'Xác nhận ghi nhận'}));await screen.findByText(/Mất phản hồi/);await userEvent.click(screen.getByRole('button',{name:'Xác nhận ghi nhận'}));await waitFor(()=>expect(attempts).toBe(2));
  const posts=fetcher.mock.calls.filter(([,init])=>init?.method==='POST');expect(posts[0][1]?.body).toEqual(posts[1][1]?.body);expect(posts[0][1]?.headers).toEqual(posts[1][1]?.headers);
 });
 it('previews an inbox campaign and saves only a draft after review',async()=>{
  const fetcher=vi.mocked(fetch).mockImplementation(async(_input,init)=>init?.method==='POST'?json({id:'draft'}):json({customers:{content:[],totalPages:0,totalElements:0}}));const saved=vi.fn();
  render(<CampaignComposer token="admin" saved={saved}/>);await userEvent.type(screen.getByLabelText('Tiêu đề thông báo'),'Tin thật');await userEvent.type(screen.getByLabelText('Nội dung thông báo'),'Bộ sưu tập mới');await userEvent.click(screen.getByRole('checkbox',{name:/Tất cả khách/}));
  expect(screen.getAllByText('Tin thật')).toHaveLength(1);await userEvent.click(screen.getByRole('button',{name:'Xem lại bản nháp'}));expect(fetcher.mock.calls.some(([,init])=>init?.method==='POST')).toBe(false);await userEvent.click(screen.getByRole('button',{name:'Lưu bản nháp'}));await waitFor(()=>expect(saved).toHaveBeenCalled());
  const post=fetcher.mock.calls.find(([,init])=>init?.method==='POST')!;expect(post[0]).toBe('/api/v1/admin/campaigns');expect(JSON.parse(post[1]!.body as string)).toMatchObject({title:'Tin thật',message:'Bộ sưu tập mới',allCustomers:true,customerIds:[]});expect(fetcher.mock.calls.some(([url])=>String(url).includes('/send'))).toBe(false);
 });
 it('recovers a committed point grant after the customer drawer is reopened',async()=>{
  sessionStorage.setItem('neora:create:standalone:customer-membership:customer','aabbccdd-1234-4567-89ab-123456789abc');
  const fetcher=vi.mocked(fetch).mockImplementation(async input=>String(input).includes('/requests/')?json({id:'recorded-event',points_after:200,tier_after:'NEW'}):json({membership:{tier:'NEW',points:200},history:{content:[],totalElements:0,totalPages:0}}));
  render(<CustomerMembership token="admin" id="customer" owner changed={()=>{}}/>);
  await screen.findByText(/Yêu cầu trước đã thành công: recorded-event/);
  expect(screen.getByRole<HTMLButtonElement>('button',{name:'Tặng 200 điểm tri ân'}).matches(':disabled')).toBe(true);
  expect(fetcher.mock.calls.every(([,init])=>!init?.method)).toBe(true);
  await userEvent.click(screen.getByRole('button',{name:/Đã kiểm tra, quay lại/}));
  expect(sessionStorage.getItem('neora:create:standalone:customer-membership:customer')).toBeNull();
 });
 it('searches only permitted resources and opens the actual product from Ctrl+K',async()=>{
  const fetcher=vi.mocked(fetch).mockResolvedValue(json([product()]));setAdminToken('catalog');
  function Probe(){const admin=useAdmin();return <><button onClick={()=>admin.setCommandOpen(true)}>Open search</button><p>{admin.liveTarget?.id??'no-target'}</p><LiveCommandPalette/></>;}
  render(<AdminProvider><AdminAccessContext.Provider value={{scope:'CATALOG',actorId:'catalog',loading:false,error:null,can:permission=>permission==='products',retry:()=>{}}}><Probe/></AdminAccessContext.Provider></AdminProvider>);
  await userEvent.click(screen.getByRole('button',{name:'Open search'}));await userEvent.type(screen.getByRole('searchbox'),'dam');fireEvent.submit(screen.getByRole('searchbox').closest('form')!);await userEvent.click(await screen.findByRole('button',{name:/Đầm kiểm thử/}));expect(screen.getByText('p')).toBeTruthy();expect(fetcher.mock.calls.every(([input])=>String(input)==='/api/v1/admin/products')).toBe(true);expect(screen.queryByRole('dialog')).toBeNull();
 });
});
