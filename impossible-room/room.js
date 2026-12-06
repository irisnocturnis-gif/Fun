(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const stores = 'fun.impossible-room.v1';
  const labels = ['A', 'B', 'C'];
  const truths = ['Sans avis', 'Vrai', 'Faux'];
  const scenes = [
    ['01 / ACCORD', 'Le Seuil', 'Le seuil lit deux bagues. Aligne le cuivre sur 4 et son reflet sur 1. La manivelle entraîne les deux ; le miroir ne déplace que le reflet.', 'Coupe du seuil · double cadran'],
    ['02 / VERDICT', 'Le Registre', 'Ici, chaque inscription prétend dire la vérité sur sa voisine. Donne-leur un verdict cohérent. Le registre ne tolère aucune contradiction.', 'Registre à trois inscriptions'],
    ['03 / SORTIE', 'Les Verrous', 'Ouvre les trois verrous. Chaque levier inverse son verrou et le suivant : A entraîne B, B entraîne C, C entraîne A.', 'Plan des trois verrous'],
    ['DOSSIER CLOS', 'Dehors.', 'La salle n’avait pas besoin que tu obéisses à toutes ses règles. Elle avait besoin que quelqu’un sache lesquelles remettre en question.', 'Issue reconnue · dehors']
  ];
  const secrets = [
    ['L’Anneau sans origine', 'Le premier cran porte les traces de six passages. Aucun n’a été gravé en premier.'],
    ['Les Archives en négatif', 'Sous le registre, deux dossiers identiques se contredisent jusque dans le paraphe. Ils portent tous deux le tampon « Dernière version ».'],
    ['Le Plancher témoin', 'Une rayure suit le contour de la salle et revient exactement sous le pied qui l’a commencée.']
  ];
  const badge = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
  const hints = [
    'Règle d’abord le cuivre. Le miroir te laisse ensuite déplacer le reflet sans bouger le cuivre.',
    'À partir de A, suis ce que chaque plaque impose à la suivante. Vérifie aussi l’hypothèse opposée.',
    'Au départ, tu as zéro verrou ouvert. Combien d’ouvertures un levier double peut-il ajouter ou retirer ?'
  ];
  const blank = () => ({stage:0, ring:0, mirror:0, turns:0, vote:[0,0,0], attempts:0, masks:[], traces:0, locks:0, clutch:false, cycle:[], slips:0, found:[], paused:false});
  let s = blank();
  try {
    const saved = JSON.parse(localStorage.getItem(stores) || 'null');
    if(saved && typeof saved === 'object'){
      const inRange = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
      for(const [k,max] of Object.entries({stage:3, ring:5, mirror:2, turns:6, attempts:999, traces:3, locks:7, slips:999})){
        if(inRange(saved[k],max)) s[k]=saved[k];
      }
      for(const k of ['clutch','paused']) if(typeof saved[k]==='boolean') s[k]=saved[k];
      if(Array.isArray(saved.vote) && saved.vote.length===3 && saved.vote.every(v=>inRange(v,2))) s.vote=saved.vote.slice();
      for(const [k,max] of Object.entries({masks:7,cycle:2,found:2})){
        if(Array.isArray(saved[k])) s[k]=[...new Set(saved[k].filter(v=>inRange(v,max)))];
      }
    }
  } catch { /* La salle fonctionne aussi sans stockage. */ }
  const store = () => { try { localStorage.setItem(stores,JSON.stringify(s)); } catch { /* navigation privée */ } };
  const lower = () => (s.ring + 1 + 2*s.mirror) % 6;
  const aligned = () => s.ring===4 && lower()===1;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => motion.matches || s.paused;
  let announce = '';
  let askReset = false;
  function found(id) {
    if(s.found.includes(id)) return '';
    s.found.push(id);
    return ' Une anomalie s’est inscrite dans le carnet.';
  }
  function el(name, cls, label) {
    const n=document.createElement(name);
    if(cls) n.className=cls;
    if(label!==undefined) n.textContent=label;
    return n;
  }
  function control(label, action, {primary=false,wide=false,pressed,disabled=false,accessible}={}) {
    const n=el('button','control'+(primary?' primary':'')+(wide?' wide':''),label);
    n.type='button'; n.dataset.action=action; n.disabled=disabled;
    if(pressed!==undefined) n.setAttribute('aria-pressed',String(pressed));
    if(accessible) n.setAttribute('aria-label',accessible);
    return n;
  }
  function panel(text,parent) { parent.append(el('p','readout',text)); }
  function group(parent,items,three=false) {
    const row=el('div','controls-grid'+(three?' three':''));
    row.append(...items); parent.append(row);
  }
  function archive() {
    $('secret-count').textContent=s.found.length+' / '+secrets.length;
    const f=$('finds'); f.replaceChildren();
    if(!s.found.length) f.append(el('p','', 'Il n’y a encore rien dans la marge.'));
    for(const id of s.found) {
      const row=el('p');row.append(el('strong','',badge[id]+' · '+secrets[id][0]),el('br'),document.createTextNode(secrets[id][1]));f.append(row);
    }
  }
  function show(shift=false, previous='') {
    const phase=scenes[s.stage];
    $('panel-index').textContent=phase[0]; $('panel-title').textContent=phase[1]; $('panel-copy').textContent=phase[2];
    $('caption').textContent=phase[3]; $('plate-index').textContent=s.stage===3?'SORTIE':('0'+(s.stage+1)+' / 03');
    const m=$('motion');
    m.textContent=motion.matches?'Mouvement : réduit (système)':s.paused?'Mouvement : coupé':'Mouvement : normal';
    m.disabled=motion.matches; m.setAttribute('aria-pressed', String(still()));
    document.querySelectorAll('[data-step]').forEach(li=>{
      const i=+li.dataset.step;
      if(i===s.stage) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current');
      li.classList.toggle('complete',i<s.stage);
    });
    const pane=$('controls'); pane.replaceChildren();
    if(s.stage===0) {
      panel('Cuivre : '+s.ring+' / 4    Reflet : '+lower()+' / 1',pane);
      group(pane,[
        control('Tourner le cuivre','ring'),
        control('Décaler le miroir','mirror'),
        control('Vérifier le seuil','calibrate',{primary:true,wide:true}),
        control('Demander un indice','hint',{wide:true})
      ]);
    }
    if(s.stage===1) {
      for(let i=0;i<3;i++){
        const row=el('div','vote-row');
        row.append(el('span','',labels[i]+' · '+['« B est vraie. »','« C est vraie. »','« A est fausse. »'][i]),
          control(truths[s.vote[i]],'vote'+i,{accessible:'Plaque '+labels[i]+' : '+truths[s.vote[i]]}));
        pane.append(row);
      }
      group(pane,[control('Déposer le verdict','submit',{primary:true}),control('Demander un indice','hint')]);
      if(s.attempts) {
        const audit=el('p','proof','Audit du registre : déroule les deux hypothèses à partir de A.');
        pane.append(audit);
        group(pane,[control('Supposer A vraie','trace1',{pressed:!!(s.traces&1)}),control('Supposer A fausse','trace2',{pressed:!!(s.traces&2)})]);
      }
      if(s.traces===3) {
        pane.append(el('p','proof','Aucune branche ne revient avec sa valeur de départ. Que faut-il inscrire ?'));
        group(pane,[
          control('Aucun verdict cohérent','reject',{primary:true}),
          control('Plusieurs verdicts','accept')
        ]);
      }
    }
    if(s.stage===2) {
      const read=labels.map((v,i)=>v+' '+(s.locks&(1<<i)?'ouvert':'fermé')).join(' · ');
      panel(read+(s.clutch?' · liaison débrayée':'') ,pane);
      group(pane,labels.map((v,i)=>control('Levier '+v,'lock'+i)),true);
      group(pane,[
        control(s.clutch?'Réembrayer':'Débrayer un levier','clutch',{pressed:s.clutch}),
        control('Tester la porte','door',{primary:true}),
        control('Demander un indice','hint',{wide:true})
      ]);
    }
    if(s.stage===3) {
      panel('Sortie admise. La marge du carnet, elle, est toujours ouverte.',pane);
      group(pane,[control('Rentrer dans la salle','again',{primary:true,wide:true})]);
    }
    const status=$('status');
    if(status.textContent!==announce) status.textContent=announce;
    archive();
    syncArt();
    if(shift) $('panel-title').focus();
    else if(previous) {
      const next=pane.querySelector('button[data-action="'+previous+'"]');
      if(next) next.focus({preventScroll:true});
    }
  }
  $('controls').addEventListener('click',e=>{
    const action=e.target.closest('button[data-action]')?.dataset.action;
    if(!action) return;
    let shift=false;
    announce='';
    if(action==='hint') announce=hints[s.stage];
    if(s.stage===0) {
      if(action==='ring'){
        s.ring=(s.ring+1)%6; s.turns=Math.min(6,s.turns+1);
        announce=aligned()?'Les deux index s’accordent.':'Le reflet accompagne le cuivre.';
        if(s.turns===6 && s.mirror===0 && s.ring===0) announce+=found(0);
      } else if(action==='mirror'){
        s.mirror=(s.mirror+1)%3;
        announce=aligned()?'Les deux index s’accordent.':'Seul le reflet a bougé.';
      } else if(action==='calibrate'){
        if(aligned()){s.stage=1;shift=true;announce='Le seuil te laisse passer.';}
        else announce=s.ring!==4?'Le cuivre n’est pas à son repère.':'Le cuivre est en place ; le reflet ne l’est pas.';
      }
    } else if(s.stage===1) {
      if(action.startsWith('vote')){
        const i=+action.slice(-1);s.vote[i]=(s.vote[i]+1)%3;
        announce='Plaque '+labels[i]+' : '+truths[s.vote[i]]+'.';
      } else if(action==='submit'){
        if(s.vote.includes(0)) announce='Le registre demande un verdict pour chaque plaque.';
        else{
          const bits=s.vote.map(v=>v===1);
          const broken=[bits[0]!==bits[1],bits[1]!==bits[2],bits[2]===bits[0]];
          const mask=bits.reduce((a,v,i)=>a+(v?1<<i:0),0);
          const counterpart=s.masks.includes(mask^7);
          if(!s.masks.includes(mask))s.masks.push(mask);
          s.attempts=Math.min(999,s.attempts+1);
          announce='Contradiction : '+broken.map((b,i)=>b?labels[i]:'').filter(Boolean).join(', ')+'. L’audit est ouvert.';
          if(counterpart)announce+=found(1);
        }
      } else if(action==='trace1' && s.attempts) {
        s.traces|=1; announce='A vraie entraîne B vraie, puis C vraie. Or C affirme que A est fausse.';
      } else if(action==='trace2' && s.attempts) {
        s.traces|=2; announce='A fausse entraîne B fausse, puis C fausse. Mais la phrase de C, « A est fausse », est alors vraie.';
      } else if(action==='reject' && s.traces===3) {
        s.stage=2; shift=true; announce='Objection admise. La salle relâche un cran de trop.';
      } else if(action==='accept') announce='Les deux hypothèses testées se contredisent. Elles ne constituent pas deux verdicts.';
    } else if(s.stage===2) {
      if(action==='clutch'){
        s.clutch=!s.clutch;s.cycle=[];
        announce=s.clutch?'Le prochain geste n’inversera qu’un seul verrou.':'Les commandes sont de nouveau solidaires.';
      } else if(action.startsWith('lock')) {
        const i=+action.slice(-1);
        const j=(i+1)%3;
        if(!s.clutch && s.locks===0) s.cycle=[];
        s.locks^=(1<<i);
        if(s.clutch){s.clutch=false;s.cycle=[];announce='Seul le verrou '+labels[i]+' a changé.';}
        else {
          s.locks^=(1<<j);
          s.cycle.push(i);
          announce='Les verrous '+labels[i]+' et '+labels[j]+' ont changé.';
          if(s.locks===0 && s.cycle.length===3 && new Set(s.cycle).size===3) announce+=found(2);
          if(s.cycle.length>=3)s.cycle=[];
        }
      } else if(action==='door'){
        if(s.locks===7){s.stage=3;shift=true;announce='La pièce te reconnaît une sortie.';}
        else {s.slips=Math.min(999,s.slips+1);announce='La porte demande trois verrous ouverts. Ils doivent tous l’être en même temps.';}
      }
    } else if(action==='again'){restart();return;}
    store(); show(shift,action);
  });
  function restart(){
    const keep=s.found.slice(),paused=s.paused;
    s=blank();s.found=keep;s.paused=paused;
    askReset=false;$('restart').textContent='Recommencer';
    announce='Le seuil est revenu à son état de départ. Le carnet est conservé.';
    store();show(true);
  }
  $('restart').addEventListener('click',()=>{
    if(askReset){restart();return;}
    askReset=true;
    $('restart').textContent='Confirmer le retour';
    $('status').textContent='Appuie à nouveau pour revenir au début. Le carnet sera conservé.';
  });
  $('motion').addEventListener('click',()=>{s.paused=!s.paused;store();show();});
  motion.addEventListener('change',()=>show());
  const NS='http://www.w3.org/2000/svg';
  function svg(tag, attrs, content) {
    const e=document.createElementNS(NS,tag);
    for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
    if(content!==undefined)e.textContent=content;
    return e;
  }
  const model=$('diagram');
  const brass='#c1a17f', jade='#abc1af', dim='#667e70', dark='#263830';
  const layout=(x,y,r,a)=>[x+r*Math.sin(a),y-r*Math.cos(a)];
  const art={phase:-1,nodes:{},pose:[0,60,0,0,0],target:[0,60,0,0,0],handle:0,last:0,elapsed:0};
  function shape(tag,attrs,t,parent=model){const n=svg(tag,attrs,t);parent.append(n);return n;}
  function hand(radius,color) {
    const g=shape('g',{});
    shape('line',{x1:320,y1:193,x2:320,y2:193-radius,stroke:color,'stroke-width':3,'stroke-linecap':'round'},undefined,g);
    shape('path',{d:'M315 '+(197-radius)+' L320 '+(188-radius)+' L325 '+(197-radius)+' Z',fill:color},undefined,g);
    return g;
  }
  function layers() {
    model.replaceChildren();art.nodes={};art.phase=s.stage;
    if(s.stage===0){
      for(const r of [69,53,35])shape('circle',{cx:320,cy:193,r,stroke:dim,fill:'none','stroke-width':1});
      for(let i=0;i<6;i++) {
        const [x,y]=layout(320,193,78,i*Math.PI/3);
        shape('text',{x,y:y+4,'text-anchor':'middle',class:'plate-text'},String(i));
      }
      shape('path',{d:'M273 134Q320 78 367 134 M273 253Q320 304 367 253',stroke:brass,'stroke-width':1,fill:'none'});
      art.nodes.left=hand(54,brass);art.nodes.right=hand(36,jade);
      shape('circle',{cx:320,cy:193,r:5,fill:brass});
    } else if(s.stage===1) {
      art.nodes.thread=[];
      const p=[[320,138],[379,216],[261,216]];
      for(let i=0;i<3;i++) {
        art.nodes.thread.push(shape('path',{fill:'none',stroke:i===2?brass:dim,'stroke-width':2,'stroke-linecap':'round'}));
      }
      art.nodes.cards=p.map(([x,y],i)=>{
        const g=shape('g',{});
        const tile=shape('rect',{x:x-18,y:y-18,width:36,height:36,rx:2,fill:dark,stroke:brass},undefined,g);
        shape('text',{x,y:y+5,'text-anchor':'middle',fill:jade,'font-size':14,'font-family':'monospace'},labels[i],g);
        return tile;
      });
      art.points=p;
    } else if(s.stage===2){
      art.nodes.latches=[];
      for(let i=0;i<3;i++){
        const y=157+i*36;
        shape('rect',{x:258,y:y-8,width:124,height:16,rx:3,fill:dark,stroke:dim});
        shape('text',{x:247,y:y+4,'text-anchor':'middle',class:'plate-text'},labels[i]);
        art.nodes.latches.push(shape('rect',{x:259,y:y-3,width:104,height:6,rx:2,fill:i===1?jade:brass}));
      }
    } else {
      shape('path',{d:'M273 232 320 251 367 232 367 167 320 146 273 167Z',fill:'#45584e',stroke:jade,'stroke-width':1.5});
      shape('path',{d:'M294 223 320 233 346 223 346 175 320 164 294 175Z',fill:'#627b6b',stroke:brass});
      art.nodes.open=shape('path',{d:'M320 233 346 223 346 256 320 268Z',fill:'#718b7a',opacity:'.43'});
    }
  }
  function draw(){
    const n=art.nodes,p=art.pose;
    if(s.stage===0){
      n.left.setAttribute('transform','rotate('+p[0]+' 320 193)');
      n.right.setAttribute('transform','rotate('+p[1]+' 320 193)');
    } else if(s.stage===1){
      for(let i=0;i<3;i++){
        const [x,y]=art.points[i],[a,b]=art.points[(i+1)%3];
        const w=still()?0:Math.sin(art.elapsed/3600+i*2)*4;
        n.thread[i].setAttribute('d','M'+x+' '+y+' Q'+((x+a)/2+ (320-(x+a)/2)*.24+w)+' '+((y+b)/2+(180-(y+b)/2)*.24-w)+' '+a+' '+b);
        n.cards[i].setAttribute('fill',s.vote[i]===1?'#43574a':s.vote[i]===2?'#54473a':dark);
      }
    } else if(s.stage===2){
      n.latches.forEach((v,i)=>v.setAttribute('transform','translate('+p[i+2]+' 0)'));
    } else if(n.open && !still()){
      n.open.setAttribute('transform','translate(0 '+(Math.sin(art.elapsed/2800)*1.8)+')');
    }
    $('hatch').setAttribute('transform',s.stage===3?'translate('+(-Math.min(28,p[4]))+' 0)':'translate(0 0)');
  }
  function tick(t){
    art.handle=0;
    if(still()||document.hidden)return;
    const dt=art.last?Math.min(48,t-art.last):16;art.last=t;art.elapsed+=dt;
    const f=1-Math.exp(-dt/145);
    for(let i=0;i<art.pose.length;i++)art.pose[i]+=(art.target[i]-art.pose[i])*f;
    draw();
    const moving=art.pose.some((v,i)=>Math.abs(v-art.target[i])>.08);
    if(moving||s.stage===1||s.stage===3) art.handle=requestAnimationFrame(tick);
    else {art.pose=art.target.slice();draw();art.last=0;}
  }
  function syncArt(){
    const changed=art.phase!==s.stage;
    if(changed)layers();
    const target=[s.ring*60,lower()*60,0,0,0];
    if(s.stage===0){
      for(let i=0;i<2;i++){
        // Always turn forward through the zero mark.
        while(target[i]+.5<art.target[i])target[i]+=360;
      }
    }
    if(s.stage===2)for(let i=0;i<3;i++)target[i+2]=s.locks&(1<<i)?31:0;
    if(s.stage===3)target[4]=28;
    art.target=target;
    if(changed||still())art.pose=target.slice();
    if(art.handle)cancelAnimationFrame(art.handle);
    art.handle=0;art.last=0;draw();
    if(!still()&&!document.hidden)art.handle=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',syncArt);
  show();
})();
