const m=require('mongoose'),S=m.Schema,R=t=>({type:S.Types.ObjectId,ref:t});
exports.User=m.model('User',new S({name:String,email:{type:String,unique:true,lowercase:true},password:String,enrollment:String,
  role:{type:String,default:'student'},verified:{type:Boolean,default:false}},{timestamps:true}));
// status: Lost | Found | Claim Pending | Approved | Returned
exports.Item=m.model('Item',new S({type:String,title:String,category:String,location:String,date:Date,description:String,image:String,
  status:String,user:R('User')},{timestamps:true}));
exports.Claim=m.model('Claim',new S({item:R('Item'),claimant:R('User'),proof:String,status:{type:String,default:'Pending'},
  messages:[{from:R('User'),name:String,text:String,at:{type:Date,default:Date.now}}]},{timestamps:true}));
exports.Notification=m.model('Notification',new S({user:R('User'),text:String,link:String,read:{type:Boolean,default:false}},{timestamps:true}));
