import {files,cacheName} from './assets.js'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,self.location),{cache:'reload'})))))
self.onmessage=e=>{if(e.data==='activate')self.skipWaiting()}
self.onactivate=e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(/^alli-on-ice-v[0-9.]+$/.test(key)&&key!==cacheName)await caches.delete(key)
  }
  await self.clients.claim()
})())
self.onfetch=e=>{
  const r=e.request
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope)||r.headers.has('range'))return
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName)
    const hit=await cache.match(r,{ignoreSearch:r.mode==='navigate'})
    if(hit)return hit
    try{return await fetch(r)}
    catch(error){
      if(r.mode==='navigate')return cache.match('./')
      throw error
    }
  })())
}
