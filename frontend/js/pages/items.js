import {api} from '../api.js';import {state,esc,fdate,badge,catOptions,itemCard,guard,toast} from '../ui.js';
export async function dashboard(root){
  const [mine,claims]=await Promise.all([api('/items/mine'),api('/claims/mine')]);
  root.innerHTML=`<h2>Hi, ${esc(state.user.name)} ${state.user.verified?'✅ Verified':'<span class="badge Pending">Not verified yet</span>'}</h2>
  <div class="stats"><div class="card"><h2>${mine.filter(i=>i.type==='lost').length}</h2>Lost reports</div><div class="card"><h2>${mine.filter(i=>i.type==='found').length}</h2>Found reports</div>
  <div class="card"><h2>${claims.length}</h2>My claims</div></div>
  <p><a class="btn" href="#/report/lost">Report Lost</a> <a class="btn ok" href="#/report/found">Report Found</a> <a class="btn ghost" href="#/search">Search Items</a></p>
  <h3>My Reports</h3><div class="grid">${mine.map(itemCard).join('')||'<p class="mute">No reports yet.</p>'}</div>
  <h3>My Claims</h3>${claims.map(c=>`<a class="card" style="display:block;color:inherit" href="#/claim/${c._id}">${esc(c.item?.title)} ${badge(c.status)} <span class="mute">${fdate(c.createdAt)}</span></a>`).join('')||'<p class="mute">No claims yet.</p>'}`;
}
export function report(root,[type]){
  root.innerHTML=`<form class="card" id="f" style="max-width:560px;margin:auto"><h2>Report ${type==='lost'?'Lost':'Found'} Item</h2>
  <label>Item title</label><input name="title" required placeholder="e.g. Black Boat earbuds"><div class="row"><div><label>Category</label><select name="category">${catOptions()}</select></div>
  <div><label>Date ${type==='lost'?'lost':'found'}</label><input name="date" type="date" required max="${new Date().toISOString().slice(0,10)}"></div></div>
  <label>Location</label><input name="location" required placeholder="Library, Block A, Canteen..."><label>Description</label><textarea name="description" rows="3" placeholder="Colour, brand, marks... (don't write private ID numbers)"></textarea>
  <label>Photo (optional, max 5MB; compressed automatically)</label><input name="image" type="file" accept="image/*"><br><button>Submit</button></form>`;
  root.querySelector('#f').onsubmit=guard(async e=>{
    const fd=new FormData(e.target);fd.append('type',type);
    if(!fd.get('image').size)fd.delete('image');
    const r=await api('/items',{method:'POST',form:fd});
    toast(r.matches?`Submitted! ${r.matches} possible match(es) found 🎯`:'Report submitted');location.hash='#/item/'+r.item._id});
}
export async function search(root){
  root.innerHTML=`<h2>Search Items</h2><form class="card row" id="f"><div><label>Keyword</label><input name="q"></div>
  <div><label>Type</label><select name="type"><option value="">Lost & Found</option><option value="found">Found</option><option value="lost">Lost</option></select></div>
  <div><label>Category</label><select name="category">${catOptions('',true)}</select></div><div><label>Location</label><input name="location"></div>
  <div><label>From</label><input type="date" name="from"></div><div><label>To</label><input type="date" name="to"></div><button>Search</button></form><div id="res" class="grid"></div>`;
  const run=guard(async()=>{
    const p=new URLSearchParams([...new FormData(root.querySelector('#f'))].filter(([,v])=>v));
    const items=await api('/items?'+p);root.querySelector('#res').innerHTML=items.map(itemCard).join('')||'<p class="mute">Nothing found.</p>'});
  root.querySelector('#f').onsubmit=run;run();
}
export async function itemDetail(root,[id]){
  const {item:i,mine,matches}=await api('/items/'+id),adm=state.user.role==='admin';
  const canClaim=!mine&&!adm&&['Lost','Found'].includes(i.status);
  root.innerHTML=`<div class="card">${i.image?`<img class="big" src="${esc(i.image)}">`:''}<h2>${esc(i.title)} ${badge(i.status)}</h2>
  <p class="mute">${i.type.toUpperCase()} · ${esc(i.category)} · ${esc(i.location)} · ${fdate(i.date)} · by ${esc(i.user?.name)}${i.user?.enrollment?' ('+esc(i.user.enrollment)+')':''}</p>
  <p>${esc(i.description)||'<i>No description</i>'}</p>
  ${canClaim?`<form id="c"><label>Proof of ownership (describe unique marks, enrollment no., contents...)</label><textarea name="proof" rows="3" required></textarea><br><button>Send Claim Request</button></form>`:''}
  ${adm?`<p>Set status: ${['Lost','Found','Claim Pending','Approved','Returned'].map(s=>`<button class="ghost btn" data-s="${s}">${s}</button>`).join(' ')}</p>`:''}
  ${(mine||adm)?'<p><button class="btn bad" id="del">Delete report</button></p>':''}</div>
  ${matches.length?`<h3>🎯 Possible matches</h3><div class="grid">${matches.map(m=>itemCard(m.item).replace('<h4',`<b>${m.score}% match</b><h4`)).join('')}</div>`:''}`;
  root.querySelector('#c')?.addEventListener('submit',guard(async e=>{
    const c=await api('/claims',{method:'POST',body:{item:id,proof:new FormData(e.target).get('proof')}});location.hash='#/claim/'+c._id}));
  root.querySelectorAll('[data-s]').forEach(b=>b.onclick=guard(async()=>{await api(`/items/${id}/status`,{method:'PATCH',body:{status:b.dataset.s}});itemDetail(root,[id])}));
  root.querySelector('#del')?.addEventListener('click',guard(async()=>{if(confirm('Delete this report?')){await api('/items/'+id,{method:'DELETE'});location.hash='#/dashboard'}}));
}
