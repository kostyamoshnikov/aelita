(function () {
  'use strict';
  var KEY='aelita_staff_session_v1', CRM='aelita_crm_session_v1', ADMIN='aelita_admin_token', memory=null;
  function read(){
    for(var i=0;i<2;i++){try { var raw=(i?sessionStorage:localStorage).getItem(KEY);if(raw){var x=JSON.parse(raw);if(x&&typeof x.crmToken==='string')return x;} } catch (_) {}}
    return memory;
  }
  function set(x){
    var value={crmToken:x.token||x.crmToken||'',adminToken:x.adminToken||'',user:x.user||null};memory=null;
    try { localStorage.setItem(CRM,value.crmToken);if(value.adminToken)localStorage.setItem(ADMIN,value.adminToken);else localStorage.removeItem(ADMIN);localStorage.setItem(KEY,JSON.stringify(value));sessionStorage.removeItem(KEY); }
    catch(_){try{[KEY,CRM,ADMIN].forEach(function(k){localStorage.removeItem(k);});}catch(_){}try{sessionStorage.setItem(KEY,JSON.stringify(value));}catch(_){memory=value;}}
    return value;
  }
  function clear(){memory=null;for(var i=0;i<2;i++){try{var s=i?sessionStorage:localStorage;[KEY,CRM,ADMIN].forEach(function(k){s.removeItem(k);});}catch(_){}}}
  function adminScope(){
    var token;
    try{token=localStorage.getItem(ADMIN);}catch(_){return null;}
    if(!token)return null;
    if(!token.startsWith('as1_'))return 'legacy';
    var value=read();
    return value?.adminToken===token&&value.user?.id ? 'staff:'+value.user.id : null;
  }
  window.AelitaStaffSession={key:KEY,read:read,set:set,clear:clear,adminScope:adminScope};
  window.addEventListener('storage',function(e){
    if(e.key!==KEY&&e.key!==null)return;
    var old=null,next=null;try{old=e.oldValue&&JSON.parse(e.oldValue);next=e.newValue&&JSON.parse(e.newValue);}catch(_){}
    if(!next||!old||next.crmToken!==old.crmToken){memory=null;try{sessionStorage.removeItem(KEY);}catch(_){}window.dispatchEvent(new CustomEvent('aelita-staff-session-changed'));if(window.location&&typeof window.location.reload==='function')window.location.reload();}
  });
}());

(function () {
  'use strict';
  if (!/^\/admin(?:\/|$)/.test(location.pathname)) return;
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = '/assets/admin-language-v1.css';
  const translation = document.createElement('script');
  translation.src = '/assets/admin-language-v1.js?v=audit-261222a';
  document.head.append(style, translation);
}());
