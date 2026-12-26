export type ReportDataScope = 'BUSINESS' | 'QA' | 'ALL';
export function ReportScopeSelect({value,onChange}:{value:ReportDataScope;onChange:(value:ReportDataScope)=>void}){
 return <label className="form-field">Phạm vi dữ liệu<select className="select" aria-label="Phạm vi dữ liệu" value={value} onChange={event=>onChange(event.target.value as ReportDataScope)}><option value="BUSINESS">Kinh doanh (loại QA)</option><option value="QA">Chỉ QA kiểm thử</option><option value="ALL">Tất cả (gồm QA)</option></select></label>;
}
