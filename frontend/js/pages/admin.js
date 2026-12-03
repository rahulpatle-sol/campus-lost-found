import {api} from '../api.js';import {esc,fdate,badge,guard} from '../ui.js';
export async function adminDashboard(root){
  const [s,claims,users,items]=await Promise.all([api('/admin/stats'),api('/claims'),api('/admin/users'),api('/items')]);
  root.innerHTML=`<h2>Help Desk Dashboard</h2><div class="stats">${[['Lost',s.lost],['Found',s.found],['Pending claims',s.pending],['Returned',s.returned],['Students',s.students]].map(([l,v])=>`<div class="card"><h2>${v}</h2>${l}</div>`).join('')}</div>
  <h3>Claims</h3><div class="card" style="overflow:auto"><table><tr><th>Item</th><th>Student</th><th>Status</th><th>Date</th><th></th></tr>
  ${claims.map(c=>`<tr><td>${esc(c.item?.title)}</td><td>${esc(c.claimant?.name)} <small class="mute">${esc(c.claimant?.enrollment)}</small></td><td>${badge(c.status)}</td><td>${fdate(c.createdAt)}</td><td><a href="#/claim/${c._id}">Open / Chat</a></td></tr>`).join('')||'<tr><td>No claims</td></tr>'}</table></div>
  <h3>Students (verify identity)</h3><div class="card" style="overflow:auto"><table><tr><th>Name</th><th>Enrollment</th><th>Email</th><th></th></tr>
  ${users.map(u=>`<tr><td>${esc(u.name)}</td><td>${esc(u.enrollment)}</td><td>${esc(u.email)}</td><td><button class="btn ${u.verified?'bad':'ok'}" data-u="${u.id}" data-v="${u.verified?0:1}">${u.verified?'Unverify':'Verify'}</button></td></tr>`).join('')}</table></div>
  <h3>All Reports / History</h3><div class="card" style="overflow:auto"><table><tr><th>Item</th><th>Type</th><th>Status</th><th>Date</th></tr>
  ${items.map(i=>`<tr><td><a href="#/item/${i._id}">${esc(i.title)}</a></td><td>${i.type}</td><td>${badge(i.status)}</td><td>${fdate(i.createdAt)}</td></tr>`).join('')}</table></div>`;
  root.querySelectorAll('[data-u]').forEach(b=>b.onclick=guard(async()=>{await api(`/admin/users/${b.dataset.u}/verify`,{method:'PATCH',body:{verified:b.dataset.v==='1'}});adminDashboard(root)}));
}
