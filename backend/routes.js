const router=require('express').Router(),bcrypt=require('bcryptjs'),jwt=require('jsonwebtoken'),multer=require('multer'),fs=require('fs'),path=require('path');
const {User,Item,Claim,Notification}=require('./models');
const sharp=require('sharp');
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024}});
const w=f=>(req,res,next)=>Promise.resolve(f(req,res,next)).catch(next);
const fail=(s,msg)=>{const e=new Error(msg);e.status=s;throw e};
const secret=()=>process.env.JWT_SECRET||'dev_secret';
const notify=(user,text,link)=>Notification.create({user,text,link});
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

const auth=w(async(req,res,next)=>{
  try{const {id}=jwt.verify(req.cookies.token,secret());req.user=await User.findById(id)}catch{}
  if(!req.user)fail(401,'Please login');next();
});
const admin=(req,res,next)=>req.user.role==='admin'?next():res.status(403).json({error:'Admin only'});

async function saveImage(file){
  if(!file)return '';
  const image=await sharp(file.buffer,{limitInputPixels:40000000}).rotate()
    .resize({width:1280,height:1280,fit:'inside',withoutEnlargement:true})
    .webp({quality:80,effort:4}).toBuffer();
  const cloudinaryKeys=['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET'];
  const configured=cloudinaryKeys.filter(key=>process.env[key]);
  if(configured.length&&configured.length!==cloudinaryKeys.length)
    fail(503,'Image storage is not fully configured. Set all Cloudinary environment variables.');
  if(configured.length===cloudinaryKeys.length){
    const c=require('cloudinary').v2;
    c.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET});
    return new Promise((ok,no)=>c.uploader.upload_stream({folder:'campus-lost-found',resource_type:'image',format:'webp'},(e,r)=>e?no(e):ok(r.secure_url)).end(image));
  }
  if(process.env.RENDER)fail(503,'Image storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in Render.');
  const name=Date.now()+'.webp',directory=path.join(__dirname,'uploads');
  fs.mkdirSync(directory,{recursive:true});
  fs.writeFileSync(path.join(directory,name),image);return '/uploads/'+name;
}

// smart matching: category + location + date + description words
const words=s=>new Set((s||'').toLowerCase().match(/[a-z0-9]{3,}/g)||[]);
function score(a,b){
  let s=0;
  if(a.category===b.category)s+=40;
  const la=(a.location||'').toLowerCase(),lb=(b.location||'').toLowerCase();
  if(la&&lb&&(la.includes(lb)||lb.includes(la)))s+=20;
  const days=Math.abs(new Date(a.date)-new Date(b.date))/864e5;if(days<=3)s+=15;else if(days<=10)s+=8;
  const A=words(a.title+' '+a.description),B=words(b.title+' '+b.description);
  s+=Math.min(25,[...A].filter(x=>B.has(x)).length*8);return s;
}
async function findMatches(item){
  const others=await Item.find({type:item.type==='lost'?'found':'lost',category:item.category,status:{$in:['Lost','Found']}}).populate('user','name');
  return others.map(o=>({item:o,score:score(item,o)})).filter(x=>x.score>=55).sort((a,b)=>b.score-a.score).slice(0,5);
}

// ---- auth ----
const cookieOptions=()=>({httpOnly:true,sameSite:process.env.FRONTEND_URL?'none':'lax',secure:!!process.env.FRONTEND_URL});
const setCookie=(res,u)=>res.cookie('token',jwt.sign({id:u._id},secret(),{expiresIn:'7d'}),{...cookieOptions(),maxAge:7*864e5});
const pub=u=>({id:u._id,name:u.name,email:u.email,enrollment:u.enrollment,role:u.role,verified:u.verified});
router.post('/auth/register',w(async(req,res)=>{
  const {name,email,password,enrollment}=req.body;
  if(!name||!email||!password||!enrollment)fail(400,'All fields required');
  if(password.length<6)fail(400,'Password min 6 chars');
  if(await User.findOne({email:email.toLowerCase()}))fail(400,'Email already registered');
  const u=await User.create({name,email,enrollment,password:await bcrypt.hash(password,10)});
  setCookie(res,u);res.json(pub(u));
}));
router.post('/auth/login',w(async(req,res)=>{
  const u=await User.findOne({email:(req.body.email||'').toLowerCase()});
  if(!u||!await bcrypt.compare(req.body.password||'',u.password))fail(400,'Invalid email or password');
  setCookie(res,u);res.json(pub(u));
}));
router.post('/auth/logout',(req,res)=>{res.clearCookie('token',cookieOptions());res.json({ok:true})});
router.get('/auth/me',auth,(req,res)=>res.json(pub(req.user)));

