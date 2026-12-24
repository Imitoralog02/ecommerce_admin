import { CategoryTree } from '../components/admin/CategoryTree';
import { Drawer } from '../components/ui/Drawer';
import { useCallback, useState } from 'react';
import { platformGet, platformSave } from '../api/adminPlatform';
import type { Category } from '../api/adminPlatform';
import { AdminPage, ResourceError } from '../components/admin/AdminPage';
import { RecordForm } from '../components/admin/PlatformControls';
import { formNumber, formText } from '../utils/platformForms';
import { useAdminResource } from '../hooks/useAdminResource';
function Categories({ token }: { token: string }) {
  const load = useCallback((signal: AbortSignal) => platformGet<Category[]>(token, '/admin/categories', signal), [token]); const { result, reload } = useAdminResource(load); const [editor, setEditor] = useState<{ item: Category | null } | null>(null);
  return <><div className="admin-toolbar"><button className="btn btn-secondary" onClick={reload}>Tải lại danh mục</button><button className="btn btn-primary" onClick={() => setEditor({ item: null })}>Thêm danh mục</button></div>{result.state === 'error' ? <ResourceError error={result.error} reload={reload} /> : result.state === 'loading' ? <p role="status">Đang tải…</p> : <>
    {editor && <Drawer open onClose={()=>setEditor(null)} title={editor.item?'Sửa danh mục':'Thêm danh mục'}><RecordForm key={editor.item?.id ?? 'new'} creating={!editor.item} token={token} createScope={editor.item ? null : 'category'} fields={[{ name: 'name', label: 'Tên danh mục', required: true, value: editor.item?.name, max: 100 }, { name: 'parentId', label: 'Danh mục cha', type: 'select', value: editor.item?.parent_id, options: [{ value: '', label: 'Danh mục gốc' }, ...result.data.filter(row => row.id !== editor.item?.id).map(row => ({ value: row.id, label: row.name }))] }, { name: 'description', label: 'Mô tả', type: 'textarea', value: editor.item?.description, max: 2000 }, { name: 'position', label: 'Thứ tự', type: 'number', value: editor.item?.position ?? 0, max: 10000 }, { name: 'visible', label: 'Hiện trong danh sách danh mục của app', type: 'checkbox', value: editor.item?.visible ?? true }]} save={(data, signal, key) => platformSave(token, `/admin/categories${editor.item ? `/${encodeURIComponent(editor.item.id)}` : ''}`, editor.item ? 'PUT' : 'POST', { name: formText(data, 'name'), parentId: formText(data, 'parentId') || null, description: formText(data, 'description'), position: formNumber(data, 'position'), visible: data.has('visible') }, signal, key)} saved={() => { setEditor(null); reload(); }} /></Drawer>}
    <CategoryTree token={token} rows={result.data} edit={row=>setEditor({item:row})} reload={reload}/><p className="return-muted">Ẩn danh mục chỉ gỡ khỏi danh sách điều hướng; sản phẩm vẫn theo trạng thái mở bán riêng. Đổi tên danh mục cập nhật nhóm của sản phẩm.</p></>}
  </>;
}
export function LiveCategoriesPage() { return <AdminPage title="Danh mục NÉORA" description="Quản lý danh mục, phân cấp và thứ tự từ backend.">{token => <Categories token={token} />}</AdminPage>; }
