(function(){
'use strict';
const BW=176,BH=84,RG=46,GAP=28,ROWH=200,PAD=110;
const $=s=>document.querySelector(s);
const mqM=matchMedia('(max-width:820px)');const isNarrow=()=>mqM.matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

/* ---------- kapcsolatok ---------- */
const ids=Object.keys(P);
ids.forEach(i=>{P[i].fams=[];P[i].parFam=null;});
FAM.forEach(fm=>{fm.p.forEach(x=>P[x].fams.push(fm));fm.c.forEach(c=>{P[c].parFam=fm;});});
const parentsOf=i=>P[i].parFam?P[i].parFam.p:[];
const kidsOf=i=>P[i].fams.flatMap(f=>f.c);
const spousesOf=i=>P[i].fams.filter(f=>f.p.length===2).map(f=>f.p[0]===i?f.p[1]:f.p[0]);
const sibsOf=i=>P[i].parFam?P[i].parFam.c.filter(x=>x!==i):[];
function closure(start,next){const s=new Set(),q=[...start];while(q.length){const x=q.pop();next(x).forEach(y=>{if(!s.has(y)){s.add(y);q.push(y);}});}return s;}
const ancestors=i=>closure([i],parentsOf);
const descendants=i=>closure([i],kidsOf);
const yearOf=p=>{const m=(p.info||p.note||'').match(/\b(1[0-9]{3}|20[0-9]{2})\b/);return m?+m[1]:null;};
ids.forEach(i=>P[i].year=yearOf(P[i]));

/* ---------- csoportok (házastárs-láncok) ---------- */
const C=[];const cOf={};
(function(){
  const seen=new Set();
  ids.forEach(i=>{
    if(seen.has(i))return;
    const comp=[];const q=[i];seen.add(i);
    while(q.length){const x=q.pop();comp.push(x);spousesOf(x).forEach(y=>{if(!seen.has(y)){seen.add(y);q.push(y);}});}
    let start=comp.find(x=>spousesOf(x).length<=1)||comp[0];
    const order=[start],used=new Set([start]);let cur=start;
    for(;;){const nx=spousesOf(cur).find(y=>!used.has(y));if(!nx)break;order.push(nx);used.add(nx);cur=nx;}
    comp.forEach(x=>{if(!used.has(x))order.push(x);});
    const c={id:C.length,members:order,w:order.length*BW+(order.length-1)*RG,par:[],kids:[],gen:0,x:0};
    C.push(c);order.forEach(m=>{cOf[m]=c;});
  });
  FAM.forEach(fm=>{const pc=cOf[fm.p[0]];fm.c.forEach(ch=>{const cc=cOf[ch];if(!pc.kids.includes(cc))pc.kids.push(cc);if(!cc.par.includes(pc))cc.par.push(pc);});});
})();

/* ---------- sorok (nemzedékek) ---------- */
(function(){
  for(let it=0;it<200;it++){
    let ch=false;
    C.forEach(c=>{const m=c.par.length?Math.max(...c.par.map(p=>p.gen+1)):0;if(m>c.gen){c.gen=m;ch=true;}});
    FAM.forEach(fm=>{const cc=[...new Set(fm.c.map(x=>cOf[x]))];if(cc.length>1){const G=Math.max(...cc.map(c=>c.gen));cc.forEach(c=>{if(c.gen<G){c.gen=G;ch=true;}});}});
    C.forEach(c=>{if(c.kids.length){const m=Math.min(...c.kids.map(k=>k.gen))-1;if(m>c.gen){c.gen=m;ch=true;}}});
    if(!ch)break;
  }
})();
const maxGen=Math.max(...C.map(c=>c.gen));
const layers=Array.from({length:maxGen+1},()=>[]);
C.forEach(c=>layers[c.gen].push(c));

/* ---------- vízszintes elrendezés (rétegek + súlypont-rendezés) ---------- */
function place(layer,want){
  const n=layer.length,off=[];let acc=0;
  for(let i=0;i<n;i++){off[i]=acc+layer[i].w/2;acc+=layer[i].w+GAP;}
  const st=[];
  for(let i=0;i<n;i++){st.push({s:want[i]-off[i],n:1,i0:i});while(st.length>1&&st[st.length-2].s/st[st.length-2].n>st[st.length-1].s/st[st.length-1].n){const b=st.pop(),a=st[st.length-1];a.s+=b.s;a.n+=b.n;}}
  st.forEach(b=>{const v=b.s/b.n;for(let k=0;k<b.n;k++){const i=b.i0+k;layer[i].x=off[i]+v;}});
}
layers.forEach(L=>place(L,L.map(()=>0)));
const sibKey=c=>{const m=c.members.find(x=>P[x].parFam);return m?P[m].parFam.id*0.0001+P[m].parFam.c.indexOf(m)*0.001:0;};
for(let it=0;it<40;it++){
  for(let g=1;g<=maxGen;g++){
    const L=layers[g];
    const w=new Map(L.map(c=>[c,c.par.length?c.par.reduce((s,p)=>s+p.x,0)/c.par.length:c.x]));
    L.sort((a,b)=>(w.get(a)+sibKey(a))-(w.get(b)+sibKey(b)));
    place(L,L.map(c=>w.get(c)));
  }
  for(let g=maxGen-1;g>=0;g--){
    const L=layers[g];
    const w=new Map(L.map(c=>[c,c.kids.length?c.kids.reduce((s,k)=>s+k.x,0)/c.kids.length:c.x]));
    L.sort((a,b)=>w.get(a)-w.get(b));
    place(L,L.map(c=>w.get(c)));
  }
}
const minX=Math.min(...C.map(c=>c.x-c.w/2));
C.forEach(c=>{c.x+=PAD-minX;});
/* párok sorrendje: a szülei felé eső tag kerüljön ahhoz közelebb */
C.forEach(c=>{
  if(c.members.length===2){
    const [a,b]=c.members;const pa=P[a].parFam?cOf[P[a].parFam.p[0]].x:null,pb=P[b].parFam?cOf[P[b].parFam.p[0]].x:null;
    if(pa!==null&&pb!==null){if(pa>pb)c.members.reverse();}
    else if(pa!==null){if(pa>c.x)c.members.reverse();}
    else if(pb!==null){if(pb<c.x)c.members.reverse();}
  }
  c.members.forEach((m,k)=>{P[m].x=c.x-c.w/2+k*(BW+RG);P[m].y=PAD+c.gen*ROWH;P[m].gen=c.gen;});
});
const WORLD_W=Math.max(...ids.map(i=>P[i].x))+BW+PAD,WORLD_H=PAD*2+maxGen*ROWH+BH;

/* ---------- rajzolás ---------- */
const nodesEl=$('#nodes'),svg=$('#svg'),world=$('#world'),view=$('#view');
nodesEl.innerHTML=ids.map(i=>{
  const p=P[i];const full=[p.pre,p.name,p.note,p.info].filter(Boolean).join(' · ');
  return `<button class="n" id="n-${i}" data-id="${i}" style="left:${p.x}px;top:${p.y}px" title="${esc(full)}" aria-label="${esc(full)}">`+
    (p.pre?`<span class="pre">${esc(p.pre)}</span>`:'')+`<span class="nm">${esc(p.name)}</span>`+
    (p.note?`<span class="sub">${esc(p.note)}</span>`:'')+(p.info?`<span class="sub">${esc(p.info)}</span>`:'')+`</button>`;
}).join('');
const edgeEls=[],ringEls=[];
(function(){
  let out='';
  FAM.forEach(fm=>{
    const ps=fm.p.map(i=>P[i]).sort((a,b)=>a.x-b.x);
    const yb=ps[0].y+BH;let mx,ay;
    if(ps.length===2){
      const ax=ps[0].x+BW/2,bx=ps[1].x+BW/2;mx=(ax+bx)/2;
      const cy=ps[0].y+BH/2,rx=(ps[0].x+BW+ps[1].x)/2;
      out+=`<g class="ring" data-f="${fm.id}"><circle cx="${rx-5}" cy="${cy}" r="8.5"/><circle cx="${rx+5}" cy="${cy}" r="8.5"/></g>`;
      out+=`<path class="e br" d="M${ax},${yb+2}V${yb+10}Q${ax},${yb+17} ${ax+8},${yb+17}H${mx-10}Q${mx},${yb+17} ${mx},${yb+28}Q${mx},${yb+17} ${mx+10},${yb+17}H${bx-8}Q${bx},${yb+17} ${bx},${yb+10}V${yb+2}" data-f="${fm.id}" data-br="1"/>`;
      ay=yb+28;
    }else{mx=ps[0].x+BW/2;ay=yb+22;out+=`<path class="e" d="M${mx},${yb+2}V${ay}" data-f="${fm.id}" data-br="1"/>`;}
    if(!fm.c.length)return;
    const busY=ay+14+(fm.id%4)*6;
    const cs=fm.c.map(c=>({id:c,x:P[c].x+BW/2,y:P[c].y}));
    const lo=Math.min(mx,...cs.map(c=>c.x)),hi=Math.max(mx,...cs.map(c=>c.x));
    out+=`<path class="e" d="M${mx},${ay}V${busY}${hi>lo?`M${lo},${busY}H${hi}`:''}" data-f="${fm.id}" data-br="1"/>`;
    cs.forEach(c=>{
      const u=fm.u.includes(c.id)?' u':'';
      out+=`<path class="e${u}" d="M${c.x},${busY}V${c.y-3}" data-f="${fm.id}" data-c="${c.id}"/>`;
      if(u){const qy=busY+(c.y-busY)/2;out+=`<text class="q" x="${c.x+6}" y="${qy}">?</text>`;}
    });
  });
  svg.setAttribute('width',WORLD_W);svg.setAttribute('height',WORLD_H);svg.setAttribute('viewBox',`0 0 ${WORLD_W} ${WORLD_H}`);
  svg.innerHTML=out;
  world.style.width=WORLD_W+'px';world.style.height=WORLD_H+'px';
  svg.querySelectorAll('.e').forEach(e=>edgeEls.push({el:e,f:+e.dataset.f,c:e.dataset.c||null}));
  svg.querySelectorAll('.ring').forEach(e=>ringEls.push({el:e,f:+e.dataset.f}));
})();
const nodeEl=Object.fromEntries(ids.map(i=>[i,$('#n-'+i)]));

/* ---------- kamera ---------- */
const cam={s:.6,x:0,y:0};
let panelOpen=false;
const vsize=()=>{const r=view.getBoundingClientRect();return{w:r.width,h:r.height};};
function applyCam(){world.style.transform=`translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;world.classList.toggle('far',cam.s<.4);drawVP();}
let anim=0;
function animateTo(t,ms){
  cancelAnimationFrame(anim);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!ms){Object.assign(cam,t);applyCam();return;}
  const a={...cam},t0=performance.now();
  const step=now=>{const k=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-k,3);cam.s=a.s+(t.s-a.s)*e;cam.x=a.x+(t.x-a.x)*e;cam.y=a.y+(t.y-a.y)*e;applyCam();if(k<1)anim=requestAnimationFrame(step);};
  anim=requestAnimationFrame(step);
}
const usableW=()=>{const v=vsize();return panelOpen&&!isNarrow()?v.w-370:v.w;};
const usableH=()=>{const v=vsize();return isNarrow()&&$('#treeView').classList.contains('sheet')?Math.max(140,v.h-$('#selbar').offsetHeight-14):v.h;};
function camFor(cx,cy,s){return{s,x:usableW()/2-cx*s,y:usableH()/2-cy*s};}
function fitAll(){const u=usableW(),uh=usableH();const s=Math.max(.04,Math.min(u/WORLD_W,uh/WORLD_H)*.96);animateTo({s,x:(u-WORLD_W*s)/2,y:(uh-WORLD_H*s)/2},350);}
function focusOn(id,s){const p=P[id];animateTo(camFor(p.x+BW/2,p.y+BH/2,s||Math.max(cam.s,.85)),450);}
function zoomAt(f,mx,my){const ns=Math.min(1.8,Math.max(.04,cam.s*f));cam.x=mx-(mx-cam.x)*ns/cam.s;cam.y=my-(my-cam.y)*ns/cam.s;cam.s=ns;applyCam();}
{
  const ptrs=new Map();let drag=null,pinch=null;
  view.addEventListener('pointerdown',e=>{
    cancelAnimationFrame(anim);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});view.setPointerCapture(e.pointerId);
    if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,cx:cam.x,cy:cam.y,moved:false,t:e.target};
    else if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:cam.s};drag=null;}
  });
  view.addEventListener('pointermove',e=>{
    if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch&&ptrs.size>=2){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);const r=view.getBoundingClientRect();
      const ns=Math.min(1.8,Math.max(.04,pinch.s*d/pinch.d)),mx=(a.x+b.x)/2-r.left,my=(a.y+b.y)/2-r.top;
      cam.x=mx-(mx-cam.x)*ns/cam.s;cam.y=my-(my-cam.y)*ns/cam.s;cam.s=ns;applyCam();return;}
    if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)>5){drag.moved=true;view.classList.add('drag');}
      if(drag.moved){cam.x=drag.cx+dx;cam.y=drag.cy+dy;applyCam();}}
  });
  const end=e=>{
    if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);
    if(drag&&!drag.moved&&e.type==='pointerup'){const n=drag.t.closest&&drag.t.closest('.n');if(n)select(n.dataset.id,{center:false});}
    if(ptrs.size<2)pinch=null;if(!ptrs.size){drag=null;view.classList.remove('drag');}
  };
  view.addEventListener('pointerup',end);view.addEventListener('pointercancel',end);
  view.addEventListener('wheel',e=>{e.preventDefault();const r=view.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),e.clientX-r.left,e.clientY-r.top);},{passive:false});
}
$('#zin').onclick=()=>{const v=vsize();zoomAt(1.3,v.w/2,v.h/2);};
$('#zout').onclick=()=>{const v=vsize();zoomAt(1/1.3,v.w/2,v.h/2);};
$('#zfit').onclick=fitAll;
$('#zsel').onclick=()=>{if(st.sel)focusOn(st.sel,.9);};

/* ---------- térkép ---------- */
const mini=$('#mini');
mini.innerHTML=`<svg viewBox="0 0 ${WORLD_W} ${WORLD_H}" preserveAspectRatio="xMidYMid meet">`+ids.map(i=>`<rect class="p" id="m-${i}" x="${P[i].x}" y="${P[i].y}" width="${BW}" height="${BH}" rx="14"/>`).join('')+`<rect class="vp" id="vp"/></svg>`;
const vpEl=$('#vp');
function drawVP(){const v=vsize();vpEl.setAttribute('x',-cam.x/cam.s);vpEl.setAttribute('y',-cam.y/cam.s);vpEl.setAttribute('width',v.w/cam.s);vpEl.setAttribute('height',v.h/cam.s);}
function miniGo(e){const r=mini.getBoundingClientRect();const k=Math.min(r.width/WORLD_W,r.height/WORLD_H);const ox=(r.width-WORLD_W*k)/2,oy=(r.height-WORLD_H*k)/2;
  const wx=(e.clientX-r.left-ox)/k,wy=(e.clientY-r.top-oy)/k;const v=vsize();cam.x=v.w/2-wx*cam.s;cam.y=v.h/2-wy*cam.s;applyCam();}
mini.addEventListener('pointerdown',e=>{mini.setPointerCapture(e.pointerId);cancelAnimationFrame(anim);miniGo(e);mini.onpointermove=miniGo;});
mini.addEventListener('pointerup',()=>{mini.onpointermove=null;});

/* ---------- kijelölés és kiemelés ---------- */
const st={sel:null,mode:'line',to:null,sheet:'peek',hist:[]};
function bfsPath(a,b){
  const prev={[a]:null},q=[a];
  while(q.length){const x=q.shift();if(x===b)break;
    const nb=[...parentsOf(x).map(y=>[y,'szülője']),...kidsOf(x).map(y=>[y,'gyermeke']),...spousesOf(x).map(y=>[y,'házastársa'])];
    nb.forEach(([y,r])=>{if(!(y in prev)){prev[y]=[x,r];q.push(y);}});}
  if(!(b in prev))return null;const out=[];let c=b;while(c!==a){out.unshift({id:c,rel:prev[c][1]});c=prev[c][0];}out.unshift({id:a,rel:''});return out;
}
function hlSets(){
  if(!st.sel)return null;
  if(st.to){const path=bfsPath(st.sel,st.to);if(path)return{main:new Set(path.map(x=>x.id)),sp:new Set(),path};}
  let main=new Set([st.sel]);
  if(st.mode==='anc'||st.mode==='line')ancestors(st.sel).forEach(x=>main.add(x));
  if(st.mode==='desc'||st.mode==='line')descendants(st.sel).forEach(x=>main.add(x));
  const sp=new Set();main.forEach(x=>spousesOf(x).forEach(y=>{if(!main.has(y))sp.add(y);}));
  return{main,sp};
}
function applyHL(){
  const h=hlSets();
  ids.forEach(i=>{const n=nodeEl[i],m=$('#m-'+i);
    const isMain=!!h&&h.main.has(i),isSp=!!h&&h.sp.has(i);
    n.classList.toggle('main',isMain);n.classList.toggle('sp',isSp);n.classList.toggle('dim',!!h&&!isMain&&!isSp);n.classList.toggle('sel',st.sel===i);
    m.classList.toggle('main',isMain);m.classList.toggle('sel',st.sel===i);});
  edgeEls.forEach(({el,f,c})=>{
    const fm=FAM[f];let on=false;
    if(h){if(c)on=h.main.has(c)&&fm.p.some(x=>h.main.has(x));else on=fm.p.every(x=>h.main.has(x)||h.sp.has(x))&&(fm.p.some(x=>h.main.has(x)))&&(fm.c.some(x=>h.main.has(x)));}
    el.classList.toggle('on',on);el.classList.toggle('dim',!!h&&!on);});
  ringEls.forEach(({el,f})=>{const fm=FAM[f];const on=!!h&&fm.p.every(x=>h.main.has(x)||h.sp.has(x))&&fm.p.some(x=>h.main.has(x));el.classList.toggle('on',on);el.classList.toggle('dim',!!h&&!on);});
}
function select(id,o){
  o=o||{};st.sel=id;if(o.keepTo!==true)st.to=null;panelOpen=true;
  $('#treeView').classList.add('sheet');
  renderPanel();applyHL();$('#zsel').hidden=false;
  if(o.center!==false)focusOn(id,o.scale);else keepVisible(id);
}
function keepVisible(id){
  if(!isNarrow()||$('#treeView').hidden)return;const p=P[id],v=vsize(),sx=cam.x+(p.x+BW/2)*cam.s,sy=cam.y+(p.y+BH/2)*cam.s,uh=usableH();
  if(sy>uh-BH*cam.s*.6||sy<40||sx<20||sx>v.w-20)focusOn(id,cam.s);
}
function setSheet(x){st.sheet=x;const el=$('#panel');el.className=x;if(x==='peek'&&st.sel)keepVisible(st.sel);}
function clearSel(){st.sel=null;st.to=null;panelOpen=false;$('#treeView').classList.remove('sheet');$('#panel').hidden=true;$('#zsel').hidden=true;applyHL();renderFocus();renderSelbar();}

/* ---------- részletpanel ---------- */
const lk=(id,extra)=>`<button class="lk" data-go="${id}">${esc(P[id].name)}${extra?`<small>${esc(extra)}</small>`:''}</button>`;
const chips=a=>a.length?`<div class="chips">${a.map(i=>lk(i,P[i].info)).join('')}</div>`:'<p class="hint">Nem szerepel az ábrán.</p>';
function renderPanel(){
  if(isNarrow()){renderFocus();renderSelbar();return;}
  const el=$('#panel'),p=P[st.sel];el.hidden=false;
  const par=parentsOf(st.sel),sp=spousesOf(st.sel),kids=kidsOf(st.sel),sib=sibsOf(st.sel);
  const A=ancestors(st.sel),D=descendants(st.sel);
  const unsure=P[st.sel].parFam&&P[st.sel].parFam.u.includes(st.sel);
  let path='';
  if(st.to){const r=bfsPath(st.sel,st.to);
    path=r?`<p class="hint">Legrövidebb út (${r.length-1} lépés):</p><ol class="path">${r.map(s=>`<li><span class="rel">${s.rel||'kiindulás'}</span>${lk(s.id)}</li>`).join('')}</ol>`:'<p class="hint">Nincs összekötő út az ábrán.</p>';}
  el.className=isNarrow()?st.sheet:'';
  el.innerHTML=`<button class="grab" id="pgrab" aria-label="Panel méretezése"><i></i></button><button class="x" id="px" aria-label="Bezárás">×</button>
    ${p.pre?`<div class="pre">${esc(p.pre)}</div>`:''}<h2>${esc(p.name)}</h2>
    <p class="meta">${[p.note,p.info].filter(Boolean).map(esc).join(' · ')||'Nincs további adat az ábrán.'}</p>
    <p class="meta">${P[st.sel].parFam?'':'Szülei nem szerepelnek az ábrán. '}${A.size?`${A.size} ismert felmenő`:''}${A.size&&D.size?' · ':''}${D.size?`${D.size} leszármazott`:''}</p>
    ${profileBlock(st.sel)}
    <h3>Kiemelés</h3>
    <div class="seg" id="modes">${[['line','Vérvonal'],['anc','Felmenők'],['desc','Leszármazottak'],['none','Nincs']].map(([k,t])=>`<button class="btn ${st.mode===k&&!st.to?'on':''}" data-mode="${k}">${t}</button>`).join('')}</div>
    <h3>Szülők</h3>${chips(par)}
    <h3>Házastárs</h3>${chips(sp)}
    <h3>Gyermekek</h3>${chips(kids)}
    ${sib.length?`<h3>Testvérek</h3>${chips(sib)}`:''}
    <h3>Kapcsolat másvalakivel</h3>
    <div class="mini2"><input id="pq" type="search" placeholder="Kihez? Írd be a nevét…" autocomplete="off" aria-label="Kapcsolat keresése"><div class="res" id="pres" hidden></div></div>
    ${st.to?`<div class="seg" style="margin-top:8px"><button class="btn" id="pclr">Útvonal törlése</button></div>`:''}${path}
    ${unsure?`<div class="warnbox">Ennél a személynél a szülő–gyermek kapcsolat az ábrán nem egyértelmű, ezért szaggatott vonal jelzi.</div>`:''}`;
  $('#px').onclick=clearSel;
  if($('#pedit'))$('#pedit').onclick=()=>openEditor(st.sel);
  {const g=$('#pgrab');let y0=null;
   g.onpointerdown=e=>{y0=e.clientY;g.setPointerCapture(e.pointerId);};
   g.onpointerup=e=>{const dy=e.clientY-y0;y0=null;
     if(dy<-25)setSheet('full');else if(dy>25){if(st.sheet==='full')setSheet('peek');else clearSel();}
     else setSheet(st.sheet==='peek'?'full':'peek');};}
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>select(b.dataset.go,{keepTo:!!st.to}));
  el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{st.mode=b.dataset.mode;st.to=null;renderPanel();applyHL();});
  if($('#pclr'))$('#pclr').onclick=()=>{st.to=null;renderPanel();applyHL();};
  attachSearch($('#pq'),$('#pres'),id=>{if(id!==st.sel){st.to=id;renderPanel();applyHL();}},st.sel);
}


/* ---------- telefon: Személy nézet és kijelölés-sáv ---------- */
const MODES=[['line','Vérvonal'],['anc','Felmenők'],['desc','Leszármazottak'],['none','Nincs']];
const modeBtns=()=>MODES.map(([k,t])=>`<button class="btn ${st.mode===k&&!st.to?'on':''}" data-mode="${k}">${t}</button>`).join('');
function pcard(i){const q=P[i],sub=[q.note,q.info].filter(Boolean).join(' · ');
  return `<button class="pc" data-go="${i}">${q.pre?`<span class="pre">${esc(q.pre)}</span>`:''}<span class="nm">${esc(q.name)}</span>${sub?`<small>${esc(sub)}</small>`:''}</button>`;}
const pcards=(a,empty)=>a.length?`<div class="cards">${a.map(pcard).join('')}</div>`:(empty?`<p class="hint">${empty}</p>`:'');
function renderSelbar(){
  const el=$('#selbar');if(!st.sel){el.innerHTML='';return;}
  const p=P[st.sel];
  el.innerHTML=`<div class="sb-top"><div class="sb-t"><b>${esc(p.name)}</b><small>${esc([p.note,p.info].filter(Boolean).join(' · '))||'&nbsp;'}</small></div><button class="btn pri" id="sbopen">Megnyitás</button><button class="sbx" id="sbx" aria-label="Bezárás">×</button></div><div class="seg rowscroll">${modeBtns()}</div>`;
  $('#sbopen').onclick=()=>openPerson(st.sel);
  $('#sbx').onclick=clearSel;
  el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{st.mode=b.dataset.mode;st.to=null;applyHL();renderSelbar();});
}
function renderFocus(){
  const box=$('#focusBox');
  if(!st.sel){box.innerHTML='<div class="fv-empty"><h2>Válassz egy személyt</h2><p class="hint">Keress névre a fenti mezőben, vagy koppints valakire a Fa fülön.</p></div>';return;}
  const id=st.sel,p=P[id],par=parentsOf(id),sp=spousesOf(id),kids=kidsOf(id),sib=sibsOf(id),A=ancestors(id),D=descendants(id);
  const unsure=p.parFam&&p.parFam.u.includes(id);
  let path='';
  if(st.to){const r=bfsPath(id,st.to);
    path=r?`<p class="hint">Legrövidebb út (${r.length-1} lépés):</p><ol class="path">${r.map(s=>`<li><span class="rel">${s.rel||'kiindulás'}</span>${lk(s.id)}</li>`).join('')}</ol>`:'<p class="hint">Nincs összekötő út az ábrán.</p>';}
  const pb=profileBlock(id);
  box.innerHTML=`<div class="fv-bar">${st.hist.length?'<button class="btn" id="fback">← Vissza</button>':'<span></span>'}<button class="btn" id="ftree">Megmutatom a fán</button></div>
    <h3 class="fv-h">Szülők</h3>${pcards(par,'Szülei nem szerepelnek az ábrán.')}
    <div class="fv-main">${p.pre?`<div class="pre">${esc(p.pre)}</div>`:''}<h2>${esc(p.name)}</h2>
      <p class="meta">${[p.note,p.info].filter(Boolean).map(esc).join(' · ')||'Nincs további adat az ábrán.'}</p>
      <p class="meta">${A.size?`${A.size} ismert felmenő`:''}${A.size&&D.size?' · ':''}${D.size?`${D.size} leszármazott`:''}</p></div>
    ${pb?`<div class="fv-prof">${pb}</div>`:''}
    ${sp.length?`<h3 class="fv-h">Házastárs</h3>${pcards(sp)}`:''}
    ${kids.length?`<h3 class="fv-h">Gyermekek</h3>${pcards(kids)}`:''}
    ${sib.length?`<h3 class="fv-h">Testvérek</h3>${pcards(sib)}`:''}
    <h3 class="fv-h">Kiemelés a fán</h3><div class="seg rowscroll">${modeBtns()}</div>
    <h3 class="fv-h">Kapcsolat másvalakivel</h3>
    <div class="mini2"><input id="pq" type="search" placeholder="Kihez? Írd be a nevét…" autocomplete="off" aria-label="Kapcsolat keresése"><div class="res" id="pres" hidden></div></div>
    ${st.to?`<div class="seg" style="margin-top:8px"><button class="btn" id="pclr">Útvonal törlése</button></div>`:''}${path}
    ${unsure?`<div class="warnbox">Ennél a személynél a szülő–gyermek kapcsolat az ábrán nem egyértelmű, ezért szaggatott vonal jelzi.</div>`:''}`;
  box.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>openPerson(b.dataset.go));
  if($('#fback'))$('#fback').onclick=()=>{const prev=st.hist.pop();if(prev){select(prev,{center:false});showTab('focus');const sc=document.querySelector('#focusView .scroll');if(sc)sc.scrollTop=0;}};
  $('#ftree').onclick=()=>showTab('tree');
  if($('#pedit'))$('#pedit').onclick=()=>openEditor(st.sel);
  box.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{st.mode=b.dataset.mode;st.to=null;renderFocus();renderSelbar();applyHL();});
  if($('#pclr'))$('#pclr').onclick=()=>{st.to=null;renderFocus();applyHL();};
  attachSearch($('#pq'),$('#pres'),x=>{if(x!==st.sel){st.to=x;renderFocus();applyHL();}},st.sel);
}
function openPerson(id){
  if(!isNarrow()){showTab('tree');select(id,{scale:.95});return;}
  if(st.sel&&st.sel!==id){st.hist.push(st.sel);if(st.hist.length>40)st.hist.shift();}
  select(id,{center:false});showTab('focus');
  const sc=document.querySelector('#focusView .scroll');if(sc)sc.scrollTop=0;
}

/* ---------- keresés ---------- */
const hay={};ids.forEach(i=>{const p=P[i];hay[i]=norm([p.pre,p.name,p.note,p.info].join(' '));});
function find(q,skip){
  const t=norm(q).split(/\s+/).filter(Boolean);if(!t.length)return[];
  return ids.filter(i=>i!==skip&&t.every(x=>hay[i].includes(x))).sort((a,b)=>{
    const na=norm(P[a].name),nb=norm(P[b].name);const sa=na.startsWith(t[0])?0:na.includes(t[0])?1:2,sb=nb.startsWith(t[0])?0:nb.includes(t[0])?1:2;
    return sa-sb||(P[a].year||9999)-(P[b].year||9999);});
}
function attachSearch(inp,box,pick,skip){
  let act=-1,list=[];
  const draw=()=>{list=find(inp.value,skip).slice(0,14);act=list.length?0:-1;
    if(!inp.value.trim()){box.hidden=true;return;}
    box.hidden=false;box.innerHTML=list.length?list.map((i,k)=>`<button class="ri ${k===act?'act':''}" role="option" data-id="${i}"><b>${esc(P[i].name)}</b><small>${esc([P[i].pre,P[i].note,P[i].info].filter(Boolean).join(' · ')||'—')}</small></button>`).join(''):'<div class="ri"><span class="none">Nincs találat.</span></div>';
    box.querySelectorAll('.ri[data-id]').forEach(b=>b.onmousedown=e=>{e.preventDefault();go(b.dataset.id);});};
  const go=id=>{box.hidden=true;inp.value='';inp.blur();pick(id);};
  inp.addEventListener('input',draw);
  inp.addEventListener('focus',draw);
  inp.addEventListener('blur',()=>setTimeout(()=>{box.hidden=true;},120));
  inp.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!list.length)return;act=(act+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;box.querySelectorAll('.ri').forEach((b,k)=>b.classList.toggle('act',k===act));}
    else if(e.key==='Enter'&&list[act])go(list[act]);
    else if(e.key==='Escape'){box.hidden=true;inp.blur();}
  });
}
attachSearch($('#q'),$('#res'),id=>{openPerson(id);});
addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)){e.preventDefault();$('#q').focus();}
  if(e.key==='Escape'&&st.sel&&document.activeElement===document.body)clearSel();});

/* ---------- profilok: tárolás ---------- */
const PS={mode:'init',admin:false,map:new Map(),note:'',db:null,assets:null,loaded:false};
const emptyVal=v=>v==null||v===''||(Array.isArray(v)&&!v.some(r=>r&&(r.when||r.what)));
const filled=d=>FIELD_KEYS.filter(k=>!emptyVal(d[k]));
const hasProfile=id=>{const e=PS.map.get(id);return !!e&&(filled(e.d).length>0||!!e.d.photo||!!e.d.photoData);};
const isShared=d=>d.status==='deceased'||d.consent===true;
const feat=f=>PLAN.launchAllFree||PLAN.rank[PLAN.tier]>=PLAN.rank[PLAN.features[f]];
function cleanProfile(d){
  const o={};
  FIELD_KEYS.forEach(k=>{
    if(k==='tl'){const r=(d.tl||[]).map(x=>({when:String(x.when||'').trim(),what:String(x.what||'').trim()})).filter(x=>x.when||x.what);if(r.length)o.tl=r;}
    else{const v=String(d[k]||'').trim();if(v)o[k]=v;}
  });
  if(d.status==='deceased'||d.status==='living')o.status=d.status;
  if(d.consent===true&&o.status!=='deceased')o.consent=true;
  if(d.photo)o.photo=d.photo;if(d.photoData)o.photoData=d.photoData;
  return o;
}
const LS_KEY='csizi.profiles.v1';
function lsRead(){try{return JSON.parse(localStorage.getItem(LS_KEY)||'{}');}catch(e){return {};}}
function lsWrite(o){try{localStorage.setItem(LS_KEY,JSON.stringify(o));return true;}catch(e){return false;}}
function profChanged(){
  ids.forEach(i=>nodeEl[i].classList.toggle('hasp',hasProfile(i)));
  const r=$('#role');
  const txt={local:'Helyi mód',nodb:'Profilokhoz bejelentkezés kell'}[PS.mode]||(PS.mode==='db'?(PS.admin?'Szerkesztő':'Olvasó'):'');
  r.hidden=!txt;r.textContent=txt;r.classList.toggle('ok',PS.mode==='db'&&PS.admin);
  if(st.sel&&document.activeElement&&document.activeElement.id!=='pq'&&edEl.hidden)renderPanel();
  if(!$('#infoView').hidden)renderInfo();
}
function initLocal(){
  PS.mode='local';PS.admin=true;PS.loaded=true;
  const o=lsRead();PS.map=new Map(Object.entries(o).map(([id,d])=>[id,{d,shared:isShared(d)}]));
  profChanged();
}
async function initStore(){
  const C=window.claude;
  if(!C||typeof C.use!=='function'){initLocal();return;}
  const race=(p,ms)=>Promise.race([Promise.resolve(p).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),ms))]);
  const [db,user]=await Promise.all([race(C.use('db'),10000),race(C.use('user'),10000)]);
  if(!db){PS.mode='nodb';profChanged();return;}
  PS.db=db;PS.mode='db';
  try{PS.admin=!!(user&&await user.canEdit());}catch(e){PS.admin=false;}
  if(PS.admin)PS.assets=await race(C.use('assets'),4000);
  const sh=new Map(),pr=new Map();
  const merge=()=>{const m=new Map();sh.forEach((d,id)=>m.set(id,{d,shared:true}));pr.forEach((d,id)=>{if(!m.has(id))m.set(id,{d,shared:false});});PS.map=m;PS.loaded=true;PS.note='';profChanged();};
  const err=e=>{PS.note='A profilok most nem érhetők el ('+((e&&e.code)||'hiba')+').';profChanged();};
  const snap=(map)=>s=>{map.clear();s.docs.forEach(d=>map.set(d.id,d.data()));merge();};
  db.collection('profiles').onSnapshot(snap(sh),err);
  if(PS.admin)db.collection('profilesPrivate').onSnapshot(snap(pr),err);
  setTimeout(()=>{if(!PS.loaded){PS.note='A profilok betöltése tovább tart a szokásosnál…';profChanged();}},10000);
  profChanged();
}
async function saveProfile(id,raw){
  const d=cleanProfile(raw);d.updated=new Date().toISOString();
  if(PS.mode==='local'){
    const o=lsRead();o[id]=d;if(!lsWrite(o))throw {code:'storage'};
    PS.map.set(id,{d,shared:isShared(d)});profChanged();return;
  }
  const sh=isShared(d);
  await PS.db.collection(sh?'profiles':'profilesPrivate').doc(id).set(d);
  await PS.db.collection(sh?'profilesPrivate':'profiles').doc(id).delete();
}
async function deleteProfile(id){
  if(PS.mode==='local'){const o=lsRead();delete o[id];lsWrite(o);PS.map.delete(id);profChanged();return;}
  await PS.db.collection('profiles').doc(id).delete();await PS.db.collection('profilesPrivate').doc(id).delete();
}
function resizeImage(file,max){
  return new Promise((res,rej)=>{
    const img=new Image(),u=URL.createObjectURL(file);
    img.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');
      c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      c.toBlob(b=>b?res({blob:b,url:c.toDataURL('image/jpeg',.85)}):rej(new Error('kép')),'image/jpeg',.85);};
    img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('kép'));};img.src=u;
  });
}

/* ---------- profilok: megjelenítés ---------- */
const photoSrc=d=>d.photoData||(d.photo?'/_blob/'+d.photo:'');
function profileBlock(id){
  let out='';
  const e=PS.map.get(id);
  if(e&&hasProfile(id)){
    const d=e.d,src=photoSrc(d);
    out+=`<div class="prof">${src?`<img class="ph" alt="${esc(P[id].name)} fényképe" src="${esc(src)}">`:''}`;
    SECTIONS.forEach(sec=>{
      const fs=sec.fields.filter(f=>!emptyVal(d[f.k]));if(!fs.length)return;
      out+=`<h4>${esc(sec.title)}</h4><dl>`+fs.map(f=>f.type==='timeline'
        ?`<dt>${esc(f.t)}</dt><dd><ul class="tl">${d.tl.filter(r=>r.when||r.what).map(r=>`<li><b>${esc(r.when)}</b><span>${esc(r.what)}</span></li>`).join('')}</ul></dd>`
        :`<dt>${esc(f.t)}</dt><dd>${esc(d[f.k])}</dd>`).join('')+'</dl>';
    });
    if(PS.admin&&!e.shared)out+=`<div class="priv">Ezt a profilt csak a szerkesztők látják. Jelöld elhunytnak, vagy kérd a személy hozzájárulását, hogy a családtagok is lássák.</div>`;
    out+='</div>';
  }
  if(PS.admin&&feat('profiles'))out+=`<div class="seg" style="margin-top:12px"><button class="btn" id="pedit">${e&&hasProfile(id)?'Profil szerkesztése':'Profil kitöltése'}</button></div>`;
  if(PS.mode==='nodb'&&!PS.admin)out+=`<p class="hint">A profilok megtekintéséhez jelentkezz be, vagy kérj meghívót a családfa szerkesztőjétől.</p>`;
  if(PS.note)out+=`<p class="hint">${esc(PS.note)}</p>`;
  return out;
}

/* ---------- profilok: szerkesztő ---------- */
const edEl=document.createElement('div');edEl.id='editor';edEl.hidden=true;edEl.setAttribute('role','dialog');edEl.setAttribute('aria-modal','true');edEl.setAttribute('aria-label','Profil szerkesztése');
document.body.appendChild(edEl);
let ed=null;
function tlRow(w,t){
  const r=document.createElement('div');r.className='tlrow';
  r.innerHTML='<input type="text" inputmode="numeric" placeholder="Év" aria-label="Év" maxlength="12"><input type="text" placeholder="Mi történt?" aria-label="Esemény"><button type="button" class="btn" aria-label="Sor törlése">×</button>';
  r.children[0].value=w||'';r.children[1].value=t||'';r.children[2].onclick=()=>r.remove();return r;
}
function fieldHTML(f){
  const qs=f.q?`<details class="qs"><summary>Mit kérdezz meg?</summary><ul>${f.q.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></details>`:'';
  if(f.type==='timeline')return `<div class="fld"><span class="lb">${esc(f.t)}</span><div id="tlbox"></div><div class="seg"><button type="button" class="btn" id="tladd">+ Esemény</button>${['Házasság','Költözés','Iskola','Katonaság','Kitüntetés'].map(x=>`<button type="button" class="btn" data-pre="${x}">${x}</button>`).join('')}</div>${qs}</div>`;
  return `<div class="fld"><label for="f-${f.k}">${esc(f.t)}</label>${f.type==='area'?`<textarea id="f-${f.k}" data-k="${f.k}" rows="${f.rows||3}"></textarea>`:`<input id="f-${f.k}" data-k="${f.k}" type="text" autocomplete="off">`}${qs}</div>`;
}
function openEditor(id){
  const cur=PS.map.get(id),d=cur?JSON.parse(JSON.stringify(cur.d)):{};
  ed={id,photo:d.photo||'',photoData:d.photoData||'',dirty:false,old:d.photo||''};
  const p=P[id];
  edEl.innerHTML=`<form class="ed-box" id="edform" novalidate>
    <h2>${esc(p.name)}</h2><p class="sub">${esc([p.pre,p.note,p.info].filter(Boolean).join(' · '))||'Profil kitöltése. Minden mező elhagyható, csak a kitöltöttek jelennek meg.'}</p>
    <div class="fld"><span class="lb">Él még?</span><div class="stat" role="radiogroup" aria-label="Életben van-e">
      <label><input type="radio" name="status" value="deceased"> Elhunyt</label><label><input type="radio" name="status" value="living"> Él</label><label><input type="radio" name="status" value=""> Nem tudom</label></div>
      <div class="stat" id="consentRow"><label><input type="checkbox" id="consent"> A személy hozzájárult, hogy a profilja megjelenjen a családtagoknak</label></div>
      <p class="hint" id="visHint"></p></div>
    <div class="fld"><span class="lb">Fénykép</span><div class="phbox"><img id="phimg" alt="" hidden><div><input type="file" id="phfile" accept="image/*" aria-label="Fénykép kiválasztása"> <button type="button" class="btn" id="phdel" hidden>Fénykép törlése</button><p class="hint" id="phhint"></p></div></div></div>
    ${SECTIONS.map((s,i)=>`<details class="ed-sec" ${(i<2||s.fields.some(f=>!emptyVal(d[f.k])))?'open':''}><summary>${esc(s.title)}</summary>${s.fields.map(fieldHTML).join('')}</details>`).join('')}
    <p class="ed-msg" id="edmsg" role="status"></p>
    <div class="ed-actions"><button type="submit" class="btn pri" id="edsave">Mentés</button><button type="button" class="btn" id="edcancel">Mégse</button><button type="button" class="btn" id="edq">Kérdéslista másolása</button>${cur?'<button type="button" class="btn dng" id="eddel">Profil törlése</button>':''}</div>
  </form>`;
  const f=$('#edform');
  FIELD_KEYS.forEach(k=>{const el=f.querySelector(`[data-k="${k}"]`);if(el)el.value=d[k]||'';});
  const tb=$('#tlbox');(d.tl&&d.tl.length?d.tl:[]).forEach(r=>tb.appendChild(tlRow(r.when,r.what)));
  $('#tladd').onclick=()=>{const r=tlRow('','');tb.appendChild(r);r.children[0].focus();};
  f.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{const r=tlRow('',b.dataset.pre+': ');tb.appendChild(r);r.children[0].focus();});
  f.querySelectorAll('[name=status]').forEach(r=>{r.checked=(d.status||'')===r.value;});
  $('#consent').checked=d.consent===true;
  const vis=()=>{const s=f.querySelector('[name=status]:checked').value,c=$('#consent').checked;
    $('#consentRow').hidden=s==='deceased';
    $('#visHint').textContent=(s==='deceased'||c)?'A profilt a családfát megnyitó, bejelentkezett olvasók is látják.':'Amíg a személy nincs elhunytnak jelölve, vagy nincs hozzájárulás, a profilt csak a szerkesztők látják.';};
  f.addEventListener('change',e=>{ed.dirty=true;vis();});f.addEventListener('input',()=>{ed.dirty=true;});vis();
  const showPh=()=>{const src=photoSrc(ed),im=$('#phimg');im.hidden=!src;if(src)im.src=src;$('#phdel').hidden=!src;};
  const canPh=PS.mode==='local'||!!PS.assets;
  $('#phfile').hidden=!canPh;$('#phhint').textContent=canPh?'':'Fényképfeltöltés itt nem érhető el.';showPh();
  $('#phfile').onchange=async e=>{const file=e.target.files[0];if(!file)return;
    try{const r=await resizeImage(file,520);
      if(PS.mode==='local'){ed.photoData=r.url;}
      else{const up=await PS.assets.upload(r.blob,{type:'image/jpeg'});ed.photo=up.id;ed.photoData='';}
      ed.dirty=true;showPh();}catch(er){msg('A fénykép feltöltése nem sikerült.',true);}};
  $('#phdel').onclick=()=>{ed.photo='';ed.photoData='';ed.dirty=true;$('#phfile').value='';showPh();};
  const msg=(t,err)=>{const m=$('#edmsg');m.textContent=t;m.className='ed-msg'+(err?' err':'');};
  const close=()=>{edEl.hidden=true;edEl.innerHTML='';ed=null;document.body.style.overflow='';if(st.sel)renderPanel();const b=$('#pedit');if(b)b.focus();};
  let armed=false;
  $('#edcancel').onclick=()=>{if(ed.dirty&&!armed){armed=true;$('#edcancel').textContent='Biztosan eldobod a módosításokat?';return;}close();};
  if(cur)$('#eddel').onclick=async function(){if(!this.dataset.sure){this.dataset.sure=1;this.textContent='Biztosan törlöd?';return;}
    try{await deleteProfile(id);close();}catch(er){msg('A törlés nem sikerült.',true);}};
  $('#edq').onclick=async()=>{const t=questionText(id,collect());
    try{await navigator.clipboard.writeText(t);msg('A kérdéslistát a vágólapra másoltam.');}
    catch(e){let ta=$('#qta');if(!ta){ta=document.createElement('textarea');ta.id='qta';ta.readOnly=true;ta.rows=8;ta.style.cssText='width:100%;margin-top:8px';$('#edmsg').after(ta);}ta.value=t;ta.focus();ta.select();msg('Másold ki a szöveget innen.');}};
  function collect(){
    const o={};FIELD_KEYS.forEach(k=>{const el=f.querySelector(`[data-k="${k}"]`);if(el)o[k]=el.value;});
    o.tl=[...tb.children].map(r=>({when:r.children[0].value,what:r.children[1].value}));
    o.status=f.querySelector('[name=status]:checked').value;o.consent=$('#consent').checked;o.photo=ed.photo;o.photoData=ed.photoData;return o;}
  f.onsubmit=async e=>{e.preventDefault();$('#edsave').disabled=true;msg('Mentés…');
    try{await saveProfile(id,collect());
      if(ed.old&&ed.old!==ed.photo&&PS.assets){try{await PS.assets.delete(ed.old);}catch(x){}}
      close();}
    catch(er){$('#edsave').disabled=false;msg(er&&er.code==='invalid_argument'?'Nincs jogosultságod a mentéshez.':'A mentés nem sikerült. Próbáld újra.',true);}};
  edEl.hidden=false;document.body.style.overflow='hidden';
  if(!isNarrow()){const first=f.querySelector('textarea,input[type=text]');if(first)first.focus({preventScroll:true});}
  edEl.scrollTop=0;f.scrollTop=0;
}
edEl.addEventListener('keydown',e=>{if(e.key==='Escape'&&ed){e.preventDefault();$('#edcancel').click();}});
edEl.addEventListener('pointerdown',e=>{if(e.target===edEl&&ed)$('#edcancel').click();});
function questionText(id,d){
  const p=P[id];const lines=[`Családfa-kérdések: ${p.name}`,'','Kérlek, válaszolj arra, amit tudsz. Ami nem megy, nyugodtan hagyd ki. Egy-egy emlék, fénykép is nagy segítség.',''];
  let n=0;SECTIONS.forEach(s=>s.fields.forEach(f=>{if(!f.q||!emptyVal(d[f.k]))return;f.q.forEach(q=>{lines.push(`${++n}. ${q}`);});}));
  if(!n)lines.push('Minden mező ki van töltve.');return lines.join('\n');
}

/* ---------- fülek ---------- */
function showTab(t){
  if(t==='focus'&&!isNarrow())t='tree';
  ['tree','list','info','focus'].forEach(k=>{$('#'+k+'View').hidden=k!==t;$('#t-'+k).setAttribute('aria-selected',k===t);});
  if(t==='list')renderList();if(t==='info')renderInfo();
  if(t==='focus')renderFocus();
  if(t==='tree'&&isNarrow())requestAnimationFrame(()=>{drawVP();if(st.sel)focusOn(st.sel,Math.max(cam.s,.7));});
}
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));

/* ---------- lista ---------- */
const sortS={k:'name',d:1};
function renderList(){
  const q=norm($('#lq').value).split(/\s+/).filter(Boolean);
  const rowOf=i=>({id:i,name:P[i].name,info:P[i].info||P[i].note,year:P[i].year,kid:kidsOf(i).length});
  let rows=ids.filter(i=>q.every(x=>hay[i].includes(x))).map(rowOf);
  const cmp={name:(a,b)=>a.name.localeCompare(b.name,'hu'),year:(a,b)=>(a.year||99999)-(b.year||99999),kid:(a,b)=>b.kid-a.kid};
  rows.sort((a,b)=>sortS.d*cmp[sortS.k](a,b));
  const opt=sortS.k+':'+sortS.d;if([...$('#ls').options].some(o=>o.value===opt))$('#ls').value=opt;
  const th=(k,t)=>`<th data-k="${k}" ${sortS.k===k?`aria-sort="${sortS.d>0?'ascending':'descending'}"`:''}>${t}${sortS.k===k?(sortS.d>0?' ↑':' ↓'):''}</th>`;
  const none='<span style="color:var(--muted)">—</span>';
  const names=a=>a.map(x=>esc(P[x].name));
  $('#listBox').innerHTML=`<p class="hint" style="margin:0 0 8px">${rows.length} személy. A névre kattintva a családfán is megnézheted.</p><table><thead><tr>${th('name','Név')}${th('year','Adat / év')}<th>Szülők</th><th>Házastárs</th>${th('kid','Gyermek')}</tr></thead><tbody>`+
    rows.map(r=>{const par=names(parentsOf(r.id)),sp=names(spousesOf(r.id));
      return `<tr><td>${P[r.id].pre?`<small style="color:var(--muted);font-style:italic">${esc(P[r.id].pre)} </small>`:''}<button class="lk" data-go="${r.id}">${esc(r.name)}</button></td><td class="num${r.info?'':' emp'}" data-l="Adat">${esc(r.info||'')}</td><td${par.length?'':' class="emp"'} data-l="Szülők">${par.join(' és ')||none}</td><td${sp.length?'':' class="emp"'} data-l="Házastárs">${sp.join(', ')||none}</td><td class="num${r.kid?'':' emp'}" data-l="Gyermek">${r.kid||''}</td></tr>`;}).join('')+'</tbody></table>';
  $('#listBox').querySelectorAll('th[data-k]').forEach(h=>h.onclick=()=>{const k=h.dataset.k;if(sortS.k===k)sortS.d*=-1;else{sortS.k=k;sortS.d=1;}renderList();});
  $('#listBox').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{openPerson(b.dataset.go);});
}
$('#lq').addEventListener('input',renderList);
$('#ls').addEventListener('change',e=>{const [k,d]=e.target.value.split(':');sortS.k=k;sortS.d=+d;renderList();});

/* ---------- értelmezés ---------- */
function renderInfo(){
  const couples=FAM.filter(f=>f.p.length===2),withKids=FAM.filter(f=>f.c.length);
  const years=ids.filter(i=>P[i].year).map(i=>P[i]).sort((a,b)=>a.year-b.year);
  const biggest=[...FAM].sort((a,b)=>b.c.length-a.c.length)[0];
  const young=['abigel','boldizsar'];
  const ancY=new Set();young.forEach(y=>ancestors(y).forEach(x=>ancY.add(x)));
  const depth=(()=>{let best=0;const d=(i,n)=>{best=Math.max(best,n);parentsOf(i).forEach(x=>d(x,n+1));};young.forEach(y=>d(y,0));return best;})();
  const merges=couples.filter(f=>f.p.every(x=>P[x].parFam)).map(f=>{
    const lab=x=>{const pf=P[x].parFam;return `${esc(P[x].name)} <span style="color:var(--muted)">(szülei: ${pf.p.map(y=>esc(P[y].name)).join(' és ')})</span>`;};
    return `<li>${lab(f.p[0])} és ${lab(f.p[1])}</li>`;});
  const checks=[];FAM.forEach(f=>f.u.forEach(c=>checks.push(`${lk(c)} <span style="color:var(--muted)">szülei: ${f.p.map(x=>esc(P[x].name)).join(' és ')}</span>`)));
  const ico=(d)=>`<svg width="120" height="46" viewBox="0 0 120 46" fill="none" stroke="var(--line)" stroke-width="1.7" stroke-linecap="round">${d}</svg>`;
  $('#infoBox').innerHTML=`
  <h2>Mit mutat ez a fa?</h2>
  <p>Az ábra a leszármazási vonalakat követi a legrégebbi ismert felmenőktől (jobb felül, 16. századtól) a legfiatalabbakig (bal alul). Több különálló család ága fut össze benne: minden házasságnál két család vonala találkozik, és az ő közös gyermekük viszi tovább a következő sort.</p>
  <div class="kpis">
    <div class="kpi"><b>${ids.length}</b><span>személy</span></div>
    <div class="kpi"><b>${couples.length}</b><span>házaspár</span></div>
    <div class="kpi"><b>${withKids.length}</b><span>család gyermekekkel</span></div>
    <div class="kpi"><b>${maxGen+1}</b><span>sor (nemzedék) az ábrán</span></div>
    <div class="kpi"><b>${years[0].year}–${years[years.length-1].year}</b><span>feltüntetett évszámok</span></div>
    <div class="kpi"><b>${ids.filter(hasProfile).length}/${ids.length}</b><span>kitöltött profil</span></div>
  </div>
  <h2>Hogyan olvasd?</h2>
  <div class="read">
    <div>${ico('<circle cx="52" cy="14" r="9"/><circle cx="68" cy="14" r="9"/>')}<b>Gyűrű: házaspár</b>Két név, köztük gyűrű. Alatta a gyermekeik.</div>
    <div>${ico('<path d="M20 4V16Q20 22 28 22H52Q60 22 60 34Q60 22 68 22H92Q100 22 100 16V4"/>')}<b>Kapocs: a gyermekekhez vezet</b>A házaspár alatti kapocsból vonal indul minden gyermekhez. Több vonal = testvérek.</div>
    <div>${ico('<path d="M10 12H110M30 12V40M90 12V40" stroke-dasharray="6 5"/>')}<b>Szaggatott vonal: ellenőrizendő</b>Ahol az ábrán nem egyértelmű, ki kinek a gyermeke, szaggatott vonal és „?” jelzi.</div>
  </div>
  <h2>Hol találkoznak az ágak?</h2>
  <p>Ezeknél a házasságoknál mindkét fél szülei szerepelnek az ábrán, vagyis két külön ismert család egyesül:</p>
  <ul class="merge">${merges.join('')}</ul>
  <h2>A legfiatalabbak felmenői</h2>
  <p>${lk('abigel')} és ${lk('boldizsar')} ismert felmenőinek száma együtt <b>${ancY.size}</b>, a leghosszabb felmenő-lánc <b>${depth}</b> lépés. A legkorábbi feltüntetett évszám: ${lk(years[0].id,'')} ${years[0].year}.</p>
  <p>A legnagyobb testvércsoport: ${biggest.c.map(c=>lk(c)).join(' ')} (${biggest.c.length} gyermek, szüleik: ${biggest.p.map(x=>esc(P[x].name)).join(' és ')}).</p>
  <h2>Hogyan gyűjts adatot a rokonoktól?</h2>
  <ul class="guide">
    <li>Az idősebb rokonokkal kezdd, ők emlékeznek a legtöbb nemzedékre.</li>
    <li>Egy beszélgetés legyen rövid (egy-két óra), és ne zúdítsd rájuk a kérdéseket. A neveket, dátumokat később is meg lehet kérdezni.</li>
    <li>Régi fényképek, iratok segítenek az emlékezésben. Mutass fotót, és kérdezz rá, ki van rajta.</li>
    <li>Ha zavarja a hangfelvétel, jegyzetelj. A profil szerkesztőjében minden mező alatt találsz kérdésjavaslatot, és a „Kérdéslista másolása” gombbal elküldhető kérdéssort kapsz.</li>
    <li>Élő rokon adatait csak a hozzájárulásával tedd láthatóvá. A program alapból elrejti a nem elhunyt, hozzájárulás nélküli profilokat az olvasók elől.</li>
  </ul>
  <p class="hint">Ötletek forrásai (a kivonatok alapján): <a href="https://familytreemagazine.com/storytelling/interviewing/interview-questions/" target="_blank" rel="noopener">Family Tree Magazine</a>, <a href="https://myheritage.com/wiki/How_to_interview_family_members_for_genealogy" target="_blank" rel="noopener">MyHeritage</a>, <a href="https://www.genealogy.com/articles/research/70_tipsoral.html" target="_blank" rel="noopener">Genealogy.com</a>, <a href="https://oralhistory.library.ucla.edu/pages/family_history" target="_blank" rel="noopener">UCLA</a>.</p>
  <h2>Ellenőrizendő pontok</h2>
  <p>Ezeket az ábrából nem lehetett egyértelműen leolvasni. Javítsd, ha tudod a valóságot:</p>
  <ul>${checks.map(c=>`<li>${c}</li>`).join('')}<li>A „Fekete–Irinyi” oszlopban (Fekete Péter → Irinyi György → Fekete László) a vezetéknevek váltakoznak, ezért a két kapcsolat szaggatott.</li></ul>
  <p class="hint">Forrás: csizi_final_final_v5.pdf. A szerkezet kézi leolvasással készült, egy elírás vagy rossz kapcsolat bármelyik helyen előfordulhat.</p>`;
  $('#infoBox').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{openPerson(b.dataset.go);});
}

/* ---------- indítás ---------- */
function layoutNav(){$('#q').placeholder=isNarrow()?'Keresés…':'Keresés névre, helyre, évre…  ( / )';const nav=document.querySelector('.tabs');if(isNarrow())$('#app').appendChild(nav);else document.querySelector('.top').appendChild(nav);}
initStore();
layoutNav();mqM.addEventListener('change',()=>{layoutNav();if(!isNarrow()&&!$('#focusView').hidden)showTab('tree');if(st.sel){renderPanel();$('#panel').hidden=!panelOpen;}drawVP();});
$('#cnt').textContent=`${ids.length} személy · ${FAM.filter(f=>f.p.length===2).length} házaspár`;
addEventListener('resize',drawVP);
document.getElementById('panel').addEventListener('wheel',e=>e.stopPropagation());
requestAnimationFrame(()=>{
  const start='abigel';st.sel=start;panelOpen=!isNarrow();
  renderPanel();$('#panel').hidden=!panelOpen;applyHL();$('#zsel').hidden=false;
  const p=P[start];Object.assign(cam,camFor(p.x+BW/2,p.y-BH*1.6,isNarrow()?.8:.62));applyCam();
  if(isNarrow())showTab('focus');
});
})();
