(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const find = (root, query) => root.querySelector(query);
  function timeline(root, duration, render, speed = () => 1) {
    let elapsed = 0, last = 0, frame = 0, playing = true, visible = false, started = false;
    const pause = find(root,'[data-pause]');
    const done = () => elapsed >= duration();
    function sync(){
      cancelAnimationFrame(frame);
      last = 0;
      pause.textContent = playing && !done() ? 'Pause' : 'Play';
      pause.disabled = reduced.matches || done();
      root.classList.toggle('tech-moving', playing && visible && !document.hidden && !reduced.matches && !document.body.classList.contains('still') && !done());
      if (root.classList.contains('tech-moving')) frame = requestAnimationFrame(tick);
    }
    function tick(now){
      if (last) elapsed = Math.min(duration(),elapsed+(now-last)*speed());
      last=now;
      render(elapsed);
      if(done())sync();else frame=requestAnimationFrame(tick);
    }
    function replay(){
      playing = true;
      elapsed = reduced.matches ? duration() : 0;
      render(elapsed);
      sync();
    }
        let useScroll = root.dataset.exhibit === 'website';
    const scrollProgress = () => {
      if (!useScroll || !visible || reduced.matches || document.body.classList.contains('still')) return;
      const box = root.getBoundingClientRect();
      elapsed = duration() * Math.max(0,Math.min(1,(innerHeight*.8-box.top)/(box.height*.75+innerHeight*.3)));
      playing = false;render(elapsed);sync();
    };
    if(useScroll){
      addEventListener('scroll',scrollProgress,{passive:true});
      const button=document.createElement('button');button.textContent='Follow scroll';
      button.onclick=()=>{useScroll=true;scrollProgress();};pause.parentElement.append(button);
    }
    pause.onclick=()=>{useScroll=false;playing=!playing;sync();};
    find(root,'[data-replay]').onclick=()=>{useScroll=false;replay();};
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible&&!started){started=true;replay();}else sync();if(visible)scrollProgress();
    },{threshold:.05}).observe(root);
    document.addEventListener('visibilitychange',sync);
    new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
    reduced.addEventListener('change',replay);
    render(reduced.matches?duration():0);
    sync();
    return replay;
  }
  const network = document.querySelector('[data-exhibit="network"]');
  const columns = 13, rows = 8, cell = 30;
  const source=[1,4], goal=[11,4], towers=[[2,0],[9,0]];
  const walls=new Set(['1,5','2,5','3,5','5,5','6,5','7,5','8,5','10,5','11,5','4,2','7,2','7,3','4,6','9,6']);
  const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const distance=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
  const signal=([x,y])=>Math.round(Math.max(14,Math.max(...towers.map(([a,b])=>100-15*Math.hypot(x-a,y-b)))-(y>=4?25:0)));
  function plan(networkAware){
    const start={pos:source,g:0,h:distance(source,goal),path:[source]};
    const frontier=[start], best=new Map([[source.join(),0]]), explored=[];
    while(frontier.length){
      frontier.sort((a,b)=>a.g+a.h-b.g-b.h||a.h-b.h);
      const node=frontier.shift();
      if(node.g!==best.get(node.pos.join()))continue;
      explored.push({node,frontier:frontier.map(n=>n.pos)});
      if(same(node.pos,goal)) return {path:node.path,explored};
      const [x,y]=node.pos;
      for(const pos of [[x+1,y],[x,y-1],[x-1,y],[x,y+1]]){
        if(pos[0]<0||pos[0]>=columns||pos[1]<0||pos[1]>=rows||walls.has(pos.join()))continue;
        const g=node.g+1+(networkAware && signal(pos)<53 ? 4:0);
        if(g >= (best.get(pos.join())??Infinity))continue;
        best.set(pos.join(),g);
        frontier.push({pos,g,h:distance(pos,goal),path:[...node.path,pos]});
      }
    }
  }
  const standard=plan(false), aware=plan(true);
  const point=([x,y])=>[x*cell+cell/2,y*cell+cell/2];
  const poly=path=>path.map(pos=>point(pos).join(',')).join(' ');
  const routeSummary=(result,label)=>label+' · '+(result.path.length-1)+' moves · mean signal '+Math.round(result.path.reduce((sum,p)=>sum+signal(p),0)/result.path.length);
  find(network,'[data-short]').textContent=routeSummary(standard,'Short route');
  find(network,'[data-strong]').textContent=routeSummary(aware,'Stronger coverage');
  const cells=Array.from({length:columns*rows},(_,i)=>{
    const x=i%columns,y=Math.floor(i/columns),p=[x,y],strength=signal(p);
    return '<rect data-cell="'+p.join()+'" x="'+(x*cell+1)+'" y="'+(y*cell+1)+'" width="28" height="28" rx="2" class="'+(walls.has(p.join())?'obstacle':'floor')+'" style="--signal:'+strength/100+'"/>';
  }).join('');
  const station=towers.map(p=>'<g class="access" transform="translate('+point(p).join(' ')+')"><circle class="signal-ring" r="9"/><circle class="signal-ring delay" r="9"/><path d="M-6 1 Q0-6 6 1 M-3 4 Q0 0 3 4 M0 6v1"/></g>').join('');
  const marker=(p,letter,cls)=>'<g class="'+cls+'" transform="translate('+point(p).join(' ')+')"><rect x="-9" y="-9" width="18" height="18" rx="3"/><text y="4" text-anchor="middle">'+letter+'</text></g>';
  find(network,'.network-map').innerHTML='<svg viewBox="0 0 390 240" role="img" aria-label="Route map with amber obstacles, two access points, start S and destination D">'+cells+station+'<polyline class="candidate short-path" points="'+poly(standard.path)+'"/><polyline class="candidate strong-path" points="'+poly(aware.path)+'"/><polyline class="selected-path" pathLength="1"/>'+marker(source,'S','start-marker')+marker(goal,'D','goal-marker')+'<g class="delivery-bot"><rect x="-7" y="-9" width="14" height="18" rx="3"/><path d="M-8 -5v9 M8 -5v9 M-3 -3h6 M0 0v5"/></g></svg>';
  const grid=new Map([...network.querySelectorAll('[data-cell]')].map(n=>[n.dataset.cell,n]));
  const status=find(network,'.tech-status'), mode=find(network,'[data-mode]');
  const selected=find(network,'.selected-path'), robot=find(network,'.delivery-bot');
  let run=standard, rendered=-1;
  const searchTime=2400, revealTime=620, moveTime=145;
  function updateNetwork(ms){
    const count=run.explored.length;
    const step=Math.min(count-1,Math.floor(count*ms/searchTime));
    const search=ms<searchTime;
    const travel=Math.max(0,Math.min(run.path.length-1,(ms-searchTime-revealTime)/moveTime));
    const index=Math.floor(travel), next=Math.min(index+1,run.path.length-1);
        const a=point(run.path[index]), b=point(run.path[next]);
    network.labState={walls,towers,source,goal,signal,standard,aware,run,search,step,travel,index,next,
      position:run.path[index].map((v,i)=>v+(run.path[next][i]-v)*(travel-index))};
    network.dispatchEvent(new Event('lab-update'));
    robot.setAttribute('transform','translate('+(a[0]+(b[0]-a[0])*(travel-index))+' '+(a[1]+(b[1]-a[1])*(travel-index))+')');
    selected.style.strokeDashoffset=String(1-Math.max(0,Math.min(1,(ms-searchTime)/revealTime)));
    network.classList.toggle('show-routes',!search);
    const frame=search?step:count+index;
    if(frame===rendered)return;
    rendered=frame;
    grid.forEach(n=>n.classList.remove('explored','frontier','current'));
    if(search){
      run.explored.slice(0,step).forEach(({node})=>grid.get(node.pos.join()).classList.add('explored'));
      run.explored[step].frontier.forEach(pos=>grid.get(pos.join()).classList.add('frontier'));
      grid.get(run.explored[step].node.pos.join()).classList.add('current');
    }
    const pos=search?run.explored[step].node.pos:run.path[index];
    const g=search?run.explored[step].node.g:run.path.slice(1,index+1).reduce((sum,p)=>sum+1+(run===aware&&signal(p)<53?4:0),0);
    const h=distance(pos,goal);
    for(const [key,value] of Object.entries({g,h,f:g+h,signal:signal(pos)+' / 100'}))find(network,'[data-'+key+']').textContent=value;
    const message=search?'Searching · cyan frontier, violet explored':next===index?'Delivery complete · destination reached':ms<searchTime+revealTime?'Route selected · candidate routes shown':'Delivery robot following the selected route';
    if(status.textContent!==message)status.textContent=message;
  }
  selected.setAttribute('points',poly(run.path));
  const restartNetwork=timeline(network,()=>searchTime+revealTime+(run.path.length-1)*moveTime,updateNetwork);
  mode.onchange=()=>{
    run=mode.value==='network'?aware:standard;
    selected.setAttribute('points',poly(run.path));
    rendered=-1;
    restartNetwork();
  };
  find(network,'[data-heat]').onchange=event=>network.classList.toggle('no-heat',!event.target.checked);
  const transformer=document.querySelector('[data-exhibit="transformer"]');
  const transformerSteps=[
    'The sentence enters the model.',
    'Tokenisation divides it into model units.',
    'Embeddings represent each token as a vector.',
    'Self-attention combines information from relevant context.',
    'Transformer layers refine those representations.',
    'The model scores possible next tokens.',
    'The first token is selected and appended.',
    'Generation repeats with the expanded context.'
  ];
  function sequence(root,steps,interval,extra=()=>{}){
    const elements=[...root.querySelectorAll('[data-stage]')];
    const status=find(root,'.tech-status');
    let previous=-1;
    function render(ms){
      const step=Math.min(steps.length-1,Math.floor(ms/interval));
      root.labProgress=Math.min(1,ms/(steps.length*interval));root.dispatchEvent(new Event('lab-update'));if(step===previous)return;
      previous=step;
      elements.forEach(node=>{
        const stage=Number(node.dataset.stage);
        node.classList.toggle('is-reached',stage<=step);
        node.classList.toggle('is-current',stage===step);
      });
      status.textContent=steps[step];
      extra(step);
    }
    timeline(root,()=>steps.length*interval,render,()=>find(root,'[data-slow]')?.checked ? .5 : 1);
  }
  sequence(transformer,transformerSteps,900,step=>{
    transformer.querySelectorAll('[data-latency]').forEach(node=>{
      node.classList.toggle('lit',Number(node.dataset.latency)===(step<5?0:step<7?1:2));
    });
  });
  const dev=document.querySelector('[data-exhibit="dev"]');
  sequence(dev,[
    'State the behaviour and its constraints.',
    'Codex reads the instruction inside the controlled workspace.',
    'A proposed change adds a distance check.',
    'A human checks the logic and expected edge cases.',
    'The Python runtime executes the reviewed code.',
    'Observe the robot and compare the outcome with the requirement.',
    'Feed any mismatch back into the next instruction and rerun the test.'
  ],980,step=>{
    dev.dataset.active=step;
  });
  sequence(document.querySelector('[data-exhibit="website"]'),[
    'HTML gives the navigation, headings, media and page content their structure.',
    'CSS adds typography, colour, gradients and responsive spacing.',
    'JavaScript in the showcase connects user actions to the gallery and animations.',
    'GitHub Pages serves the assembled site from the repository.'
  ],1450,step=>{
    document.querySelector('.browser-stack').classList.toggle('assembled',step===3);
  });
  sequence(document.querySelector('[data-exhibit="handover"]'),[
    'Maximilian closes with JetArm detecting a target and turning recognition into a physical pickup.',
    'The handover moves from choosing a target to planning and controlling movement.',
    'Veera takes over with programming problems, then shows how wheel commands write SUTD.'
  ],1600);
})();
