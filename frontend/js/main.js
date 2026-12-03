import {api} from './api.js';import {state,toast} from './ui.js';
import * as auth from './pages/auth.js';import * as items from './pages/items.js';import * as claims from './pages/claims.js';import {adminDashboard} from './pages/admin.js';
const routes={'':[auth.home],home:[auth.home],login:[auth.login],register:[auth.register],dashboard:[items.dashboard,'student'],report:[items.report,'student'],
  search:[items.search,'any'],item:[items.itemDetail,'any'],claims:[claims.myClaims,'student'],claim:[claims.claimChat,'any'],notifications:[claims.notifications,'any'],admin:[adminDashboard,'admin']};
async function nav(){
  const u=state.user;let n=0;
  if(u)try{n=(await api('/notifications')).filter(x=>!x.read).length}catch{}
  document.getElementById('nav').innerHTML=`<b>🎒 Lost & Found</b><a href="#/home">Home</a>`+(u?
    (u.role==='admin'?'<a href="#/admin">Dashboard</a>':'<a href="#/dashboard">Dashboard</a><a href="#/report/lost">Report Lost</a><a href="#/report/found">Report Found</a><a href="#/claims">My Claims</a>')+
    `<a href="#/search">Search</a><a href="#/notifications">🔔${n?` <span class="dot">${n}</span>`:''}</a><a href="#" id="out">Logout (${u.name.split(' ')[0]})</a>`:'<a href="#/login">Login</a><a href="#/register">Register</a>');
  document.getElementById('out')?.addEventListener('click',async e=>{e.preventDefault();await api('/auth/logout',{method:'POST'});state.user=null;location.hash='#/login';route()});
}
async function route(){
  const [name='',...params]=location.hash.replace(/^#\/?/,'').split('/'),[fn,need]=routes[name]||routes[''],root=document.getElementById('app');
  if(need&&!state.user){location.hash='#/login';return}
  if(need==='admin'&&state.user.role!=='admin'||need==='student'&&state.user.role==='admin'){location.hash=state.user.role==='admin'?'#/admin':'#/dashboard';return}
  await nav();
  try{await fn(root,params)}catch(e){if(e.status===401){state.user=null;location.hash='#/login'}else root.innerHTML=`<div class="card">⚠️ ${e.message}</div>`}
}
window.addEventListener('hashchange',route);
route();
try{state.user=await api('/auth/me');await route()}catch{}
