const byId = id => document.getElementById(id);
const quiet = matchMedia('(prefers-reduced-motion: reduce)');
const sections = [...document.querySelectorAll('[data-stop]')];
const sectionPicker = byId('presentationStop');
let active = 0;
for (const stop of sections) sectionPicker.add(new Option(stop.dataset.stop, stop.id));
function jump(index) {
  const stop = sections[index];
  if (stop) stop.scrollIntoView({behavior:'instant'});
}
sectionPicker.onchange = () => jump(sectionPicker.selectedIndex);
byId('sectionBack').onclick = () => jump(active - 1);
byId('sectionNext').onclick = () => jump(active + 1);
let queued = false;
function update() {
  queued = false;
  const marker = Math.min(innerHeight * .42, 220);
  active = 0;
  sections.forEach((stop, index) => { if (stop.getBoundingClientRect().top <= marker) active = index; });
  sectionPicker.selectedIndex = active;
  byId('sectionCount').textContent = (active + 1) + ' / ' + sections.length;
  byId('sectionBack').disabled = active === 0;
  byId('sectionNext').disabled = active === sections.length - 1;
  const windows = [...document.querySelectorAll('.chapter-tunnel')];
  const pulse = Math.max(0,...windows.map(node => {
    const r=node.getBoundingClientRect();
    return Math.max(0,1-Math.abs(r.top+r.height/2-innerHeight*.55)/(innerHeight*.72));
  }));
  document.documentElement.style.setProperty('--tunnel-pulse',pulse.toFixed(3));
  windows.forEach(node=>node.style.setProperty('--travel',Math.max(0,Math.min(1,(innerHeight-node.getBoundingClientRect().top)/(innerHeight+node.offsetHeight))).toFixed(3)));
}
function schedule() { if (!queued) { queued = true; requestAnimationFrame(update); } }
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
update();
byId('present').onclick = () => {
  const enabled=document.body.classList.toggle('presenting');
  byId('present').setAttribute('aria-pressed',enabled);
  byId('presentBar').hidden=!enabled;
};
byId('screen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { byId('sectionCount').textContent='Full screen unavailable'; }
};
byId('motionToggle').onclick = () => {
  const existing=byId('motion');
  const off=document.body.classList.toggle('still');
  if (existing && !existing.hidden && (existing.textContent==='Pause motion')===off) existing.click();
  byId('motionToggle').textContent=off?'Resume motion':'Pause motion';
};
byId('skip').onclick=()=>jump(active+1);
document.addEventListener('keydown',event=>{
  if (!document.body.classList.contains('presenting') || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      document.querySelector('dialog[open]') || event.target.closest?.('input,textarea,select,button,a,summary,video,[contenteditable]')) return;
  if (event.key==='ArrowRight'||event.key==='ArrowLeft') {event.preventDefault();jump(active+(event.key==='ArrowRight'?1:-1));}
});

