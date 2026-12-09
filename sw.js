const CACHE='xlbox-checker-v4';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./maskable-512.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
// Alleen de eigen bestanden (netwerk eerst, cache als reserve). De gegevens van GitHub gaan er altijd vers langs.
self.addEventListener('fetch',e=>{ if(e.request.method!=='GET' || new URL(e.request.url).origin!==self.location.origin) return;
  e.respondWith(fetch(e.request).then(r=>{ const cp=r.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)); return r; }).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html')))); });

// Meldingen van de checker (Web Push).
self.addEventListener('push',e=>{ let d={}; try{ d=e.data?e.data.json():{}; }catch(x){ d={title:'XLBox-checker',body:e.data?e.data.text():''}; }
  e.waitUntil(self.registration.showNotification(d.title||'XLBox-checker',{body:d.body||'',tag:d.tag||undefined,renotify:!!d.tag,
    icon:'./icon-192.png',badge:'./icon-192.png',data:{url:d.url||'./'},vibrate:[200,100,200,100,400]})); });
self.addEventListener('notificationclick',e=>{ e.notification.close(); const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    const eigen=new URL(url,self.location.href).origin===self.location.origin;
    if(eigen){ for(const c of cs){ if('focus' in c) return c.focus(); } }
    return self.clients.openWindow(url); })); });
// Vernieuwt de pushdienst het abonnement, dan meteen opnieuw aanmelden bij de checker.
self.addEventListener('pushsubscriptionchange',e=>{ e.waitUntil((async()=>{
  const k=await (await fetch('https://xlbox-checker.jimmyhonderd.workers.dev/push/sleutel')).json();
  const s=k.sleutel.replace(/-/g,'+').replace(/_/g,'/'); const bin=atob(s+'='.repeat((4-s.length%4)%4)); const u=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  const a=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u});
  await fetch('https://xlbox-checker.jimmyhonderd.workers.dev/push/aan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({abonnement:a.toJSON(),stil:true})});
})()); });