// ---- items ----
router.post('/items',auth,upload.single('image'),w(async(req,res)=>{
  const {type,title,category,location,date,description}=req.body;
  if(!['lost','found'].includes(type)||!title||!category||!location||!date)fail(400,'Missing fields');
  const item=await Item.create({type,title,category,location,date,description,image:await saveImage(req.file),
    status:type==='lost'?'Lost':'Found',user:req.user._id});
  const matches=await findMatches(item);
  for(const {item:o,score:s} of matches){
    await notify(req.user._id,`Possible match (${s}%): "${o.title}" at ${o.location}`,`#/item/${o._id}`);
    await notify(o.user._id,`Possible match (${s}%) for your report "${o.title}": "${item.title}"`,`#/item/${item._id}`);
  }
  if(matches.length)for(const a of await User.find({role:'admin'}))await notify(a._id,`Auto-match: "${item.title}" ↔ "${matches[0].item.title}"`,`#/item/${item._id}`);
  res.json({item,matches:matches.length});
}));
router.get('/items',auth,w(async(req,res)=>{
  const {type,category,location,from,to,q,status}=req.query,f={};
  if(type)f.type=type;if(category)f.category=category;if(status)f.status=status;
  if(location)f.location=new RegExp(esc(location),'i');
  if(q)f.title=new RegExp(esc(q),'i');
  if(from||to)f.date={...(from&&{$gte:from}),...(to&&{$lte:to})};
  res.json(await Item.find(f).sort('-createdAt').populate('user','name'));
}));
router.get('/items/mine',auth,w(async(req,res)=>res.json(await Item.find({user:req.user._id}).sort('-createdAt'))));
router.get('/items/:id',auth,w(async(req,res)=>{
  const item=await Item.findById(req.params.id).populate('user','name enrollment');
  if(!item)fail(404,'Not found');
  const mine=String(item.user._id)===String(req.user._id),adm=req.user.role==='admin';
  const out=item.toObject();if(!mine&&!adm)out.user={name:item.user.name}; // keep private details hidden
  res.json({item:out,mine,matches:(mine||adm)?await findMatches(item):[]});
}));
router.patch('/items/:id/status',auth,admin,w(async(req,res)=>{
  const item=await Item.findByIdAndUpdate(req.params.id,{status:req.body.status},{new:true});
  await notify(item.user,`Status of "${item.title}" is now ${item.status}`,`#/item/${item._id}`);res.json(item);
}));
router.delete('/items/:id',auth,w(async(req,res)=>{
  const item=await Item.findById(req.params.id);if(!item)fail(404,'Not found');
  if(String(item.user)!==String(req.user._id)&&req.user.role!=='admin')fail(403,'Not allowed');
  await item.deleteOne();res.json({ok:true});
}));

