require('dotenv').config();
const express=require('express'),mongoose=require('mongoose'),cookie=require('cookie-parser'),path=require('path'),bcrypt=require('bcryptjs');
const {User}=require('./models');
const app=express();
const frontendOrigin=(process.env.FRONTEND_URL||'').replace(/\/$/,'');
app.use((req,res,next)=>{
  const origin=req.get('Origin');
  if(origin&&origin===frontendOrigin){
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Access-Control-Allow-Credentials','true');
    res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type');
    res.setHeader('Vary','Origin');
  }
  if(req.method==='OPTIONS')return res.sendStatus(origin&&origin===frontendOrigin?204:403);
  next();
});
app.use(express.json(),cookie());
app.use('/uploads',express.static(path.join(__dirname,'uploads')));
app.use('/api',require('./routes'));
app.use(express.static(path.join(__dirname,'../frontend')));
app.use((e,req,res,next)=>res.status(e.status||500).json({error:e.message}));
mongoose.connect(process.env.MONGO_URI).then(async()=>{
  const {ADMIN_EMAIL:e,ADMIN_PASSWORD:p}=process.env;
  if(e&&p&&!await User.findOne({email:e.toLowerCase()}))
    await User.create({name:'College Help Desk',email:e,password:await bcrypt.hash(p,10),role:'admin',verified:true});
  const port=process.env.PORT||5000;
  app.listen(port,()=>console.log('Running on http://localhost:'+port));
}).catch(err=>console.error('DB error:',err.message));
