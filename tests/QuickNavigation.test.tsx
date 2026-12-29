import {render,screen,within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {expect,it,vi} from 'vitest';
import {AdminProvider} from '../src/context/AdminContext';
import {useAdmin} from '../src/context/adminStore';
import {LiveStorefrontPage} from '../src/pages/LiveStorefrontPage';
import {LivePromotionsPage} from '../src/pages/LivePromotionsPage';
import {setAdminToken} from '../src/api/adminSession';
import {json} from './fixtures';

it.each(['app_storefront','promotions'] as const)('allows changing tabs after quick navigation to %s',async page=>{
 vi.mocked(fetch).mockImplementation(async input=>String(input).includes('/directory?')?json({customers:{content:[],totalElements:0,totalPages:0}}):json([]));setAdminToken('owner');
 function Entry(){const nav=useAdmin();return <><button onClick={()=>nav.setLiveTarget({page,id:'new'})}>Mở từ tạo nhanh</button>{page==='app_storefront'?<LiveStorefrontPage/>:<LivePromotionsPage/>}</>;}
 render(<AdminProvider><Entry/></AdminProvider>);
 await userEvent.click(screen.getByRole('button',{name:'Mở từ tạo nhanh'}));
 const group=within(screen.getByRole('group',{name:page==='app_storefront'?'Nội dung app':'Loại khuyến mãi'}));
 const target=group.getByRole('button',{name:page==='app_storefront'?'Banner':'Flash sale'});
 await userEvent.click(target);expect(target.getAttribute('aria-pressed')).toBe('true');
});