// ---- claims (chat style) ----
const canSee=(c,u)=>u.role==='admin'||String(c.claimant._id||c.claimant)===String(u._id);
router.post('/claims',auth,w(async(req,res)=>{
  if(!req.user.verified)fail(403,'Your account is not verified yet. Visit the Help Desk to get verified.');
  const item=await Item.findById(req.body.item);if(!item)fail(404,'Item not found');
  if(String(item.user)===String(req.user._id))fail(400,'You cannot claim your own report');
  if(await Claim.findOne({item:item._id,claimant:req.user._id,status:'Pending'}))fail(400,'Claim already pending');
  const claim=await Claim.create({item:item._id,claimant:req.user._id,proof:req.body.proof,
    messages:[{from:req.user._id,name:req.user.name,text:req.body.proof||'Claim submitted'}]});
  if(['Lost','Found'].includes(item.status)){item.status='Claim Pending';await item.save()}
  for(const a of await User.find({role:'admin'}))await notify(a._id,`New claim by ${req.user.name} for "${item.title}"`,`#/claim/${claim._id}`);
  res.json(claim);
}));
router.get('/claims/mine',auth,w(async(req,res)=>res.json(await Claim.find({claimant:req.user._id}).sort('-createdAt').populate('item','title status'))));
router.get('/claims',auth,admin,w(async(req,res)=>res.json(await Claim.find().sort('-createdAt').populate('item','title status type').populate('claimant','name enrollment'))));
router.get('/claims/:id',auth,w(async(req,res)=>{
  const c=await Claim.findById(req.params.id).populate('item').populate('claimant','name email enrollment verified');
  if(!c||!canSee(c,req.user))fail(404,'Not found');res.json(c);
}));
router.post('/claims/:id/messages',auth,w(async(req,res)=>{
  const c=await Claim.findById(req.params.id).populate('item','title');
  if(!c||!canSee(c,req.user))fail(404,'Not found');
  if(!req.body.text)fail(400,'Empty message');
  c.messages.push({from:req.user._id,name:req.user.role==='admin'?'Help Desk':req.user.name,text:req.body.text});await c.save();
  if(req.user.role==='admin')await notify(c.claimant,`Help Desk replied on your claim for "${c.item.title}"`,`#/claim/${c._id}`);
  else for(const a of await User.find({role:'admin'}))await notify(a._id,`${req.user.name} sent a message on "${c.item.title}"`,`#/claim/${c._id}`);
  res.json(c);
}));
router.patch('/claims/:id',auth,admin,w(async(req,res)=>{ // action: approve | reject | return
  const c=await Claim.findById(req.params.id).populate('item');if(!c)fail(404,'Not found');
  const map={approve:['Approved','Approved'],reject:['Rejected',null],return:['Returned','Returned']};
  const m=map[req.body.action];if(!m)fail(400,'Bad action');
  c.status=m[0];c.messages.push({from:req.user._id,name:'Help Desk',text:`Claim ${m[0].toLowerCase()}.${req.body.note?' '+req.body.note:''}`});await c.save();
  if(m[1])c.item.status=m[1];
  else if(!await Claim.countDocuments({item:c.item._id,status:'Pending'}))c.item.status=c.item.type==='lost'?'Lost':'Found';
  await c.item.save();await notify(c.claimant,`Your claim for "${c.item.title}" was ${m[0].toLowerCase()}`,`#/claim/${c._id}`);
  res.json(c);
}));

// ---- notifications ----
router.get('/notifications',auth,w(async(req,res)=>res.json(await Notification.find({user:req.user._id}).sort('-createdAt').limit(50))));
router.post('/notifications/read',auth,w(async(req,res)=>{await Notification.updateMany({user:req.user._id},{read:true});res.json({ok:true})}));

// ---- admin ----
router.get('/admin/stats',auth,admin,w(async(req,res)=>{
  const [lost,found,pending,returned,students]=await Promise.all([Item.countDocuments({type:'lost'}),Item.countDocuments({type:'found'}),
    Claim.countDocuments({status:'Pending'}),Item.countDocuments({status:'Returned'}),User.countDocuments({role:'student'})]);
  res.json({lost,found,pending,returned,students});
}));
router.get('/admin/users',auth,admin,w(async(req,res)=>res.json((await User.find({role:'student'}).sort('-createdAt')).map(pub))));
router.patch('/admin/users/:id/verify',auth,admin,w(async(req,res)=>{
  const u=await User.findByIdAndUpdate(req.params.id,{verified:!!req.body.verified},{new:true});
  await notify(u._id,u.verified?'Your account is verified. You can now submit claims.':'Your verification was removed.','#/dashboard');res.json(pub(u));
}));
module.exports=router;