const mediaDialog=byId('mediaViewer');
const gallery=[...document.querySelectorAll('figure')].filter(f=>f.querySelector('img,video'));
const categories=[...new Set(gallery.map(f=>f.closest('[data-stop]')?.dataset.stop || 'Demonstrations'))];
for(const name of categories) byId('mediaCategory').add(new Option(name,name));
let mediaIndex=0, origin=null, touchStart=null, galleryScroll=0;
function categoryOf(figure){return figure.closest('[data-stop]')?.dataset.stop || 'Demonstrations';}
function showMedia(index) {
  byId('viewerBody').querySelector('video')?.pause();
  mediaIndex=(index+gallery.length)%gallery.length;
  const figure=gallery[mediaIndex], original=figure.querySelector('img,video');
  const current=original.cloneNode(true);
  current.removeAttribute('loading');
  current.removeAttribute('width');
  current.removeAttribute('height');
  if(current.tagName==='VIDEO'){
    current.controls=true;
    current.preload='metadata';
    current.currentTime=original.currentTime;
  }
  byId('viewerBody').replaceChildren(current);
  byId('viewerCaption').textContent=figure.querySelector('figcaption')?.textContent || original.alt;
  byId('mediaCount').textContent=(mediaIndex+1)+' / '+gallery.length;
  byId('mediaCategory').value=categoryOf(figure);
  const next=gallery[(mediaIndex+1)%gallery.length].querySelector('img');
  if(next){const preload=new Image();preload.src=next.src;}
}
gallery.forEach((figure,index)=>{
  const button=document.createElement('button');
  button.className='media-open';button.textContent=figure.querySelector('video')?'Expand video':'Expand photo';
  figure.append(button);
  button.onclick=()=>{
    document.querySelectorAll('video').forEach(v=>v.pause());
    origin=button;
    galleryScroll=scrollY;
    showMedia(index);
    mediaDialog.showModal();
    document.documentElement.classList.add('viewing');
  };
});
byId('mediaPrev').onclick=()=>showMedia(mediaIndex-1);
byId('mediaNext').onclick=()=>showMedia(mediaIndex+1);
byId('mediaCategory').onchange=event=>showMedia(gallery.findIndex(f=>categoryOf(f)===event.target.value));
byId('closeViewer').onclick=()=>mediaDialog.close();
mediaDialog.addEventListener('close',()=>{
  byId('viewerBody').querySelector('video')?.pause();
  byId('viewerBody').replaceChildren();
  document.documentElement.classList.remove('viewing');
  origin?.focus({preventScroll:true});
  window.scrollTo({top:galleryScroll,behavior:'instant'});
});
mediaDialog.addEventListener('keydown',event=>{
  if(event.target.closest('video,select')||!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();showMedia(mediaIndex+(event.key==='ArrowRight'?1:-1));
});
byId('viewerBody').addEventListener('touchstart',event=>{touchStart=event.changedTouches[0].clientX;},{passive:true});
byId('viewerBody').addEventListener('touchend',event=>{
  if(touchStart===null)return;
  const delta=event.changedTouches[0].clientX-touchStart;
  if(Math.abs(delta)>55)showMedia(mediaIndex+(delta<0?1:-1));
  touchStart=null;
},{passive:true});
document.addEventListener('play',event=>document.querySelectorAll('video').forEach(video=>{if(video!==event.target)video.pause();}),true);
const mediaVisibility=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)e.target.pause();}));
document.querySelectorAll('video').forEach(v=>mediaVisibility.observe(v));

document.querySelectorAll('.sequence').forEach(sequence=>{
  const items=[...sequence.querySelectorAll('li')];
  const status=sequence.querySelector('output');
  let index=-1;
  sequence.querySelector('button').onclick=()=>{
    index=(index+1)%items.length;
    items.forEach((item,i)=>item.classList.toggle('lit',i===index));
    status.textContent=items[index].textContent;
  };
});
const latency=byId('delay');
function latencyRun(){
  const delay=Number(latency.value), obstacle=72, advance=20+delay*.075;
  const hit=advance>=obstacle;
  const robot=byId('latencyRobot');
  robot.getAnimations?.().forEach(a=>a.cancel());
  if(!quiet.matches && !document.body.classList.contains('still')) robot.animate([{left:'4%'},{left:Math.min(advance,obstacle)+'%'}],{duration:300+delay,fill:'forwards'});
  robot.style.left=Math.min(advance,obstacle)+'%';
  byId('latencyResult').textContent=hit?'The robot reaches the obstacle before stopping.':'The robot stops with distance to spare.';
}
latency.oninput=()=>byId('delayValue').textContent=latency.value+' ms';
byId('latencyRun').onclick=latencyRun;

