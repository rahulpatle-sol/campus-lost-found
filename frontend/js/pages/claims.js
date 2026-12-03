import {api} from '../api.js';import {state,esc,fdate,badge,guard} from '../ui.js';
export async function myClaims(root){
  const cs=await api('/claims/mine');root.innerHTML='<h2>My Claims</h2>'+(cs.map(c=>`<a class="card" style="display:block;color:inherit" href="#/claim/${c._id}">${esc(c.item?.title)} ${badge(c.status)} <span class="mute">${fdate(c.createdAt)}</span></a>`).join('')||'<p class="mute">No claims yet.</p>');
}
export async function claimChat(root,[id]){
  const c=await api('/claims/'+id),adm=state.user.role==='admin',me=String(state.user.id);
  const open=c.status==='Pending'||c.status==='Approved';
  root.innerHTML=`<div class="card"><h2>Claim: <a href="#/item/${c.item._id}">${esc(c.item.title)}</a> ${badge(c.status)}</h2>
  <p class="mute">Claimant: ${esc(c.claimant.name)} · Enrollment: ${esc(c.claimant.enrollment)} · ${c.claimant.verified?'✅ verified':'not verified'}</p>
  <div class="chat" id="chat">${c.messages.map(m=>`<div class="msg ${String(m.from)===me?'me':''}"><small>${esc(m.name)} · ${new Date(m.at).toLocaleString()}</small>${esc(m.text)}</div>`).join('')}</div>
  ${open?`<form id="m" class="row" style="margin-top:10px"><input name="text" placeholder="Type a message..." required style="flex:4"><button>Send</button></form>`:''}
  ${adm&&c.status==='Pending'?`<p><button class="btn ok" data-a="approve">Approve</button> <button class="btn bad" data-a="reject">Reject</button></p>`:''}
  ${adm&&c.status==='Approved'?`<p><button class="btn ok" data-a="return">Mark as Returned</button></p>`:''}</div>`;
  const chat=root.querySelector('#chat');chat.scrollTop=chat.scrollHeight;
  root.querySelector('#m')?.addEventListener('submit',guard(async e=>{await api(`/claims/${id}/messages`,{method:'POST',body:{text:new FormData(e.target).get('text')}});claimChat(root,[id])}));
  root.querySelectorAll('[data-a]').forEach(b=>b.onclick=guard(async()=>{
    const note=b.dataset.a==='reject'?prompt('Reason (optional)')||'':'';
    await api('/claims/'+id,{method:'PATCH',body:{action:b.dataset.a,note}});claimChat(root,[id])}));
}
export async function notifications(root){
  const ns=await api('/notifications');root.innerHTML='<h2>Notifications</h2>'+(ns.map(n=>`<a class="note ${n.read?'':'new'}" style="display:block;color:inherit" href="${esc(n.link||'#/dashboard')}">${esc(n.text)} <small class="mute">${new Date(n.createdAt).toLocaleString()}</small></a>`).join('')||'<p class="mute">Nothing yet.</p>');
  await api('/notifications/read',{method:'POST'});
}
