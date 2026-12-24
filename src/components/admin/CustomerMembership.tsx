import { useCallback,useState } from 'react';
import { platformGet,platformSave } from '../../api/adminPlatform';
import type { Page } from '../../api/adminPlatform';
import { useAdminResource } from '../../hooks/useAdminResource';
import { useAdminMutation } from '../../hooks/useAdminMutation';
import { ResourceError } from './AdminPage';
import { Badge } from '../ui/Badge';
import { Pagination } from './WorkspaceUi';
import { formatDateTime } from '../../utils/format';
import { useCreationRequest } from '../../hooks/useCreationRequest';
import { CreationStatus } from './CreationStatus';

interface Membership {membership:{tier:string;points:number};history:Page<{id:string;actor_id:string;delta:number;reason:string;points_after:number;tier_after:string;created_at:string}>}
export function CustomerMembership({token,id,owner,changed}:{token:string;id:string;owner:boolean;changed:()=>void}) {
  const [page,setPage]=useState(0),[submission,setSubmission]=useState<{key:string;delta:number;tier:string|null;reason:string}|null>(null);
  const load=useCallback((signal:AbortSignal)=>platformGet<Membership>(token,`/admin/customers/${encodeURIComponent(id)}/membership?page=${page}`,signal),[token,id,page]);
  const {result,reload}=useAdminResource(load),action=useAdminMutation();
  const creation=useCreationRequest(token,owner?'customer-membership':null,id);
  return <section className="workspace-detail-section"><h3>Thành viên & điểm tri ân</h3><CreationStatus request={creation} done={()=>{reload();changed();}}/><p className="workspace-secondary">Hạng do quản trị phân loại. Điểm tri ân được lưu có lịch sử; chưa quy đổi thành tiền hoặc mã giảm giá.</p>{result.state==='loading'?<p role="status">Đang tải thông tin thành viên…</p>:result.state==='error'?<ResourceError error={result.error} reload={reload}/>:<><div className="admin-inline"><Badge tone={result.data.membership.tier==='VIP'?'warning':'info'}>{result.data.membership.tier}</Badge><strong>{result.data.membership.points.toLocaleString('vi-VN')} điểm</strong></div>
    {owner&&<form className="admin-form" onSubmit={event=>{event.preventDefault();const data=new FormData(event.currentTarget);setSubmission({key:creation.key()!,delta:0,tier:String(data.get('tier')),reason:String(data.get('reason')).trim()});}}><fieldset disabled={action.busy||submission!==null||creation.blocked}><label className="form-field">Hạng thành viên<select name="tier" className="select" key={result.data.membership.tier} defaultValue={result.data.membership.tier}>{['NEW','SILVER','GOLD','VIP'].map(tier=><option key={tier}>{tier}</option>)}</select></label><label className="form-field">Lý do phân hạng<input className="input" name="reason" required minLength={3} maxLength={500}/></label><div className="admin-inline"><button className="btn btn-secondary">Xem lại thay đổi hạng</button><button type="button" className="btn btn-secondary" onClick={()=>setSubmission({key:creation.key()!,delta:200,tier:null,reason:'Tặng 200 điểm tri ân từ quản trị'})}>Tặng 200 điểm tri ân</button></div></fieldset></form>}
    {submission&&<div className="return-callout"><strong>{submission.delta?`Cộng ${submission.delta} điểm`:`Đổi hạng thành ${submission.tier}`}</strong><p>{submission.reason}</p><div className="admin-inline"><button className="btn btn-primary" disabled={action.busy} onClick={()=>void action.run(signal=>platformSave(token,`/admin/customers/${encodeURIComponent(id)}/membership`,'POST',{delta:submission.delta,tier:submission.tier,reason:submission.reason},signal,submission.key),()=>{creation.complete();setSubmission(null);reload();changed();})}>{action.busy?'Đang ghi nhận…':'Xác nhận ghi nhận'}</button><button className="btn btn-ghost" disabled={action.busy} onClick={()=>setSubmission(null)}>Hủy</button></div></div>}{action.error&&<p role="alert" className="return-error">{action.error} Thử lại sẽ dùng cùng mã yêu cầu để tránh cộng điểm lặp.</p>}
    <div className="admin-list">{result.data.history.content.map(event=><article key={event.id} className="return-callout"><strong>{event.delta?`+${event.delta} điểm`:`Phân hạng ${event.tier_after}`}</strong><p>{event.reason}</p><small>{formatDateTime(event.created_at)} · Số dư sau thao tác: {event.points_after}</small></article>)}</div>{!result.data.history.totalElements?<p className="workspace-secondary">Chưa có thao tác thành viên.</p>:<Pagination page={page} totalPages={result.data.history.totalPages} onChange={setPage} summary={`${result.data.history.totalElements} thao tác`}/>}</>}
  </section>;
}

