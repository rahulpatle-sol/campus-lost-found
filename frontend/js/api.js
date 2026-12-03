export async function api(path,{method='GET',body,form}={}){
  const o={method,headers:{},credentials:'same-origin'};
  if(form)o.body=form;else if(body){o.headers['Content-Type']='application/json';o.body=JSON.stringify(body)}
  const r=await fetch('/api'+path,o),d=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(d.error||'Something went wrong'),{status:r.status});
  return d;
}
