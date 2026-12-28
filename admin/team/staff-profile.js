(() => {
 'use strict';
 const root=document.getElementById('staff-profile');
 if(!root)return;
 const sessions=window.AelitaStaffSession;
 const link=root.querySelector('a'),state=root.querySelector('p'),heading=root.querySelector('summary'),button=root.querySelector('button');
 const en=()=>document.documentElement.lang==='en'||new URLSearchParams(location.search).get('lang')==='en';
 let serial=0;
 async function refresh(){
  const seq=++serial, token=sessions?.read()?.crmToken;
  const t=(ru,eng)=>en()?eng:ru;
  heading.textContent=t('Личный кабинет сотрудника','Staff account');
  state.textContent=t('Войдите с учётной записью команды.','Sign in with your team account.');
  button.textContent=t('Обновить','Refresh');
  link.textContent=t('Вход для команды','Staff sign-in');
  button.hidden=!token;
  if(!token)return;
  state.textContent=t('Проверяем вход…','Checking your session…');
  try{
   const resp=await fetch('https://api.aelita-production.ru/crm',{method:'POST',cache:'no-store',redirect:'error',credentials:'omit',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'me'}),signal:AbortSignal.timeout(10000)});
   if(seq!==serial||sessions?.read()?.crmToken!==token)return;
   if(resp.status===401||resp.status===403){state.textContent=t('Войдите повторно.','Please sign in again.');return}
   if(!resp.ok)throw Error();
   const {user}=await resp.json();
   if(seq!==serial||sessions?.read()?.crmToken!==token)return;
   if(!user?.emailVerified||user.mustChange){state.textContent=t('Завершите подтверждение в CRM.','Finish verification in CRM.');return}
   const roles={viewer:t('Просмотр','Viewer'),admin:t('Администратор','Administrator'),owner:t('Владелец','Owner'),editor:t('Редактор','Editor')};
   state.textContent=[user.name||user.login||'CREW',roles[user.role]||user.role].filter(Boolean).join(' · ');
   link.textContent=t('Настройки и выход в CRM','Settings and sign-out in CRM');
  }catch{if(seq===serial)state.textContent=t('Не удалось проверить вход. Попробуйте снова.','Unable to check this session. Please try again.')}
 }
 root.addEventListener('toggle',()=>{if(root.open)refresh()});
 button.addEventListener('click',refresh);
 window.addEventListener('aelita-staff-session-changed',refresh);
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 if(en())heading.textContent='Staff account';
})();
