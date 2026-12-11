// A small perspective renderer for the procedural exhibits. World units are shared
// across meshes, paths and annotations. Positive y is up, positive z faces the camera.
window.LabView = class {
  constructor(canvas, camera) {
    this.ctx = canvas.getContext('2d');
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.5);
    const w = Math.round(this.width * ratio), h = Math.round(this.height * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    this.ctx.setTransform(ratio,0,0,ratio,0,0);
    this.ctx.clearRect(0,0,this.width,this.height);
    this.cam = camera;
    this.scale = Math.min(this.width/14,this.height/8.6) * camera.zoom;
    this.layer = 0;this.shapes = [];
    this.labels = [];
  }
  project([x,y,z]) {
    const {yaw,pitch,target} = this.cam;
    x-=target[0]; y-=target[1]; z-=target[2];
    const lateral=x*Math.cos(yaw)-z*Math.sin(yaw), depth=x*Math.sin(yaw)+z*Math.cos(yaw);
    const d=depth*Math.cos(pitch)+y*Math.sin(pitch);
    const k=this.scale*24/(24-d);
    return [this.width*.5+lateral*k,this.height*.52-(y*Math.cos(pitch)-depth*Math.sin(pitch))*k,d,k];
  }
  shape(points,fill,stroke,width=1) {
    const p=points.map(v=>this.project(v));
    this.shapes.push({z:this.layer+p.reduce((a,v)=>a+v[2],0)/p.length,draw:c=>{
      c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    }});
  }
  line(a,b,color,width=1){this.shape([a,b],null,color,width);}
  box([x,y,z],[w,h,d],colors,edge='#49728b'){
    const points=[];
    for(const j of [-1,1])for(const k of [-1,1])for(const i of [-1,1])points.push([x+i*w/2,y+j*h/2,z+k*d/2]);
    const faces=[[0,1,3,2],[0,4,5,1],[0,2,6,4],[1,5,7,3],[2,3,7,6],[4,6,7,5]];
    faces.forEach((f,i)=>this.shape(f.map(n=>points[n]),colors[i===5?0:i===2||i===3?2:1],edge,.7));
  }
  platform(pos,size,colors){
    this.layer=-40;this.box(pos,size,colors);this.layer=0;
  }
  ellipsoid(center,radii,colors){
    const point=(a,b)=>[center[0]+radii[0]*Math.cos(a)*Math.cos(b),
      center[1]+radii[1]*Math.sin(b),center[2]+radii[2]*Math.sin(a)*Math.cos(b)];
    for(let j=0;j<5;j++)for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=-Math.PI/2+j*Math.PI/5;
      this.shape([point(a,b),point(a+Math.PI/6,b),point(a+Math.PI/6,b+Math.PI/5),point(a,b+Math.PI/5)],colors[Math.min(colors.length-1,j)]);
    }
  }
  rod(a,b,r,fill,edge){
    // Build an orthonormal cross section perpendicular to the shaft.
    const v=b.map((n,i)=>n-a[i]),len=Math.hypot(...v);if(len<.001)return;
    const n=v.map(k=>k/len), cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
    let u=cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0]);const l=Math.hypot(...u);u=u.map(k=>k/l);
    const w=cross(n,u),rim=t=>u.map((k,i)=>r*(k*Math.cos(t)+w[i]*Math.sin(t)));
    const add=(p,q)=>p.map((k,i)=>k+q[i]);
    for(let i=0;i<8;i++){const p=rim(i*Math.PI/4),q=rim((i+1)*Math.PI/4);
      this.shape([add(a,p),add(a,q),add(b,q),add(b,p)],fill[i%fill.length],edge,.5);}
  }
  dot(pos,r,color){const [x,y,z,k]=this.project(pos);this.shapes.push({z:z+this.layer,draw:c=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,Math.max(1,r*k),0,2*Math.PI);c.fill();
  }});}
  ring(x,y,z,r,color){const points=Array.from({length:41},(_,i)=>[x+r*Math.cos(i*Math.PI/20),y,z+r*Math.sin(i*Math.PI/20)]);this.shape(points,null,color,1);}
  label(pos,text,color='#d4e6f3'){this.labels.push([pos,text,color]);}
  floor(w=6,d=4){this.layer=-60;for(let x=-w;x<=w;x++)this.line([x,-.06,-d],[x,-.06,d],'#193043');for(let z=-d;z<=d;z++)this.line([-w,-.06,z],[w,-.06,z],'#193043');this.layer=0;}
  flush(){
    const c=this.ctx;
    this.shapes.sort((a,b)=>a.z-b.z).forEach(s=>s.draw(c));
    c.font='600 '+(this.width<440?10:12)+'px system-ui';c.textBaseline='middle';
    for(const [pos,text,color] of this.labels){
      let [x,y]=this.project(pos);const w=c.measureText(text).width+12;
      x=Math.max(4,Math.min(this.width-w-4,x-w/2));y=Math.max(12,Math.min(this.height-12,y));
      c.fillStyle='rgba(5,15,26,.93)';c.fillRect(x,y-10,w,20);c.fillStyle=color;c.fillText(text,x+6,y);
    }
  }
};
