/* Local checkpoint for the three acts. No network, accounts or tracking. */
const AstroSave = (() => {
  const MAIN='fun.impossible-room.v1', KEY='fun.impossible-room.astro.v1';
  const pages=['./','./etoile.html','./midi.html'];
  const read=(key)=>{try {const v=JSON.parse(localStorage.getItem(key)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?v:null;}catch{return null;}};
  const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
  let readable=true;try{localStorage.getItem(MAIN)}catch{readable=false}
  const savedMain=read(MAIN);
  let progress=read(KEY)||{};
  progress.phase=Number.isInteger(progress.phase)&&progress.phase>=0&&progress.phase<=3?progress.phase:0;
  if(savedMain?.stage>=8)progress.phase=3;
  const route=location.pathname.endsWith('/etoile.html')?1:location.pathname.endsWith('/midi.html')?2:0;
  if(readable&&(!savedMain||!Number.isInteger(savedMain.stage)||savedMain.stage<7))location.replace('../');
  else if(savedMain&&route>progress.phase)location.replace(pages[Math.min(progress.phase,2)]);
  const persist=()=>write(KEY,progress);
  const load=(name,start,max)=>{const r=progress[name];if(!r||!Array.isArray(r.state)||r.state.length!==start.length||r.state.some(v=>!Number.isInteger(v)||v<0||v>max))return {state:start.slice(),count:0,solved:false};return {state:r.state.slice(),count:Number.isInteger(r.count)&&r.count>=0&&r.count<1000000?r.count:0,solved:r.solved===true}};
  const save=(name,state,count,solved)=>{progress[name]={state:state.slice(),count,solved:!!solved};persist()};
  const advance=phase=>{progress.phase=Math.max(progress.phase,phase);persist();if(phase===3){const m=read(MAIN)||{};m.stage=Math.max(8,Number.isInteger(m.stage)?m.stage:0);write(MAIN,m)}};
  const motion=()=>read(MAIN)?.paused===true;
  const setMotion=paused=>{const m=read(MAIN)||{stage:7};m.paused=!!paused;write(MAIN,m)};
  return {load,save,advance,motion,setMotion,phase:()=>progress.phase};
})();
