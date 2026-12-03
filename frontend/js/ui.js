export const state={user:null};
export const CATEGORIES=['ID Card','Mobile Phone','Wallet','Books','Laptop','Keys','Earbuds','Other'];
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const fdate=d=>d?new Date(d).toLocaleDateString():'';
export const badge=s=>`<span class="badge ${esc(s).replace(' ','.')}">${esc(s)}</span>`;
export function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.style.display='block';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',2800)}
export const catOptions=(sel='',all=false)=>(all?'<option value="">All categories</option>':'')+CATEGORIES.map(c=>`<option ${c===sel?'selected':''}>${c}</option>`).join('');
export const itemCard=i=>`<a class="card item" href="#/item/${i._id}" style="color:inherit">
  ${i.image?`<img src="${esc(i.image)}" alt="">`:'<img alt="">'}<h4 style="margin:8px 0 4px">${esc(i.title)}</h4>
  ${badge(i.status)} <span class="badge" style="background:var(--pri)">${i.type}</span>
  <p class="mute" style="margin:6px 0 0">${esc(i.category)} · ${esc(i.location)} · ${fdate(i.date)}</p></a>`;
// safe async wrapper for form handlers
export const guard=fn=>async e=>{e?.preventDefault?.();try{await fn(e)}catch(err){toast(err.message)}};
