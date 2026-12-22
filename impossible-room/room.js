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
    ['04 / ÉQUILIBRE', 'La Balance', 'Répartis les cinq masses entre les deux plateaux. Aucune ne doit rester dans la réserve. Le seuil suivant exige un équilibre exact.', 'Coupe de la balance · cinq masses'],
    ['05 / TRAJET', 'Les Ponts', 'Traverse chaque pont une seule fois. La salle autorise un point de départ quelconque. Les ponts existent dans les deux sens ; tu dois tous les emprunter.', 'Plan des cinq ponts · quatre îlots'],
    ['06 / COMBINAISON', 'Le Coffre des chiffres', 'Les fiches du coffre indiquent le nombre exact de chiffres bien placés et de chiffres corrects mais mal placés. Trouve trois chiffres distincts.', 'Coffre à trois molettes'],
    ['07 / EMPREINTE', 'Le Sceau du dehors', 'Chaque nombre indique la taille d’un groupe de cases jointives à remplir. Plusieurs groupes sont séparés par au moins une case vide. Reconstitue le dernier sceau.', 'Matrice du sceau · cinq par cinq'],
    ['08 / ASTRES', 'Le rendez-vous des astres', 'Le sceau ouvre une nouvelle chambre. Le Soleil, la Lune et deux amoureux t’attendent de l’autre côté.', 'Médaillon des astres · trois couronnes'],
    ['09 / ÉCLIPSE', 'L’Éclipse.', 'Les astres se sont rejoints. Dans l’ombre de leur rencontre, la neuvième porte s’entrouvre.', 'Cadran de l’éclipse · couronne et miroirs']
  ];
  const secrets = [
    ['L’Anneau sans origine', 'Le premier cran porte les traces de six passages. Aucun n’a été gravé en premier.'],
    ['Les Archives en négatif', 'Sous le registre, deux dossiers identiques se contredisent jusque dans le paraphe. Ils portent tous deux le tampon « Dernière version ».'],
    ['Le Plancher témoin', 'Une rayure suit le contour de la salle et revient exactement sous le pied qui l’a commencée.']
  ];
  const badge = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
  const observations = [
    {stage:0, ref:'01 · PROTOCOLE', title:'À la personne qui entre', body:'Ne te fie pas à la numérotation des salles. Nous avons mesuré la distance jusqu’à la sortie plusieurs fois. Chaque relevé était exact ; aucun n’était identique au précédent.'},
    {stage:1, ref:'02 · RELEVÉ', title:'Une mesure de trop', body:'Le mécanisme garde en mémoire un geste après que son effet a disparu. Le cuivre n’en porte aucune trace. Le papier, lui, s’en souvient.'},
    {stage:3, ref:'03 · CORRESPONDANCE', title:'Le rapport manquant', body:'Trois anomalies figurent dans les archives. Elles ne sont pas nécessaires pour franchir les portes. Quelqu’un a pourtant demandé que l’on conserve chacune d’elles, sans en préciser la raison.'},
    {stage:7, ref:'04 · INTERVALLE', title:'Les deux horloges', body:'L’une indique l’heure de la salle. L’autre semble mesurer le temps écoulé depuis le dernier passage. À certains instants, leurs aiguilles se rejoignent. Le relevé suivant a été arraché.'},
    {stage:8, ref:'05 · NOTE NON CLASSÉE', title:'En marge du protocole', body:'Il existe une position que l’on ne demande à personne de chercher. Elle n’ouvre pas la porte. Pourtant, le mécanisme la reconnaît. Si un jour la pièce réagit sans te laisser passer, observe ce qui change ailleurs. N’efface pas ton geste trop vite.'}
  ];
  const hints = [
    'Règle d’abord le cuivre. Le miroir te laisse ensuite déplacer le reflet sans bouger le cuivre.',
    'À partir de A, suis ce que chaque plaque impose à la suivante. Vérifie aussi l’hypothèse opposée.',
    'Au départ, tu as zéro verrou ouvert. Combien d’ouvertures un levier double peut-il ajouter ou retirer ?',
    'La somme des masses est 22. Chacun des plateaux doit porter la moitié.',
    'Un îlot traversé sans s’y arrêter utilise deux ponts. Les deux îlots reliés à un nombre impair de ponts doivent donc être ton départ et ton arrivée.',
    'Les fiches 240 et 609 réduisent les possibilités ; confronte chaque fiche aux autres, y compris les chiffres mal placés.',
    'Commence par les lignes ou colonnes dont les groupes et les espaces obligatoires occupent cinq cases.'
  ];
  const WEIGHTS=[1,3,4,6,8];
  const ISLANDS=['A','B','C','D'];
  const BRIDGES=[[0,1],[0,2],[1,2],[1,3],[2,3]];
  const EDGE=(a,b)=>BRIDGES.findIndex(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
  const usedEdges=p=>p.slice(1).map((v,i)=>EDGE(p[i],v));
  const validRoute=p=>p.length<=6&&usedEdges(p).every(v=>v>=0)&&new Set(usedEdges(p)).size===usedEdges(p).length;
  const CLUES=[['148',1,1],['609',1,0],['762',0,1],['513',1,0],['240',0,0]];
  const CODE=[6,1,8];
  const TARGET=['01110','11011','10001','10101','11111'].join('').split('').reduce((n,v,i)=>n+(v==='1'?(1<<i):0),0);
  const runs=bits=>{let groups=[],n=0;for(const v of bits){if(v)n++;else if(n){groups.push(n);n=0}}if(n)groups.push(n);return groups.length?groups:[0]};
  const rowClues=Array.from({length:5},(_,r)=>runs(Array.from({length:5},(_,c)=>!!(TARGET&(1<<(r*5+c))))));
  const colClues=Array.from({length:5},(_,c)=>runs(Array.from({length:5},(_,r)=>!!(TARGET&(1<<(r*5+c))))));
  const pans=()=>[1,2].map(p=>WEIGHTS.reduce((n,w,i)=>n+(s.pans[i]===p?w:0),0));
  const blank = () => ({stage:0, ring:0, mirror:0, turns:0, vote:[0,0,0], attempts:0, masks:[], traces:0, locks:0, clutch:false, cycle:[], slips:0, found:[], journalStage:0, paused:false,pans:[0,0,0,0,0],route:[],digits:[0,0,0],gridMask:0,anomaly5:false});
  let s = blank();
  try {
    const saved = JSON.parse(localStorage.getItem(stores) || 'null');
    if(saved && typeof saved === 'object'){
      const inRange = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
      for(const [k,max] of Object.entries({stage:8,journalStage:8, ring:5, mirror:2, turns:6, attempts:999, traces:3, locks:7, slips:999,gridMask:33554431})){
        if(inRange(saved[k],max)) s[k]=saved[k];
      }
      for(const k of ['clutch','paused','anomaly5']) if(typeof saved[k]==='boolean') s[k]=saved[k];
      if(Array.isArray(saved.vote) && saved.vote.length===3 && saved.vote.every(v=>inRange(v,2))) s.vote=saved.vote.slice();
      if(Array.isArray(saved.pans)&&saved.pans.length===5&&saved.pans.every(v=>inRange(v,2)))s.pans=saved.pans.slice();
      if(Array.isArray(saved.route)&&saved.route.every(v=>inRange(v,3))&&validRoute(saved.route))s.route=saved.route.slice();
      if(Array.isArray(saved.digits)&&saved.digits.length===3&&saved.digits.every(v=>inRange(v,9)))s.digits=saved.digits.slice();
      for(const [k,max] of Object.entries({masks:7,cycle:2,found:2})){
        if(Array.isArray(saved[k])) s[k]=[...new Set(saved[k].filter(v=>inRange(v,max)))];
      }
    }
  } catch { /* La salle fonctionne aussi sans stockage. */ }
  const store = () => { s.journalStage=Math.max(s.journalStage,s.stage); try { localStorage.setItem(stores,JSON.stringify(s)); } catch { /* navigation privée */ } };
  const lower = () => (s.ring + 1 + 2*s.mirror) % 6;
  const aligned = () => s.ring===4 && lower()===1;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => motion.matches || s.paused;
  /* Passerelle pour glitch.js : l'anomalie de la salle 5 est écrite dans la sauvegarde globale. */
  window.__room={stage:()=>s.stage,calm:still,anomaly:()=>s.anomaly5===true,markAnomaly(){if(s.anomaly5!==true){s.anomaly5=true;store();try{archive();}catch{}}}};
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
  let journalKey='observation-0';
  let journalPages=[];
  let journalIndex=0;
  function showJournalPage(index) {
    if(!journalPages.length)return;
    journalIndex=Math.max(0,Math.min(index,journalPages.length-1));
    const o=journalPages[journalIndex];journalKey=o.key;
    const journal=$('journal');journal.replaceChildren();
    const entry=el('article','observation'+(o.anomaly?' anomaly-page':'')+(o.side?' side-page':''));
    entry.append(el('span','entry-ref',o.ref),el('h4','',o.title),el('p','',o.body));
    journal.append(entry);
    $('journal-page').textContent=(journalIndex+1)+' / '+journalPages.length;
    $('journal-prev').disabled=journalIndex===0;
    $('journal-next').disabled=journalIndex===journalPages.length-1;
  }
  $('journal-prev').addEventListener('click',()=>showJournalPage(journalIndex-1));
  $('journal-next').addEventListener('click',()=>showJournalPage(journalIndex+1));
  function archive() {
    $('secret-count').textContent=s.found.length+' / '+secrets.length;
    const visible=observations.map((o,i)=>({...o,key:'observation-'+i}));
    $('journal-count').textContent=visible.length+' / '+observations.length+' notes';
    journalPages=[...visible,...s.found.map(id=>({key:'anomaly-'+id,ref:badge[id]+' · ANOMALIE RELEVÉE',title:secrets[id][0],body:secrets[id][1],anomaly:true})),...(s.anomaly5?[{key:'side-b',ref:'Ⅳ · ANOMALIE RELEVÉE · SIDE B',title:'Le côté B',body:'Tu es restée immobile. La pièce a continué sans toi, et une porte s’est inscrite de l’autre côté du plan : la salle 10, Side B. Elle reste scellée tant que la neuvième n’est pas résolue.',anomaly:true,side:true}]:[])];
    showJournalPage(Math.max(0,journalPages.findIndex(o=>o.key===journalKey)));
  }
  function show(shift=false, previous='') {
    let eclipseComplete=false;
    try{eclipseComplete=s.stage===8&&JSON.parse(localStorage.getItem('fun.impossible-room.eclipse2.v1')||'null')?.lamps===65535;}catch{}
    const phase=scenes[s.stage];
    $('panel-index').textContent=phase[0]; $('panel-title').textContent=phase[1]; $('panel-copy').textContent=phase[2];
    $('caption').textContent=phase[3]; $('plate-index').textContent=s.stage===8?(eclipseComplete?'09 · RÉSOLUE':'09 · L’ÉCLIPSE'):('0'+(s.stage+1)+' / 09');
    const m=$('motion');
    m.textContent=motion.matches?'Mouvement : réduit (système)':s.paused?'Mouvement : coupé':'Mouvement : normal';
    m.disabled=motion.matches; m.setAttribute('aria-pressed', String(still()));
    document.querySelectorAll('[data-step]').forEach(li=>{
      const i=+li.dataset.step;
      if(i===s.stage&&!eclipseComplete) li.setAttribute('aria-current','step'); else li.removeAttribute('aria-current');
      li.classList.toggle('complete',i<s.stage||(i===8&&eclipseComplete));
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
      const [left,right]=pans();
      panel('Gauche : '+left+' · Droite : '+right+' · Réserve : '+s.pans.filter(v=>v===0).length,pane);
      for(let i=0;i<WEIGHTS.length;i++){
        const row=el('div','vote-row');
        row.append(el('span','', 'Masse '+WEIGHTS[i]),control(['Réserve','Gauche','Droite'][s.pans[i]],'mass'+i,{accessible:'Masse '+WEIGHTS[i]+' : '+['réserve','gauche','droite'][s.pans[i]]}));
        pane.append(row);
      }
      group(pane,[control('Vérifier l’équilibre','balancecheck',{primary:true}),control('Vider les plateaux','massreset'),control('Demander un indice','hint',{wide:true})]);
    }
    if(s.stage===4) {
      const edges=usedEdges(s.route),last=s.route[s.route.length-1];
      panel('Trajet : '+(s.route.map(i=>ISLANDS[i]).join(' → ')||'Choisis ton départ')+' · '+edges.length+' / 5 ponts',pane);
      group(pane,ISLANDS.map((v,i)=>control((s.route.length?'Aller vers ':'Départ ')+' '+v,'island'+i,{disabled:s.route.length>0&&(EDGE(last,i)<0||edges.includes(EDGE(last,i))||edges.length===5)})));
      group(pane,[control('Vérifier le trajet','bridgecheck',{primary:true}),control('Annuler le trajet','bridgereset'),control('Demander un indice','hint',{wide:true})]);
    }
    if(s.stage===5) {
      const list=el('div','code-clues');
      list.append(el('p','proof','Fiche · bien placé / correct mais mal placé'));
      for(const [g,ok,mis] of CLUES)list.append(el('p','readout',g+'  ·  '+ok+' bien placé'+(ok>1?'s':'')+' / '+mis+' mal placé'+(mis>1?'s':'')));
      pane.append(list);panel('Combinaison : '+s.digits.join(' '),pane);
      group(pane,s.digits.map((v,i)=>control(String(v)+'  +','digit'+i,{accessible:'Molette '+(i+1)+' : '+v+', chiffre suivant'})),true);
      group(pane,s.digits.map((v,i)=>control('−','prev'+i,{accessible:'Molette '+(i+1)+' : '+v+', chiffre précédent'})),true);
      group(pane,[control('Ouvrir le coffre','codecheck',{primary:true}),control('Demander un indice','hint')]);
    }
    if(s.stage===6) {
      const grid=el('div','nonogram');grid.setAttribute('role','group');grid.setAttribute('aria-label','Grille du sceau, cinq lignes et cinq colonnes');
      grid.append(el('span','nonogram-clue',''));
      for(const c of colClues)grid.append(el('span','nonogram-clue col',c.join('\n')));
      for(let r=0;r<5;r++){
        grid.append(el('span','nonogram-clue row',rowClues[r].join(' ')));
        for(let c=0;c<5;c++){
          const i=r*5+c,on=!!(s.gridMask&(1<<i));
          const n=control(on?'◆':'·','cell'+i,{pressed:on,accessible:'Ligne '+(r+1)+', colonne '+(c+1)+' : '+(on?'remplie':'vide')});n.classList.add('nonogram-cell');grid.append(n);
        }
      }
      pane.append(grid);
      group(pane,[control('Vérifier le sceau','gridcheck',{primary:true}),control('Effacer la grille','gridreset'),control('Demander un indice','hint',{wide:true})]);
    }
    if(s.stage===7) {
      panel('Les sept premières énigmes sont résolues. Trois épreuves composent la chambre des astres.',pane);
      group(pane,[control('Entrer dans la salle 8','astres',{primary:true,wide:true})]);
    }
    if(s.stage===8){
      panel(eclipseComplete?'SALLE 9 · L’ÉCLIPSE — RÉSOLUE':'SALLE 9 · L’ÉCLIPSE — Le cœur attend sa lumière.',pane);
      group(pane,[control(eclipseComplete?'Revoir la salle 9':'Entrer dans la salle 9','eclipse',{primary:true,wide:true}),control('Revoir la finale','replay-astro',{wide:true})]);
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
        if(s.locks===7){s.stage=3;shift=true;announce='La porte s’entrebâille. Quatre mécanismes étaient dissimulés derrière.';}
        else {s.slips=Math.min(999,s.slips+1);announce='La porte demande trois verrous ouverts. Ils doivent tous l’être en même temps.';}
      }
    } else if(s.stage===3) {
      if(action.startsWith('mass')&&/^mass[0-4]$/.test(action)){
        const i=+action.slice(-1);s.pans[i]=(s.pans[i]+1)%3;announce='La masse '+WEIGHTS[i]+' passe '+['en réserve','à gauche','à droite'][s.pans[i]]+'.';
      }else if(action==='massreset'){s.pans=[0,0,0,0,0];announce='Les cinq masses sont en réserve.';}
      else if(action==='balancecheck'){
        const [l,r]=pans();if(!s.pans.includes(0)&&l===r){s.stage=4;shift=true;announce='Équilibre exact. La balance libère le plan.';}
        else announce=s.pans.includes(0)?'Toutes les masses doivent quitter la réserve.':'La balance penche encore : '+l+' contre '+r+'.';
      }
    } else if(s.stage===4) {
      if(/^island[0-3]$/.test(action)){
        const i=+action.slice(-1),candidate=[...s.route,i];
        if(validRoute(candidate)){s.route=candidate;announce=s.route.length===1?'Départ : '+ISLANDS[i]+'.':'Pont franchi vers '+ISLANDS[i]+'.';if(usedEdges(s.route).length===5)announce+=' Les cinq ponts ont été parcourus.';}
      }else if(action==='bridgereset'){s.route=[];announce='Le trajet est effacé.';}
      else if(action==='bridgecheck'){if(usedEdges(s.route).length===5){s.stage=5;shift=true;announce='Tous les ponts ont été traversés une seule fois.';}else announce='Il reste '+(5-usedEdges(s.route).length)+' pont(s) à franchir. Si tu es bloquée, recommence depuis un autre îlot.';}
    } else if(s.stage===5) {
      if(/^digit[0-2]$/.test(action)||/^prev[0-2]$/.test(action)){let i=+action.slice(-1);s.digits[i]=(s.digits[i]+(action.startsWith('prev')?9:1))%10;announce='Molette '+(i+1)+' : '+s.digits[i]+'.';}
      else if(action==='codecheck'){if(s.digits.every((n,i)=>n===CODE[i])){s.stage=6;shift=true;announce='La combinaison est exacte. Le sceau apparaît.';}else announce=new Set(s.digits).size!==3?'Les trois chiffres doivent être distincts.':'La combinaison ne satisfait pas toutes les fiches.';}
    } else if(s.stage===6) {
      if(/^cell(?:[0-9]|1[0-9]|2[0-4])$/.test(action)){const i=+action.slice(4);s.gridMask^=1<<i;announce='Case '+(Math.floor(i/5)+1)+' / '+(i%5+1)+' modifiée.';}
      else if(action==='gridreset'){s.gridMask=0;announce='Le sceau est effacé.';}
      else if(action==='gridcheck'){
        if(s.gridMask===TARGET){s.stage=7;shift=true;announce='Le sceau est complet. Une chambre céleste s’ouvre.';}
        else {const wrongRows=rowClues.filter((c,r)=>runs(Array.from({length:5},(_,x)=>!!(s.gridMask&(1<<(r*5+x))))).join(',')!==c.join(',')).length;const wrongCols=colClues.filter((c,x)=>runs(Array.from({length:5},(_,r)=>!!(s.gridMask&(1<<(r*5+x))))).join(',')!==c.join(',')).length;announce='Encore '+wrongRows+' ligne(s) et '+wrongCols+' colonne(s) ne correspondent pas aux indices.';}
      }
    } else if(s.stage===7&&action==='astres'){
      let phase=0;try{const a=JSON.parse(localStorage.getItem('fun.impossible-room.astro.v1')||'null');if(Number.isInteger(a?.phase))phase=Math.max(0,Math.min(2,a.phase));}catch{}
      store();location.href=['./astres/','./astres/etoile.html','./astres/midi.html'][phase];return;
    } else if(s.stage===8&&action==='eclipse'){store();location.href='./eclipse/';return;}
    else if(s.stage===8&&action==='replay-astro'){store();location.href='./astres/midi.html';return;}
    else if(action==='again'){restart();return;}
    store(); show(shift,action);
  });
  function restart(){
    const keep=s.found.slice(),paused=s.paused,anomaly5=s.anomaly5,journalStage=Math.max(s.stage,s.journalStage);
    s=blank();s.found=keep;s.paused=paused;s.anomaly5=anomaly5;s.journalStage=journalStage;try{localStorage.removeItem('fun.impossible-room.astro.v1');}catch{}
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
    } else if(s.stage===3){
      art.nodes.beam=shape('g',{});
      shape('path',{d:'M320 137 V235 M290 235H350',stroke:brass,'stroke-width':3,fill:'none'});
      shape('path',{d:'M275 164H365',stroke:brass,'stroke-width':3,fill:'none'},undefined,art.nodes.beam);
      art.nodes.pans=[];art.nodes.panGroups=[];
      for(let i=0;i<2;i++){
        const x=275+i*90;
        const g=shape('g',{});art.nodes.panGroups.push(g);
        shape('path',{d:'M'+x+' 165 l-20 36 h40 Z',fill:dark,stroke:jade},undefined,g);
        art.nodes.pans.push(shape('text',{x,y:218,'text-anchor':'middle',fill:brass,'font-size':15},'0',g));
      }
    } else if(s.stage===4){
      art.points=[[261,193],[320,145],[320,241],[379,193]];
      art.nodes.bridges=BRIDGES.map(([a,b])=>shape('line',{x1:art.points[a][0],y1:art.points[a][1],x2:art.points[b][0],y2:art.points[b][1],stroke:dim,'stroke-width':3,'stroke-linecap':'round'}));
      art.nodes.isles=art.points.map(([x,y],i)=>{const g=shape('g',{});const n=shape('circle',{cx:x,cy:y,r:13,fill:dark,stroke:brass},undefined,g);shape('text',{x,y:y+4,'text-anchor':'middle',fill:jade,'font-size':12},ISLANDS[i],g);return n;});
    } else if(s.stage===5){
      art.nodes.digits=[];
      for(let i=0;i<3;i++){let x=271+i*49;shape('rect',{x:x-18,y:155,width:36,height:74,rx:3,fill:dark,stroke:brass,'stroke-width':1.5});art.nodes.digits.push(shape('text',{x,y:198,'text-anchor':'middle',fill:jade,'font-size':25,'font-family':'monospace'},'0'));shape('path',{d:'M'+(x-10)+' 169h20 M'+(x-10)+' 215h20',fill:'none',stroke:dim});}
    } else if(s.stage===6){
      art.nodes.cells=[];
      for(let r=0;r<5;r++)for(let c=0;c<5;c++){art.nodes.cells.push(shape('rect',{x:258+c*25,y:131+r*25,width:21,height:21,rx:2,fill:dark,stroke:dim}));}
    } else if(s.stage===7||s.stage===8){
      // Cabinet schematics: unique, non-interactive preview art. No puzzle solution is depicted.
      const g=shape('g',{transform:'translate(320 193)'});
      const c=(x,y,r,fill,stroke,width=1,parent=g)=>shape('circle',{cx:x,cy:y,r,fill,stroke,'stroke-width':width},undefined,parent);
      const path=(d,stroke,fill='none',width=1,parent=g)=>shape('path',{d,stroke,fill,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'},undefined,parent);
      const pos=(r,k,n=8)=>layout(0,0,r,k*Math.PI*2/n);
      const sun=(x,y,r,parent=g)=>{
        c(x,y,r*.54,'#a78d55','#d1b783',1.2,parent);
        for(let i=0;i<8;i++){const a=i*Math.PI/4;path('M'+(x+Math.cos(a)*r*.77)+' '+(y+Math.sin(a)*r*.77)+'L'+(x+Math.cos(a)*r)+' '+(y+Math.sin(a)*r),'#c4a777','none',1.4,parent);}
      };
      const moon=(x,y,r,parent=g)=>{
        const m=shape('g',{transform:'translate('+x+' '+y+') scale('+r/10+')'},undefined,parent);
        path('M4 -9A10 10 0 1 0 4 9A8 8 0 0 1 4 -9Z','#9fbcb5','#738f8b',.9,m);
      };
      const heart=(r,parent=g)=>{
        const h=shape('g',{transform:'scale('+r/10+')'},undefined,parent);
        path('M0 10C-7 4 -14 -1 -10 -7Q-5 -13 0 -5Q5 -13 10 -7C14 -1 7 4 0 10Z',brass,'#9b7955',1,h);
      };
      // Brass medallion frame and etched registration marks shared by the two rooms.
      c(5,6,104,'#15201c','#4c5c51',1.6);c(0,0,105,'#26312b','#b19c71',1.5);
      c(0,0,100,'#1c2924','#697d6a',1);c(0,0,95,'#202e28','#8d805e',1);
      for(let i=0;i<48;i++){const [x,y]=pos(i%6===0?90:93,i,48),[u,v]=pos(98,i,48);path('M'+x+' '+y+'L'+u+' '+v,i%6===0?'#b19b73':'#57695c','none',i%6===0?1.6:.6);}
      if(s.stage===7){
        c(0,0,70,'#223129','#8d805e',1.2);c(0,0,44,'#1c2824','#889e91',1.3);c(0,0,22,'#202b27','#ad9670',1.4);
        for(let i=0;i<8;i++){const [x,y]=pos(72,i),[u,v]=pos(89,i);path('M'+x+' '+y+'L'+u+' '+v,i%2===0?'#897c5e':'#586d60','none',.85);}
        // Dawn and night sit off the cardinal axes so this isn't a solution hint.
        sun(-56,-55,16);moon(56,55,14);
        for(const [x,y] of [[56,-55],[-56,55],[0,-81],[81,0],[0,81],[-81,0]]){path('M'+(x-3)+' '+y+'h6M'+x+' '+(y-3)+'v6','#7f987f','none',.9);}
        const lovers=shape('g',{},undefined,g);
        for(const [x,y,color,flip] of [[-40,4,'#b99b6f',1],[39,-6,'#a6bfb8',-1]]){
          const l=shape('g',{transform:'translate('+x+' '+y+') scale('+flip+' 1)'},undefined,lovers);
          c(0,-14,5.5,color,color,.7,l);
          path('M-3 -8Q-8 -1 -7 7L-12 21H11L6 6Q8 -1 3 -8Z',color,'#314439',1.2,l);
          path('M3 -3L13 2L17 -2',color,'none',1.9,l);
        }
        // Abstract star engraving and the heart, rather than a solved configuration.
        path('M0 -57L13 -18 50 -18 21 5 31 39 0 17 -31 39 -21 5 -50 -18 -13 -18Z','#63786b','none',.75);
        c(0,0,18,'#24342b','#ab956d',1.3);heart(10);
      }else{
        // Five faceted mirrors encircle the eclipsed Sun, with a quiet corona.
        c(0,0,76,'#1c2924','#677b68',1);c(0,0,60,'#19241f','#786d51',1);
        for(let i=0;i<8;i++){const [x,y]=pos(85,i);if(i%2===0)sun(x,y,6);else moon(x,y,6);}
        for(let i=0;i<5;i++){
          const [x,y]=pos(61,i,5),m=shape('g',{transform:'translate('+x+' '+y+') rotate('+(i*72+18)+')'},undefined,g);
          path('M-9 -12L9 -12L12 0L9 12L-9 12L-12 0Z','#7c9288','#31443c',1,m);path('M-6 7L6 -7','#adc5b9','none',2,m);
        }
        c(0,0,44,'#3a3827','#8d7852',.8);
        c(0,0,37,'#171c1b','#c4a777',2.2);
        path('M-26 -27A38 38 0 0 1 27 -26','#ddbb7d','none',2.8);
        path('M-48 0H-42M42 0H48M0 -48V-42M0 42V48','#977d54','none',1.2);
        for(let i=0;i<12;i++){const [x,y]=pos(52+(i%3)*1.8,i+.5,12);c(x,y,.8,'#93a99a','none',0);}
      }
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
    } else if(s.stage===3){
      const [l,r]=pans();const angle=Math.max(-10,Math.min(10,(r-l)*1.3));n.beam.setAttribute('transform','rotate('+angle+' 320 164)');const rad=angle*Math.PI/180;n.panGroups.forEach((g,i)=>{const a=(i===0?-45:45);g.setAttribute('transform','translate('+(a*(Math.cos(rad)-1))+' '+(a*Math.sin(rad))+')')});n.pans[0].textContent=String(l);n.pans[1].textContent=String(r);
    } else if(s.stage===4){
      const used=usedEdges(s.route);n.bridges.forEach((v,i)=>{v.setAttribute('stroke',used.includes(i)?brass:dim);v.setAttribute('stroke-dasharray',used.includes(i)?'4 3':'none')});n.isles.forEach((v,i)=>v.setAttribute('fill',s.route[s.route.length-1]===i?'#617864':dark));
    } else if(s.stage===5){n.digits.forEach((v,i)=>v.textContent=String(s.digits[i]));
    } else if(s.stage===6){n.cells.forEach((v,i)=>v.setAttribute('fill',s.gridMask&(1<<i)?jade:dark));
    } else if(n.open && !still()){
      n.open.setAttribute('transform','translate(0 '+(Math.sin(art.elapsed/2800)*1.8)+')');
    }
    $('hatch').setAttribute('transform',s.stage>=7?'translate('+(-Math.min(28,p[4]))+' 0)':'translate(0 0)');
  }
  function tick(t){
    art.handle=0;
    if(still()||document.hidden)return;
    const dt=art.last?Math.min(48,t-art.last):16;art.last=t;art.elapsed+=dt;
    const f=1-Math.exp(-dt/145);
    for(let i=0;i<art.pose.length;i++)art.pose[i]+=(art.target[i]-art.pose[i])*f;
    draw();
    const moving=art.pose.some((v,i)=>Math.abs(v-art.target[i])>.08);
    if(moving||s.stage===1) art.handle=requestAnimationFrame(tick);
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
    if(s.stage>=7)target[4]=28;
    art.target=target;
    if(changed||still())art.pose=target.slice();
    if(art.handle)cancelAnimationFrame(art.handle);
    art.handle=0;art.last=0;draw();
    if(!still()&&!document.hidden)art.handle=requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',syncArt);
  if(s.stage>s.journalStage)store();
  show();
})();


