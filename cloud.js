/* Freedome Planner: online save (Supabase, publishable key only; all access goes through fp_* functions) */
'use strict';
const Cloud=(()=>{
 const URL_='https://bkjsprihnjauwkwvikao.supabase.co',KEY='sb_publishable_OteYDXojTIvCY7cC8TTX1g_jb6EdWqZ';
 const H={apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'};
 async function rpc(f,body){
  let r;
  try{r=await fetch(URL_+'/rest/v1/rpc/'+f,{method:'POST',headers:H,body:JSON.stringify(body)});}
  catch(e){const err=new Error('offline');err.code='offline';throw err;}
  const txt=await r.text();
  if(!r.ok){const err=new Error(txt);err.code=txt.includes('no_access')?'no_access':txt.includes('too_big')?'too_big':(r.status===404||txt.includes('Could not find'))?'no_db':'error';throw err;}
  return txt?JSON.parse(txt):null;
 }
 return{
  create:(name,data)=>rpc('fp_create',{p_name:name,p_data:data}),
  get:(id,key)=>rpc('fp_get',{p_id:id,p_key:key}),
  stamp:(id,key)=>rpc('fp_stamp',{p_id:id,p_key:key}),
  save:(id,key,name,data)=>rpc('fp_save',{p_id:id,p_key:key,p_name:name,p_data:data}),
  links:(id,owner,editOn,viewOn,reset)=>rpc('fp_links',{p_id:id,p_owner:owner,p_edit_on:editOn,p_view_on:viewOn,p_reset:!!reset}),
  del:(id,owner)=>rpc('fp_delete',{p_id:id,p_owner:owner})
 };
})();