const terrain=['...........','..###.###..','.......#...','..###..#...','...........','.#..####...','...........'];
const start=[0,6],goal=[10,0];
function search(informed) {
  const distance=(x,y)=>Math.abs(x-goal[0])+Math.abs(y-goal[1]);
  const key=(x,y)=>y*11+x;
  const queue=[{x:start[0],y:start[1],g:0,path:[key(...start)]}],best=new Map([[key(...start),0]]),visited=[];
  while(queue.length){
    if(informed)queue.sort((a,b)=>(a.g+distance(a.x,a.y))-(b.g+distance(b.x,b.y))||distance(a.x,a.y)-distance(b.x,b.y));
    const {x,y,g,path}=queue.shift();
    if(g!==best.get(key(x,y)))continue;
    visited.push(key(x,y));
    if(x===goal[0]&&y===goal[1])return {visited,path};
    for(const [dx,dy] of [[1,0],[0,-1],[-1,0],[0,1]]){
      const nx=x+dx,ny=y+dy,id=key(nx,ny);
      if(terrain[ny]?.[nx]!=='.'||(best.get(id)??Infinity)<=g+1)continue;
      best.set(id,g+1);queue.push({x:nx,y:ny,g:g+1,path:[...path,id]});
    }
  }
}
const comparisons=[['bfs',false],['astar',true]].map(([id,informed])=>{
  const cells=[...terrain.join('')].map((tile,i)=>{
    const cell=document.createElement('span');
    if(tile==='#')cell.className='wall';
    if(i===keyFor(start))cell.textContent='S';
    if(i===keyFor(goal))cell.textContent='G';
    byId(id).append(cell);return cell;
  });
  return {...search(informed),cells,id};
});
function keyFor([x,y]){return y*11+x;}
let compareTimer;
byId('searchRun').onclick=()=>{
  clearInterval(compareTimer);
  let step=0;
  comparisons.forEach(({cells})=>cells.forEach(cell=>cell.classList.remove('visited','path','frontier')));
  const limit=Math.max(...comparisons.map(c=>c.visited.length));
  function render(){
    for(const {visited,path,cells,id} of comparisons){
      cells.forEach(cell=>cell.classList.remove('frontier'));
      visited.slice(0,step).forEach(i=>cells[i].classList.add('visited'));
      if(step<visited.length)cells[visited[step]].classList.add('frontier');
      if(step>=visited.length){path.forEach(i=>cells[i].classList.add('path'));byId(id+'Count').textContent=visited.length+' cells expanded · '+(path.length-1)+' moves';}
      else byId(id+'Count').textContent=Math.min(step,visited.length)+' cells expanded';
    }
    if(step>=limit)clearInterval(compareTimer);
    step++;
  }
  if(quiet.matches||document.body.classList.contains('still')){step=limit;render();}
  else{render();compareTimer=setInterval(render,36);}
};
const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('in-view',entry.isIntersecting)),{threshold:.12});
document.querySelectorAll('.case-study,.chapter-lead,.reflection-columns').forEach(node=>reveal.observe(node));
const phaseMessages=[
  'Plan: BFS proposes the next cell on a shortest route around fixed obstacles.',
  'Evaluate: predict the pedestrian’s next position and check Manhattan distance.',
  'Decide: proceed, wait if safe, or find another legal neighbour.',
  'Move: apply the chosen action. A wait leaves the robot in the current cell.',
  'Repeat: the pedestrian can move again, so the checks run for the next step.'
];
let phase=-1;
byId('inspectPhase').onclick=()=>{
  phase=(phase+1)%phaseMessages.length;
  document.querySelectorAll('.route-meter li').forEach((node,i)=>node.classList.toggle('lit',i===phase));
  const grid=byId('routeGrid');
  grid.dataset.phase=phase;
  grid.dispatchEvent(new Event('phasechange'));
  const metrics=(phase===1||phase===2)?' '+grid.getAttribute('aria-label')+'.':'';
  byId('phaseText').textContent=phaseMessages[phase]+metrics;
  if(phase===3&&!byId('routeStep').disabled)byId('routeStep').click();
};
