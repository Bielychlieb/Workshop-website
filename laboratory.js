(() => {
'use strict';
const cyan='#76e4e5', lilac='#ab9de8', amber='#e8b675', green='#88e5b6', white='#e1eff7';
const steel=['#7894a4','#294351','#38596a'], graphite=['#355265','#122737','#1e3848'], ceramic=['#d5e1e1','#708996','#94a7ac'];
const clamp=v=>Math.min(1,Math.max(0,v)), ease=v=>{v=clamp(v);return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t, lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const stages=(t,items)=>items[Math.min(items.length-1,Math.floor(t*items.length))];
function camera(t,view,orbit,focus=[0,1.3,0]){
  const drift=ease(t/.24)*.26+ease((t-.68)/.28)*.13;
  return {yaw:view==='Overhead'?0:-.56+drift+orbit,pitch:view==='Overhead'?Math.PI*.499:.43+.12*ease(t/.3),target:focus,zoom:view==='Follow'?1.65:1.03+.07*Math.sin(Math.PI*t)};
}
function jet(v,t){
  v.floor();v.platform([0,.10,0],[9,.2,5.4],graphite);
  const approach=ease((t-.31)/.38),grip=ease((t-.69)/.11),lift=ease((t-.81)/.17);
  const target=[2.05,.52+lift*1.7,.45], base=[-2.3,.68,-.35];
  v.box([-2.3,.35,-.35],[1.55,.42,1.55],steel);
  const wrist=lerp([-.7,2.65,-.9],[target[0],target[1]+.58,target[2]],approach);
  // Two equal-length links meet at the elbow in the vertical target plane.
  const dx=wrist[0]-base[0],dz=wrist[2]-base[2],dy=wrist[1]-base[1];
  const radius=Math.hypot(dx,dz),dist=Math.hypot(radius,dy),offset=Math.sqrt(Math.max(0,2.65**2-dist**2/4));
  const reach=radius/2-offset*dy/dist,elbow=[base[0]+reach*dx/radius,base[1]+dy/2+offset*radius/dist,base[2]+reach*dz/radius];
  v.rod(base,elbow,.27,ceramic,'#819ca8');v.rod(elbow,wrist,.23,steel,'#7e9fb2');
  for(const joint of [base,elbow,wrist]){v.dot(joint,.31,'#243f51');v.dot([joint[0],joint[1],joint[2]+.12],.16,cyan);}
  v.box(wrist,[.8,.26,.45],steel);for(const side of [-1,1])v.box([wrist[0]+side*(.47-.18*grip),wrist[1]-.33,wrist[2]],[.11,.62,.30],ceramic);
  v.ellipsoid(target,[.31,.23,.50],['#445564','#5b7181','#788e9c','#9eafbb','#c2cdd6']);v.box([target[0],target[1]+.23,target[2]-.11],[.07,.05,.16],graphite);
  v.box([3.1,.49,-1.22],[.7,.58,.7],['#be8e73','#6b4944','#8e5e50']);v.box([.75,.47,1.65],[.6,.52,.6],['#8a9cc5','#4c617e','#667aa0']);
  const eye=[-3,3.5,1.8];v.rod([-3,.2,1.8],eye,.07,steel);v.box(eye,[.55,.36,.5],graphite);
  if(t<.48){for(const x of [1.3,2.8])for(const z of [-.3,1.1])v.line(eye,[x,.35,z],'#4b817e');}
  if(t>.16){const corners=[[-.4,-.53],[.4,-.53],[.4,.53],[-.4,.53],[-.4,-.53]];
    v.shape(corners.map(([x,z])=>[target[0]+x,target[1]+.21,target[2]+z]),null,green,2);}
  if(t>.26&&t<.81){v.line([-.7,2.65,-.9],[2.05,1.1,.45],cyan,1.8);}
  v.label([2.4,target[1]+.88,1.4],stages(t,['Camera field','Mouse selected','Approach','Lift']),green);
  v.label([-2.8,1.2,1.4],'Shoulder joint');v.label([elbow[0],elbow[1]+.55,elbow[2]],'Elbow');
}
function network(v,t,root){
  const s=root.labState;if(!s)return;
  const pos=([x,y],h=0)=>[(x-6)*.87,h,(y-3.5)*.87];
  const heat=root.querySelector('[data-heat]').checked;
  const visited=new Set(s.search?s.run.explored.slice(0,s.step).map(n=>n.node.pos.join()):[]);
  const frontier=new Set(s.search?s.run.explored[s.step].frontier.map(p=>p.join()):[]);
  for(let y=0;y<8;y++)for(let x=0;x<13;x++){
    const p=[x,y],key=p.join(),k=s.signal(p)/100;
    const top=frontier.has(key)?'#468d9a':visited.has(key)?'#685785':heat?'rgb('+Math.round(69-42*k)+','+Math.round(56+65*k)+','+Math.round(49+83*k)+')':'#243b4c';
    const [a,,b]=pos(p);v.layer=-35;v.shape([[a-.415,0,b-.415],[a+.415,0,b-.415],[a+.415,0,b+.415],[a-.415,0,b+.415]],top);v.layer=0;
    if(s.walls.has(key))v.box(pos(p,.3),[.79,.6,.79],['#b89a74','#65533f','#827057'],'#947b5b');
  }
  for(const p of s.towers){const [x,,z]=pos(p);v.rod([x,0,z],[x,1.2,z],.09,steel);v.dot([x,1.24,z],.15,cyan);
    if(heat){v.ring(x,.08,z,1.3,'#6fc2c5');v.ring(x,.4,z,.72+.32*(s.travel%1),'#6498a5');v.ring(x,1,z,.44,'#83acaf');}}
  if(!s.search)for(const [route,color] of [[s.standard,amber],[s.aware,cyan]]){
    for(let i=1;i<route.path.length;i++)v.line(pos(route.path[i-1],.11),pos(route.path[i],.11),color,route===s.run?3.8:1.6);}
  const [x,,z]=pos(s.position);v.box([x,.31,z],[.57,.46,.65],ceramic);v.dot([x,.56,z],.1,green);
  v.label(pos(s.source,1),'Start');v.label(pos(s.goal,1.15),'Delivery',green);
}
function transformer(v,t){
  const tokens=['The','robot','detects','an','obstacle','and'], stage=Math.min(7,Math.floor(t*8));
  const spread=ease(t*8);const nodes=tokens.map((word,i)=>[(i-2.5)*1.85*mix(.52,1,spread),1+.25*Math.sin(i),-1.35]);
  v.floor();
  if(stage<4){
    nodes.forEach((p,i)=>{v.box(p,[1.24,.35,.7],graphite);v.label([p[0],p[1]+.44,p[2]],tokens[i]);
      if(stage>=2){const q=[p[0]+.34*Math.cos(i),p[1]+.28*Math.sin(i),1+.54*Math.cos(i)];v.line(p,q,lilac,2);v.dot(q,.10,cyan);}});
    if(stage===3){for(const [i,j,w] of [[1,4,3],[2,4,2],[0,1,1],[4,5,1.5]]){
      const a=nodes[i],b=nodes[j],mid=[(a[0]+b[0])/2,2.4,1.6];v.shape([a,mid,b],null,i===1?cyan:lilac,w);v.dot(lerp(a,mid,(t*8)%1),.11,white);}}
    if(stage===2)v.label([0,.2,2.2],'Projected vector coordinates');
  }else{
    const names=['Attention','Normalisation','Feed-forward','Normalisation'];
    for(let j=0;j<4;j++){const y=.35+j*.73;v.box([0,y,0],[4.7,.18,2.2],j%2?graphite:steel);
      v.label([2.7,y,.75],names[j],j%2?white:cyan);if(j<3)v.line([-1.6,y,0],[-1.6,y+.8,0],lilac,2);}
    v.shape([[-2.1,.4,0],[-3.1,.4,0],[-3.1,2.6,0],[-2.1,2.6,0]],null,amber,2);
    v.label([-3.7,1.5,0],'Residual',amber);v.dot([-1.6,.45+2.1*((t*8)%1),0],.16,cyan);
    if(stage>=5)v.label([0,3.65,0],stage===5?'Next-token scores':stage===6?'… and stops':'… and stops safely.',green);
  }
}
function thymio(v){
  const s=window.labTrace;if(!s)return;const unit=.69;
  const pt=(x,y,h)=>[(x-7.4)*unit,h,(y-2)*unit];
  v.floor();v.platform([0,.02,0],[12,.12,4.8],['#b7c9c8','#475858','#647977']);
  const trail=Array.from(s.path.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g),m=>pt(+m[1],+m[2],.1));
  for(let i=1;i<trail.length;i++)v.line(trail[i-1],trail[i],s.i>=28?'#006766':'#1c4b65',2.8);
  const [x,,z]=pt(s.x,s.y,0),local=(f,l,h)=>[x+f*Math.cos(s.a)-l*Math.sin(s.a),h,z+f*Math.sin(s.a)+l*Math.cos(s.a)];
  const hull=[[-.44,-.34],[.24,-.34],[.46,-.18],[.46,.18],[.24,.34],[-.44,.34]];
  for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length];v.shape([local(...a,.13),local(...b,.13),local(...b,.48),local(...a,.48)],'#758891','#9caeb4');}
  v.shape(hull.map(p=>local(...p,.48)),'#e0eaed','#8d9eab');
  [-1,1].forEach((side,i)=>{v.rod(local(0,side*.31,.24),local(0,side*.42,.24),.20,graphite);v.dot(local(0,side*.41,.43),.08,s.command[i]<0?amber:s.command[i]>0?cyan:'#667784');});
  v.line(local(.05,0,.51),local(.42,0,.51),'#176e80',3);
  if(s.i>=28){for(let i=1;i<trail.length;i++)v.line(trail[i-1].map((v,i)=>i===1?.34:v),trail[i].map((v,i)=>i===1?.34:v),'#89fff2',2);}
}
function pi(v,t){
  v.floor();const open=1-ease((t-.52)/.32);
  v.box([0,.24,0],[6.4,.22,3.8],['#286057','#153b38','#1c4946']);
  const chip=[-.9,.56+1.35*open,.25],led=[1.8,.65+1.75*open,-.1];
  v.box(chip,[1.45,.27,1.3],graphite);v.box(led,[2.05,.18,1.92],graphite);
  for(let j=0;j<12;j++){const x=-2.75+j*.28;v.rod([x,.37,-1.38],[x,.78,-1.38],.045,['#bba67c','#e6d4a5']);}
  for(let i=0;i<8;i++)for(let j=0;j<8;j++)v.dot([led[0]+(i-3.5)*.22,led[1]+.12,led[2]+(j-3.5)*.2],.068,i+j<16*ease((t-.42)/.53)?green:'#3b5362');
  const path=[[-3,.38,1],[-1.9,.38,1],chip,[-.8,.42,-1.38],[1.8,.42,-1.38],led];
  for(let i=1;i<path.length;i++)v.line(path[i-1],path[i],cyan,1.7);
  const k=Math.min(4.999,t*5);v.dot(lerp(path[Math.floor(k)],path[Math.floor(k)+1],k%1),.13,white);
  v.label([-2.8,.62,1.6],'Power',amber);v.label([chip[0],chip[1]+.5,.4],'Processor');v.label([0,.87,-1.5],'GPIO');v.label([2.5,led[1]+.6,0],'LED matrix',green);
}
function balance(v,t){
  v.floor();const walk=Math.sin(2*Math.PI*t),lean=.28*walk;const hip=[lean,2.25,0],chest=[lean*.65,3.45,0];
  v.rod(hip,chest,.42,ceramic);v.dot([chest[0],4.1,0],.39,'#a8bdc7');
  for(const side of [-1,1]){
    const h=[lean+side*.32,2.25,0],lift=Math.max(0,walk*side),k=[side*.5,1.24+lift*.32,lift*.55],foot=[side*.57,.19+lift*.58,lift*.8];
    v.rod(h,k,.14,steel);v.rod(k,foot,.14,ceramic);v.dot(k,.19,cyan);v.box(foot,[.43,.21,.7],graphite);
    const shoulder=[chest[0]+side*.54,3.4,0],el=[side*.91,2.73,-side*walk*.3];v.rod(shoulder,el,.13,steel);v.rod(el,[side*1.06,2.13,-side*walk*.6],.12,ceramic);
  }
  v.line(hip,[lean,.04,0],amber,2);v.ring(lean,.03,0,.32,amber);v.label([lean+1.4,2.35,.2],'Centre of mass',amber);
  v.label([-2.1,1.23,0],'Motor control',cyan);v.label([1.8,.29,1],'Foot contact');
}
function workstation(v,t){
  v.floor();v.platform([0,.14,0],[7.6,.22,4.3],graphite);
  for(const x of [-3.8,3.8])for(const z of [-2.15,2.15])v.line([x,.22,z],[x,2.8,z],'#5b97a6');
  v.shape([[-3.8,2.8,-2.15],[3.8,2.8,-2.15],[3.8,2.8,2.15],[-3.8,2.8,2.15]],'rgba(66,152,162,.07)','#54828e');
  const spots=[[-3.1,1.2,1],[-2.4,1.3,-.9],[-.85,1.55,-.8],[.05,1.8,1.3],[1.2,.75,-.5],[2.65,.6,.65]];
  for(let i=1;i<spots.length;i++)v.line(spots[i-1],spots[i],i/7<t?cyan:'#486070',2);
  const names=['Instruction','Codex','Project files','Review','Python','MiniGrid'];
  spots.forEach((p,i)=>{v.box(p,i===5?[1.24,.12,1.1]:[.76,.49,.46],i%2?steel:graphite);v.label([p[0],p[1]+(i%2?.45:.78),p[2]],names[i],Math.floor(t*7)===i?cyan:white);});
  const step=Math.min(5.999,t*6);const route=[...spots,spots[1]];
  v.dot(lerp(route[Math.floor(step)],route[Math.floor(step)+1],step%1),.14,green);
  if(t>.76){v.shape([spots[5],[2.7,2.5,-1.6],[-2.4,2.5,-1.6],spots[1]],null,amber,2);v.label([0,2.9,-1.6],'Review test feedback',amber);}
}
const exhibits={ workstation:{title:'Inside the sandbox',note:'A proposed edit passes through human review before Python executes it. A failed behaviour check returns the result to the next instruction.',draw:workstation},
  balance:{title:'How a step shifts weight',note:'Conceptual gait study. Input from foot contact informs a balance decision and a change in motor targets.',draw:balance},
  pi:{title:'From a Python instruction to light',note:'Conceptual exploded board. Follow the signal from the processor through GPIO to the LED matrix.',draw:pi},
  jet:{title:'Recognise, reach and lift',note:'Conceptual JetArm reconstruction. Compare the selected mouse and gripper position with the recorded pickup.',draw:jet},
  network:{title:'Campus signal field',note:'Illustrative coverage increases from ochre to teal. Amber marks the short route and cyan the stronger-coverage route.',draw:network},
  transformer:{title:'Inside a transformer block',note:'A simplified 3D projection of high-dimensional vectors. Line intensity illustrates attention weights, one part of the model’s computation.',draw:transformer},
  thymio:{title:'The pen follows the wheels',note:'Ideal notebook trajectory. Cyan indicates forward wheel drive and amber indicates reverse. Use the movement-stage slider to inspect a command.',draw:thymio}
};
const motion=matchMedia('(prefers-reduced-motion: reduce)'),visible=new Set();
let frame=0,previous=0;
const staticMode=()=>motion.matches||document.body.classList.contains('still');
function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(update);}
function update(now){
  frame=0;const dt=previous?Math.min(.06,(now-previous)/1000):0;previous=now;
  let another=false;
  for(const s of visible){
    const manual=s.mode==='play'&&!staticMode();
    if(manual){s.t=clamp(s.t+dt/7);s.dirty=true;if(s.t===1){s.mode='hold';s.play.textContent='Replay';}else another=true;}
    if(!s.dirty)continue;s.dirty=false;
    const t=s.root.labProgress??s.t, focus=s.kind==='balance'?[0,2,0]:s.kind==='network'?[0,.1,0]:s.kind==='thymio'?[0,0,0]:[0,1.3,0];
    const view=s.select.value;
    if(view==='Follow'){
      if(s.kind==='network'&&s.root.labState){const [x,y]=s.root.labState.position;focus[0]=(x-6)*.67;focus[2]=(y-3.5)*.67;}
      if(s.kind==='thymio'&&window.labTrace){focus[0]=(window.labTrace.x-7.4)*.55;focus[2]=(window.labTrace.y-2)*.55;}
    }
    const v=new LabView(s.canvas,camera(staticMode()?1:t,view,s.orbit,focus));
    exhibits[s.kind].draw(v,t,s.root);v.flush();
  }
  if(another)wake();else previous=0;
}
function scrollScene(s){
  if(s.mode!=='scroll'||staticMode())return;
  const r=s.host.getBoundingClientRect();
  s.t=ease((innerHeight*.82-r.top)/(innerHeight*.52+r.height*.50));
  s.dirty=true;
}
function mount(kind,root,before){
  if(!root)return;
  const data=exhibits[kind],host=document.createElement('section');
  host.className='lab-station';host.dataset.lab=kind;
  host.innerHTML='<header><h4></h4><small>Concept model</small></header><div class="lab-viewport"><canvas role="img"></canvas></div><div class="lab-ui"><label>Camera <select aria-label="Camera angle"><option>Isometric</option><option>Overhead</option></select></label></div><p class="lab-note"></p>';
  host.querySelector('h4').textContent=data.title;
  host.querySelector('.lab-note').textContent=data.note;
  const canvas=host.querySelector('canvas');canvas.setAttribute('aria-label',data.title+'. '+data.note);
  if(!canvas.getContext('2d'))return;
  if(before)before.before(host);else root.prepend(host);
  const select=host.querySelector('select'),ui=host.querySelector('.lab-ui');
  if(['network','thymio'].includes(kind))select.add(new Option('Follow','Follow'));
  const s={kind,root,host,canvas,select,t:staticMode()?1:0,mode:'scroll',dirty:true,orbit:0};
  const paint=()=>{s.dirty=true;if(visible.has(s))wake();};
  select.onchange=paint;
  let pointer=null;
  canvas.onpointerdown=e=>{pointer=[e.clientX,s.orbit];canvas.setPointerCapture(e.pointerId);};
  canvas.onpointermove=e=>{if(pointer){s.orbit=Math.max(-.65,Math.min(.65,pointer[1]+(e.clientX-pointer[0])*.006));paint();}};
  canvas.onpointerup=canvas.onpointercancel=()=>pointer=null;
  if(['jet','balance','pi'].includes(kind)){
    const control=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;ui.append(b);return b;};
    s.play=control('Replay',()=>{if(s.mode==='play'){s.mode='hold';s.play.textContent='Resume';}
      else if(staticMode()){s.mode='hold';s.t=1;s.play.textContent='Replay';}
      else{if(s.play.textContent!=='Resume')s.t=0;s.mode='play';s.play.textContent='Pause';}paint();});
    control('Skip to result',()=>{s.mode='hold';s.t=1;s.play.textContent='Replay';paint();});
    control('Follow scroll',()=>{s.mode='scroll';s.play.textContent='Replay';scrollScene(s);paint();});
    if(kind==='jet'){const link=document.createElement('a');link.href=q('#slide-8')?'#pickup':'#pickup-recording';link.textContent='Watch the recorded pickup';ui.append(link);}
  }
  if(kind==='thymio')window.addEventListener('lab-trace',paint);
  root.addEventListener('lab-update',paint);root.addEventListener('change',paint);
  new ResizeObserver(paint).observe(canvas);
  new IntersectionObserver(([entry])=>{if(entry.isIntersecting){visible.add(s);scrollScene(s);paint();}else visible.delete(s);}).observe(host);
  return host;
}
const q=s=>document.querySelector(s);
for(const [kind,selector] of [['balance','#slide-1 aside'],['pi','#slide-5 aside'],['jet','#slide-8 aside']])mount(kind,q(selector));
for(const [kind,target] of [['network','.network-map'],['transformer','.transformer-scene']]){
  const root=q('[data-exhibit="'+kind+'"]'),old=root?.querySelector(target);
  if(old&&mount(kind,root,old))old.classList.add('lab-mounted');
}
if(q('.container-shell'))mount('workstation',q('[data-exhibit=dev]'),q('.container-shell'));
if(q('#trace svg'))mount('thymio',q('#trace .wrap'),q('#trace svg'));
if(!q('#slide-8')&&q('#pickup'))mount('jet',q('#pickup'),q('#pickup .challenge-grid'));
function refresh(){for(const s of visible){scrollScene(s);s.dirty=true;}wake();}
addEventListener('scroll',refresh,{passive:true});addEventListener('resize',refresh);
motion.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});
})();
