import { useState } from 'react';
import { ChevronDown,ChevronRight,FolderTree } from 'lucide-react';
import { platformDelete } from '../../api/adminPlatform';
import type { Category } from '../../api/adminPlatform';
import { Badge } from '../ui/Badge';
import { ConfirmAction } from './PlatformControls';
import { EmptyResults,SearchField,WorkspaceMetrics } from './WorkspaceUi';
import { matchesSearch } from '../../utils/search';
import { ExportButton } from './LiveTools';

export function CategoryTree({token,rows,edit,reload}:{token:string;rows:Category[];edit:(row:Category)=>void;reload:()=>void}) {
  const [collapsed,setCollapsed]=useState<string[]>([]),[query,setQuery]=useState('');
  const children=(id:string|null)=>rows.filter(row=>row.parent_id===id||id===null&&row.parent_id!==null&&!rows.some(parent=>parent.id===row.parent_id)).sort((a,b)=>a.position-b.position||a.name.localeCompare(b.name,'vi'));
  const visible=new Set<string>();rows.filter(row=>matchesSearch(query,row.name,row.description)).forEach(row=>{let current:Category|undefined=row;while(current&&!visible.has(current.id)){visible.add(current.id);current=rows.find(parent=>parent.id===current!.parent_id);}});
  function renderBranch(parent:string|null,depth:number,ancestors:Set<string>):React.ReactNode {
    return children(parent).filter(row=>!ancestors.has(row.id)&&(!query||visible.has(row.id))).map(row=>{
      const hasChildren=children(row.id).length>0,open=Boolean(query)||!collapsed.includes(row.id);
      return <div key={row.id}><div className="live-category-row" style={{paddingLeft:16+depth*24}}><div className="workspace-identity">{hasChildren?<button className="icon-btn" aria-label={`${open?'Thu gọn':'Mở rộng'} ${row.name}`} aria-expanded={open} onClick={()=>setCollapsed(values=>open?[...values,row.id]:values.filter(id=>id!==row.id))}>{open?<ChevronDown size={16}/>:<ChevronRight size={16}/>}</button>:<FolderTree size={18} aria-hidden="true"/>}<div><strong>{row.name}</strong><div className="workspace-secondary">{row.description||'Chưa có mô tả'} · Thứ tự {row.position}</div></div></div><span>{row.product_count??0} sản phẩm</span><Badge tone={row.visible?'success':'neutral'} dot>{row.visible?'Hiển thị':'Đã ẩn'}</Badge><div className="workspace-row-actions"><button className="btn btn-secondary" onClick={()=>edit(row)}>Sửa {row.name}</button><ConfirmAction label={`Xóa ${row.name}`} explanation="Chỉ xóa được danh mục không còn sản phẩm và danh mục con." action={signal=>platformDelete(token,`/admin/categories/${encodeURIComponent(row.id)}`,signal)} done={reload} danger/></div></div>{hasChildren&&open&&renderBranch(row.id,depth+1,new Set([...ancestors,row.id]))}</div>;
    });
  }
  return <><WorkspaceMetrics items={[{label:'Tổng danh mục',value:rows.length,hint:'Bao gồm danh mục con'},{label:'Đang hiển thị',value:rows.filter(row=>row.visible).length,hint:'Trong điều hướng app',tone:'success'},{label:'Danh mục gốc',value:children(null).length,hint:'Cấp đầu tiên'},{label:'Đã ẩn',value:rows.filter(row=>!row.visible).length,hint:'Không xuất hiện trong điều hướng'}]}/><section className="card workspace-section"><div className="workspace-section-heading"><div><h2>Cây danh mục</h2><p>Sắp theo thứ tự hiển thị; mở rộng để xem danh mục con.</p></div><ExportButton filename="danh-muc.csv" headers={['ID','Tên','Danh mục cha','Số sản phẩm','Thứ tự','Hiển thị']} load={async()=>rows.filter(row=>visible.has(row.id)).map(row=>[row.id,row.name,rows.find(parent=>parent.id===row.parent_id)?.name??'',row.product_count??0,row.position,row.visible?'Có':'Không'])}/></div><div className="workspace-filters"><SearchField label="Tìm danh mục" placeholder="Tên hoặc mô tả danh mục…" value={query} onChange={setQuery}/><button className="btn btn-ghost" onClick={()=>setCollapsed([])}>Mở rộng tất cả</button><button className="btn btn-ghost" onClick={()=>setCollapsed(rows.map(row=>row.id))}>Thu gọn tất cả</button></div>{renderBranch(null,0,new Set())}{!visible.size&&<EmptyResults description="Chưa có danh mục khớp từ khóa." reset={()=>setQuery('')}/>}</section></>;
}
