/* Local creator tools: inactive unless enabled from the personal console.
   No server privileges or shared game state are involved. */
(async()=>{
 'use strict';
 const MODE='fun.impossible-room.creator.mode.v1',MAIN='fun.impossible-room.v1',ASTRO='fun.impossible-room.astro.v1',P1='fun.impossible-room.eclipse.v4',P2='fun.impossible-room.eclipse2.v1',CRYST='fun.impossible-room.eclipse.cryst.v1',FIN='fun.impossible-room.eclipse.fin2.v1';
 const active=()=>{try{return localStorage.getItem(MODE)==='on'}catch{return false}};
 const root=new URL('.',document.currentScript.src),relative=location.pathname.slice(root.pathname.length).replace(/^\/+|\/+$/g,'');
 // Personal deep link: the secret remains in the URL fragment, not HTTP requests.
 const pass=location.hash.match(/^#vip=([A-Za-z0-9_-]{32})$/);
 if(pass){try{
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pass[1]))),b=>b.toString(16).padStart(2,'0')).join('');
   if(digest==='8bd6deda20f1f1d3fad2b20d1875e492aad78bd8f04f655ad4c06ea9ee5ae3ca'){
     localStorage.setItem(MODE,'on');
     history.replaceState(history.state,'',location.pathname+location.search);
   }
 }catch{}}
 if(!active())return;
 const isHub=relative===''||relative==='index.html';
 const read=k=>{try{const x=JSON.parse(localStorage.getItem(k)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}};
 const assign=(k,value)=>[k,JSON.stringify(value)];
 const write=entries=>{const before=entries.map(([k])=>[k,localStorage.getItem(k)]);try{for(const [k,v] of entries){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}}catch(e){try{for(const [k,v] of before){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}}catch{}throw e}};
 const go=path=>location.assign(new URL(path,root).href);
 const stage=(m,n)=>{m.stage=Math.max(Number.isInteger(m.stage)&&m.stage>=0&&m.stage<=8?m.stage:0,n);m.journalStage=Math.max(Number.isInteger(m.journalStage)&&m.journalStage>=0&&m.journalStage<=8?m.journalStage:0,m.stage);return m};
 const solved=(old,state,count)=>({state:state.slice(),count:old&&old.solved&&Number.isInteger(old.count)&&old.count>=0?old.count:count,solved:true});
 const grid='0111011011100011010111111'.split('').reduce((n,v,i)=>n+(v==='1'?(1<<i):0),0);
 const hubSolutions=[
  {ring:4,mirror:1,turns:4},
  {vote:[1,1,1],attempts:1,traces:3},
  {locks:7,clutch:false,cycle:[]},
  {pans:[2,1,2,2,1]},
  {route:[1,0,2,1,3,2]},
  {digits:[6,1,8]},
  {gridMask:grid}
 ];
 function skip(){
  if(!active())return;
  const m=read(MAIN),a=read(ASTRO),n=Number.isInteger(m.stage)&&m.stage>=0&&m.stage<=8?m.stage:0;
  if(isHub){
    if(n<7){Object.assign(m,hubSolutions[n]);if(n===1){m.masks=Array.isArray(m.masks)?[...new Set([...m.masks,7])]:[7]}write([assign(MAIN,stage(m,n+1))]);go('./');return}
    if(n===7){const p=Number.isInteger(a.phase)?Math.max(0,Math.min(2,a.phase)):0;go(['astres/','astres/etoile.html','astres/midi.html'][p]);return}
    go('eclipse/');return;
  }
  if(relative==='astres'||relative==='astres/index.html'){
    a.encounter=solved(a.encounter,[2,2,2],6);a.phase=Math.max(1,Number.isInteger(a.phase)?Math.min(3,a.phase):0);write([assign(MAIN,stage(m,7)),assign(ASTRO,a)]);go('astres/etoile.html');return
  }
  if(relative==='astres/etoile.html'){
    a.star=solved(a.star,[1,1,1,1,1],7);a.phase=Math.max(2,Number.isInteger(a.phase)?Math.min(3,a.phase):0);write([assign(MAIN,stage(m,7)),assign(ASTRO,a)]);go('astres/midi.html');return
  }
  if(relative==='astres/midi.html'){
    a.noon=solved(a.noon,[0,4,0],8);a.phase=3;write([assign(MAIN,stage(m,8)),assign(ASTRO,a)]);go('eclipse/');return
  }
  if(relative==='eclipse'||relative==='eclipse/index.html'){
    const p=read(P2),one=read(P1);
    // The visible phase, rather than a stale checkpoint, determines what to skip.
    const phase2=document.getElementById('ph2')?.hidden===false;
    if(!phase2){const next=Number.isInteger(p.lamps)&&p.lamps>=0&&p.lamps<=65535&&Array.isArray(p.hist)?{...p,open:true}:{lamps:37528,hist:[],open:true};write([assign(MAIN,stage(m,8)),assign(P1,{...solved(one,[2,1,1,1,1],7),hist:[]}),assign(P2,next)]);go('eclipse/');return}
    if(p.lamps===65535){go('./');return}
    write([assign(MAIN,stage(m,8)),assign(P2,{lamps:65535,hist:[2,4,5,6,7,9,10,13,14],open:true}),[CRYST,null],[FIN,null]]);go('eclipse/');return
  }
 }
 if(!['','index.html','astres','astres/index.html','astres/etoile.html','astres/midi.html','eclipse','eclipse/index.html'].includes(relative))return;
 const header=document.querySelector('header');if(!header)return;
 const wrap=document.createElement('span');wrap.id='creator-tools';wrap.style.cssText='display:inline-flex;align-items:center;gap:4px;white-space:nowrap;margin-left:auto;max-width:100%;';
 const prevWrap=header.style.flexWrap;header.style.flexWrap='wrap';
 const btn=document.createElement('button');btn.type='button';btn.textContent='VIP · Passer';btn.title='Résoudre et passer uniquement cette énigme';btn.setAttribute('aria-label','VIP : passer cette énigme');
 const off=document.createElement('button');off.type='button';off.textContent='×';off.title='Désactiver le mode créatrice';off.setAttribute('aria-label','Désactiver le mode créatrice');
 const style='min-height:36px;font:12px system-ui,sans-serif;letter-spacing:0;padding:5px 8px;border:1px solid #827253;border-radius:4px;color:#d4be86;background:#252b24;cursor:pointer;flex:none;';
 btn.style.cssText=style;off.style.cssText=style;
 btn.addEventListener('click',()=>{try{skip()}catch{btn.textContent='Stockage bloqué';btn.setAttribute('aria-label','Le stockage local est bloqué')}});off.addEventListener('click',()=>{try{localStorage.removeItem(MODE)}catch{}wrap.remove();header.style.flexWrap=prevWrap});
 wrap.append(btn,off);header.append(wrap);
})();
