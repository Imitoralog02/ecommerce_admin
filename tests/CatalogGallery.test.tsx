import {render,screen,waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {LiveProductsPage} from '../src/pages/LiveProductsPage';
import {setAdminToken} from '../src/api/adminSession';
import {json} from './fixtures';
import {product} from './managementFixtures';

it('refreshes the product cover in the list after saving its gallery',async()=>{
 let saved=false;
 vi.mocked(fetch).mockImplementation(async(input,init)=>{
  const url=String(input);
  if(url.endsWith('/admin/products'))return json([product({imagePath:`/api/v1/catalog-images/${saved?'new':'old'}`})]);
  if(url.includes('/products/metrics'))return json({products:[],warehouses:[],lowStockThreshold:5});
  if(url.includes('/product-sales'))return json([]);
  if(url.includes('/admin/catalog-images'))return json(['old','new'].map(id=>({id,url:'/api/v1/catalog-images/'+id,width:1,height:1,sizeBytes:100,archived:false})));
  if(url.endsWith('/products/p/images')){
   if(init?.method==='PUT'){saved=true;return json(['/api/v1/catalog-images/new']);}
   return json([`/api/v1/catalog-images/${saved?'new':'old'}`]);
  }
  throw Error('Unexpected '+url);
 });
 setAdminToken('owner');render(<LiveProductsPage/>);
 await screen.findByText('Đầm kiểm thử');await userEvent.click(screen.getByRole('button',{name:'Ảnh sản phẩm'}));
 const choices=await screen.findAllByRole('checkbox',{name:'Dùng trong sản phẩm'});
 await userEvent.click(choices[0]);await userEvent.click(choices[1]);
 await userEvent.click(screen.getByRole('button',{name:'Lưu thư viện ảnh'}));
 await waitFor(()=>expect(screen.getByAltText('Đầm kiểm thử').getAttribute('src')).toBe('/api/v1/catalog-images/new'));
});
