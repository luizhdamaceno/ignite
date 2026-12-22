/* sw.js — service worker do Ignite: abre sem internet. VERSION é trocada na montagem do pacote (montar.py escreve sw_publicar.js).
   v35.10 (segurança): só cuida dos arquivos do próprio app (lista FILES), na própria origem; grava cada um uma vez só (sem a parte "?…",
   que enchia o cache com cópias); só apaga caches do Ignite (luizhdamaceno.github.io é a mesma origem para todos os sites da conta);
   a instalação baixa os arquivos direto da rede (sem cópia velha do navegador). Rede primeiro; com mais de 3 s ou sem sinal, abre do cache. */
const VERSION="ficha-v35-18",PREFIXO="ficha-",FILES=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png"];
const RAIZ=new URL("./",self.location.href),CONHECIDOS=new Set(FILES.map(f=>new URL(f,RAIZ).pathname));
self.addEventListener("install",e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION&&x.startsWith(PREFIXO)).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const q=e.request;if(q.method!=="GET")return;
  const u=new URL(q.url),chave=u.origin+u.pathname;if(u.origin!==RAIZ.origin||!CONHECIDOS.has(u.pathname))return;/* o resto segue direto para a rede */
  const net=fetch(q).then(r=>{if(r&&r.ok&&r.type==="basic"&&!r.redirected){const c=r.clone();caches.open(VERSION).then(x=>x.put(chave,c)).catch(()=>{})}return r});
  const fall=()=>caches.open(VERSION).then(c=>c.match(chave)).then(r=>r||(q.mode==="navigate"?caches.open(VERSION).then(c=>c.match(new URL("./index.html",RAIZ).href)):undefined));
  e.respondWith(new Promise(res=>{let done=false;const go=r=>{if(!done&&r){done=true;res(r)}};
    const tm=setTimeout(()=>fall().then(r=>r?go(r):net.then(go,()=>{})),3000);
    net.then(r=>{clearTimeout(tm);if(r.ok)go(r);else fall().then(c=>go(c||r))/* servidor com erro: abre o que já está guardado */},()=>{clearTimeout(tm);fall().then(r=>go(r||Response.error()))})}));
  e.waitUntil(net.catch(()=>{}))});
