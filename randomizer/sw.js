'use strict';
// This worker is restricted to the public randomizer directory.
const CACHE='ap-randomizer-1.1.0-1-apk-1.0.1';
const base=self.registration.scope;
const paths=['./','./legal.html','./legal-en.html','./legal.css','./manifest-ru.webmanifest','./manifest-en.webmanifest','./app-icon.png','./icon-192.png','./icon-512.png'];
const files=new Set(paths.map(p=>new URL(p,base).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll([...files].map(url=>new Request(url,{cache:'reload',credentials:'omit',redirect:'error'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('ap-randomizer-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const u=new URL(event.request.url);u.search='';u.hash='';
 const url=u.href===new URL('index.html',base).href?base:u.href;
 if(!files.has(url))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(url,{cache:'no-cache',credentials:'omit',redirect:'error'});
   if(response.ok){
    if(!url.endsWith('/')||(await response.clone().text()).includes('name="application-version"')){
     try{await cache.put(url,response.clone())}catch{}
     return response
    }
   }
   return (await cache.match(url))||response
  }catch{return (await cache.match(url))||Response.error()}
 })())
});
