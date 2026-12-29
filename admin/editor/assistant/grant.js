(()=>{
'use strict';
const allow={
 'https://orgculture.ru':['culture','media'],'https://koroche-dance.ru':['koroche'],
 'https://yulia-bychkova-dance.devotedsnipe8.chatgpt.site':['bychkova'],
 'https://katya-abdulova.ru':['abdulova'],'https://katya-abdulova.devotedsnipe8.chatgpt.site':['abdulova'],
 'https://robot-kashtanka-teatr.devotedsnipe8.chatgpt.site':['kashtanka'],
 'https://robot-kostya-teatr.devotedsnipe8.chatgpt.site':['kostya'],
 'https://kashtanka-artist.ru':['kashtanka'],'https://robot-kostya.ru':['kostya']
};
if(!opener||top!==self||location.origin!=='https://aelita-production.ru')return;
const token=()=>localStorage.getItem('aelita_admin_token'),status=document.getElementById('status'),grant=document.getElementById('grant');
let port,session='',timer,active,left=12,expires=0;
function revoke(){
 session='';active?.ctl.abort();clearTimeout(timer);port?.close();grant.disabled=true;status.textContent='Доступ закрыт.';
}
document.getElementById('cancel').onclick=()=>{revoke();window.close()};
addEventListener('pagehide',revoke);
addEventListener('storage',()=>{if(session&&session!==token())revoke()});
addEventListener('message',event=>{
 if(port||event.source!==opener||!Object.hasOwn(allow,event.origin)||event.data?.type!=='proof-join-v1'||!allow[event.origin].includes(event.data.project)||!event.ports[0])return;
 port=event.ports[0];document.getElementById('host').textContent=event.origin+' · '+event.data.project;
 status.textContent='Убедитесь, что запросили доступ на этом сайте.';grant.disabled=false;
 grant.onclick=async()=>{
  if(grant.disabled)return;
  grant.disabled=true;const current=token();
  try{
   if(!current)throw Error();
   const d=await AelitaAI.api({action:'ai_config_get'},current);
   if(current!==token()||!d.effectiveEnabled||!d.keyConfigured)throw Error();
  }catch{status.textContent='Проверьте вход администратора, ключ и активацию ИИ в Аэлите.';grant.disabled=false;return}
  session=current;expires=Date.now()+600000;timer=setTimeout(revoke,600000);
  status.textContent='Вернитесь в редактор. Оставьте окно открытым.';
  port.onmessage=async({data:msg})=>{
   if(!session||token()!==session||Date.now()>=expires){revoke();return}
   if(msg?.stop){if(active?.id===msg.id)active.ctl.abort();return}
   const {id,data}=msg||{};
   if(typeof id!=='string'||id.length>70||!data||active||!left)return port.postMessage({id,error:'limit'});
   const ctl=new AbortController();active={id,ctl};
   try{
    if(!['translate','edit','adapt','update','shorten','check','back'].includes(data.action)||JSON.stringify(data).length>8500||ProofDesk.blocked(JSON.stringify(data)))throw Error();
    left--;status.textContent='Осталось запросов в этом окне · '+left;
    const text=await ProofDesk.glm(data,ctl.signal,token);
    if(!ctl.signal.aborted&&session===token())port.postMessage({id,text});
   }catch{port.postMessage({id,error:'unavailable'})}finally{active=null}
  };
  port.postMessage('approved');
 };
});
for(const site of Object.keys(allow))opener.postMessage('proof-init-v1',site);
})();
