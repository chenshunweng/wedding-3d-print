(()=>{
'use strict';
const {sin,cos,PI,atan2,hypot}=Math,T=2*PI, parts=[], dark=[.245,.294,.35],black=[.11,.142,.176],steel=[.70,.755,.81],orange=[1,.395,.095],alloy=[.455,.54,.625];
const pt=(r,a,z)=>[r*cos(a),r*sin(a),z];
const clamp=x=>Math.max(0,Math.min(1,x));
function pose(t){
 const ramp=(a,b)=>{let x=clamp((k-a)/(b-a));return x*x*(3-2*x)};
 const k=Math.min(t,18-t);
 // Four full sun turns per loop. Ease angular velocity to zero before disassembly.
 const u=clamp(k/2.4),sun=(t<=9?1:-1)*4*PI*sin(u*PI/2);
 return {sun,carrier:sun/4,cap:2.62*ramp(5.35,7.45),base:-3.40*ramp(5.38,7.12),tray:-2.05*ramp(6.02,7.96),lift:1.97*ramp(6.36,8.05),planetLift:i=>1.15*ramp(6.65+.14*i,8.19+.14*i),bearing:-4.62*ramp(5.33,7.28),bolt:i=>{let a=ramp(2.4+i*.105,3.8+i*.105);return [a*1.12+4.56*ramp(3.80+i*.105,5.25+i*.105),a*12*T]}};
}
function part(color,move){
 const v=[],n=[];
 parts.push({v,n,color,move});
 function tri(a,b,c){
  const [x,y,z]=b.map((q,i)=>q-a[i]),[u,w,h]=c.map((q,i)=>q-a[i]);
  let l=[y*h-z*w,z*u-x*h,x*w-y*u],d=hypot(...l);if(d<1e-9)return;
  l=l.map(q=>q/d);v.push(...a,...b,...c);n.push(...l,...l,...l);
 }
 function bridge(a,b){for(let i=0;i<a.length;i++){let j=(i+1)%a.length;tri(a[i],a[j],b[j]);tri(b[j],b[i],a[i])}}
 function lathe(rows,count=80){
  let loops=rows.map(([r,z])=>Array.from({length:count},(_,i)=>pt(typeof r==='function'?r(i):r,i*T/count,z)));
  loops.forEach((q,i)=>bridge(q,loops[(i+1)%loops.length]));
 }
 function ring(i,o,z,h,b=.025,count=80){
  let l=z-h/2,r=z+h/2;
  lathe([[i,l+b],[i+b,l],[o-b,l],[o,l+b],[o,r-b],[o-b,r],[i+b,r],[i,r-b]],count)
 }
 // Each sector has a through bore. Connect its perimeter to the two circular arcs.
 function plate(i,o,z,h,num,pitch,hole){
  const lo=z-h/2,hi=z+h/2;
  for(let j=0;j<num;j++){
   let a=T*j/num, outline=[];
   for(let k=-16;k<=16;k++)outline.push(pt(o,a+PI*k/(16*num),lo));
   for(let k=16;k>=-16;k--)outline.push(pt(i,a+PI*k/(16*num),lo));
   const [x,y]=pt(pitch,a,0);
   const bore=outline.map(([u,v])=>{let b=atan2(v-y,u-x);return [x+hole*cos(b),y+hole*sin(b),lo]});
   const up=q=>q.map(([x,y])=>[x,y,hi]);
   bridge(outline,up(outline));bridge(up(bore),bore);bridge(up(outline),up(bore));bridge(bore,outline);
  }
 }
 function gear(internal){
  let N=internal?54:18,R=N*.05,sgn=internal?-1:1;
  let tooth=[-.5,-.35,-.31,-.27,-.223,-.168,-.098,.098,.168,.223,.27,.31,.35];
  let height=[-.116,-.116,-.09,-.036,.012,.054,.096,.096,.054,.012,-.036,-.09,-.116];
  function loop(r,z,offset=0){return Array.from({length:N*tooth.length},(_,i)=>{
   let j=i%tooth.length,a=T*(Math.floor(i/tooth.length)+tooth[j])/N;
   return pt(r||R+sgn*(height[j]-offset),a,z)
  })}
  let hub=internal?2.945:.323,h=internal?.51:.38;
  let q=[loop(hub,-h),loop(0,-h,.022),loop(0,-h+.024),loop(0,h-.024),loop(0,h,.022),loop(hub,h)];
  q.forEach((l,j)=>bridge(l,q[(j+1)%q.length]))
 }
 function thread(){
  const sample=(k,d,r)=>pt(r,T*k/14,-1.326+k*(1.12/12)/14+d);
  for(let k=0;k<135;k++){
   let l=j=>sample(j,0,.094),m=j=>sample(j,.026,.106),h=j=>sample(j,.052,.094);
   for(const [a,b] of [[l,m],[m,h]]){
    tri(a(k),a(k+1),b(k));tri(a(k+1),b(k+1),b(k))
   }
  }
 }
 return {ring,plate,gear,lathe,thread};
}
function buildParts(){
parts.length=0;
const fixed=()=>[0,0,0,0],level=key=>s=>[0,0,s[key],0];
part(dark,level('base')).plate(.855,3.58,-1.13,.42,6,3.26,.105);
part(black,level('base')).ring(.86,3.52,-1.39,.12);
part(dark,level('base')).plate(2.94,3.54,-.715,.41,6,3.26,.122);
part(steel,level('bearing')).ring(.485,.849,-1.18,.5);
part(black,level('bearing')).ring(.55,.78,-.925,.025,.005);
const tray=s=>[0,0,s.tray,s.carrier];
part(alloy,tray).plate(.48,2.4,-.675,.31,3,1.8,.192);
part(steel,tray).ring(0,.478,-1.23,1.42,.035,48);
part(orange,tray).ring(.48,.69,-.503,.04,.008);
part(dark,fixed).plate(2.94,3.57,0,1.02,6,3.26,.12);
part(black,fixed).ring(3.569,3.59,-.32,.08,.008);
part(alloy,fixed).gear(true);
part(black,level('cap')).plate(2.77,3.59,.66,.30,6,3.26,.12);
part(alloy,level('cap')).ring(2.764,2.86,.815,.035,.01);
part(orange,level('cap')).ring(3.58,3.605,.556,.065,.009);
const input=s=>[0,0,s.lift,s.sun];
part(orange,input).gear(false);
part(steel,input).ring(.136,.32,.4,1.56,.035,32);
part(black,input).ring(.135,.325,.425,.078,.012);
for(let i=0;i<3;i++){
 const planet=(s,z,a)=>[...pt(1.8,s.carrier+i*T/3,z),a];
 const orbit=s=>planet(s,s.planetLift(i),PI/18-s.sun/2);
 part(steel,orbit).gear(false);
 part(black,orbit).ring(.19,.321,0,.8,.016,48);
 part(orange,orbit).ring(.229,.296,.405,.022,.006,48);
 part(alloy,s=>planet(s,s.tray,s.carrier)).ring(.067,.187,-.164,1.315,.016,36);
}
for(let i=0;i<6;i++){
 const a=T*i/6,bolt=s=>{let [z,r]=s.bolt(i);return [...pt(3.26,a,z),a+r]};
 const screw=part(steel,bolt);
 screw.lathe([[0,-1.37],[.077,-1.37],[.095,-1.34],[.095,.886],[0,.886]],24);
 screw.thread();
 const hex=i=>.092/cos((i%6-3)*PI/18);
 screw.lathe([[0,.87],[.171,.87],[.19,.89],[.19,1.08],[.17,1.106],[hex,1.106],[hex,.99],[0,.99]],36);
 part(black,bolt).ring(0,.091,.993,.006,.001,6);
 part(alloy,s=>pt(3.26,a,s.cap+.46*clamp((s.cap-.5)/1.58)).concat(0)).ring(.12,.217,.84,.06,.008,36);
}
}
// Project conservative cylindrical envelopes, not the entire mesh, so zoom
// follows the stack at any drag angle without pushing the screws off screen.
function frameView(s,aspect,tilt,time){
 const spread=s.cap/2.62;
 const angle=tilt+.33*spread*clamp((1.50-tilt)/.45);
 const roll=.12+(.37+.20*clamp((aspect-.9)/.6))*spread;
 const orbit=.42*spread+.15*sin(T*time/18);
 const ax=sin(roll)*sin(angle),ay=cos(roll)*sin(angle);
 const rx=Math.sqrt(1-ax*ax),ry=Math.sqrt(1-ay*ay);
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 function band(radius,lo,hi){
  l=Math.min(l,lo*ax-radius*rx);r=Math.max(r,hi*ax+radius*rx);
  b=Math.min(b,lo*ay-radius*ry);t=Math.max(t,hi*ay+radius*ry)
 }
 band(3.61,-1.45+s.base,.88+s.cap+.46*clamp((s.cap-.5)/1.58));
 band(3.46,-1.37,1.11+s.bolt(0)[0]);
 band(2.42,-.84+s.tray,.5+s.tray);
 band(.86,-1.44+s.bearing,-.9+s.bearing);
 band(.48,-1.94+s.tray,1.18+s.lift);
 const height=Math.max((r-l)/aspect,t-b)*1.055;
 return {angle,roll,orbit,cx:(l+r)/2,cy:(b+t)/2,height};
}
if(typeof document==='undefined'){buildParts();module.exports={parts,pose,frameView};return}
const root=document.getElementById('assembly'),canvas=document.getElementById('gearStage');
function fallback(){
 root.classList.remove('gearLive');
 canvas.tabIndex=-1;canvas.setAttribute('aria-hidden','true');
}
function start(){
 const mobile=matchMedia('(max-width:760px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!gl)return;
 let local,view,scale,paint,center,initialized=false;
 function setup(){
 initialized=false;
 const prog=gl.createProgram();
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(prog,sh)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 p,n;
 uniform vec4 localPose,viewPose;
 uniform vec2 scale,center;
 varying vec3 normal,position;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  vec3 q=vec3(rot(localPose.w)*p.xy,p.z)+localPose.xyz;
  vec3 m=vec3(rot(localPose.w)*n.xy,n.z);
  q.xy=rot(viewPose.x)*q.xy;m.xy=rot(viewPose.x)*m.xy;
  q.yz=rot(-viewPose.y)*q.yz;m.yz=rot(-viewPose.y)*m.yz;
  q.xy=rot(-viewPose.w)*q.xy;m.xy=rot(-viewPose.w)*m.xy;
  normal=m;position=q;gl_Position=vec4((q.xy-center)*scale,-q.z*.09,1.);
 }`);
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 normal,position;
 uniform vec3 paint;
 void main(){
  vec3 n=normalize(normal);if(n.z<0.)n=-n;
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float key=max(0.,dot(n,normalize(vec3(-.5,.75,.65))));
  float edge=pow(1.-abs(n.z),3.);
  float metal=smoothstep(.33,.68,paint.b);
  float spec=pow(max(0.,dot(r,normalize(vec3(-.55,.8,.2)))),12.)
    +.62*pow(max(0.,dot(r,normalize(vec3(.8,.3,-.24)))),18.);
  // A soft key and two narrow studio reflections reveal the machined rims.
  float strip=1.-smoothstep(.0,.17,abs(r.x+.5*r.y-.45));
  float fill=1.-smoothstep(.0,.34,abs(r.x-.2*r.y+.64));
  float shade=.62+.38*key+.055*n.x+.031*position.z;
  vec3 c=paint*shade+vec3(.78,.89,1.)*(spec*(.20+.40*metal)+edge*.23);
  c+=(.28+.72*metal)*(.17*strip+.105*fill);
  c+=metal*.055*sin(r.x*8.+r.y*3.);
  gl_FragColor=vec4(c,1.);
 }`);
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('link');
 gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
 buildParts();
 let first=0;
 for(const item of parts){item.first=first;item.count=item.v.length/3;first+=item.count}
 for(const name of ['p','n']){
  const loc=gl.getAttribLocation(prog,name);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  const data=new Float32Array(first*3),key=name==='p'?'v':'n';
  for(const item of parts){data.set(item[key],item.first*3);item[key]=null}
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc)
 }
 [local,view,scale,paint,center]=['localPose','viewPose','scale','paint','center'].map(k=>gl.getUniformLocation(prog,k));
 initialized=true;
 }
 setup();
 let time=8.5,yaw=-.49,tilt=.60,drag=null,frame=0,last=0,dirty=true;
 function resize(){
  let d=Math.min(devicePixelRatio||1,mobile.matches?1.6:2);
  const w=Math.max(1,Math.round(canvas.clientWidth*d)),h=Math.max(1,Math.round(canvas.clientHeight*d));
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  gl.viewport(0,0,canvas.width,canvas.height);dirty=true;wake()
 }
 function draw(){
  const s=pose(time),aspect=canvas.width/canvas.height;
  const {angle,roll,orbit,cx,cy,height}=frameView(s,aspect,tilt,time);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(view,yaw+orbit,angle,0,roll);gl.uniform2f(center,cx,cy);
  gl.uniform2f(scale,2/(height*aspect),2/height);
  for(const item of parts){
   gl.uniform4fv(local,item.move(s));gl.uniform3fv(paint,item.color);gl.drawArrays(gl.TRIANGLES,item.first,item.count)
  }
  if(!gl.isContextLost()&&!root.classList.contains('gearLive')){
   root.classList.add('gearLive');canvas.tabIndex=0;canvas.removeAttribute('aria-hidden')
  }
 }
 function tick(now){
  frame=0;if(!initialized||root.classList.contains('offscreen')||document.hidden||gl.isContextLost()){last=0;return}
  let play=!drag&&!reduced.matches&&!root.classList.contains('paused');
  if(dirty||!last||now-last>=(mobile.matches?32:16)){
   if(last&&play)time=(time+Math.min(80,now-last)/1000)%18;
   last=play?now:0;dirty=false;draw()
  }
  if(play)wake();else last=0
 }
 function wake(){if(!frame)frame=requestAnimationFrame(tick)}
 function change(){dirty=true;last=0;wake()}
 new ResizeObserver(resize).observe(canvas);
 new MutationObserver(change).observe(root,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',change);
 reduced.addEventListener('change',()=>{time=8.5;change()});
 // Restore only the scene, never reload the page or discard a draft.
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();drag=null;fallback()});
 canvas.addEventListener('webglcontextrestored',()=>{
  try{setup();resize();change()}catch(e){fallback()}
 });
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;drag=[e.clientX,e.clientY,yaw,tilt];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag||!e.isPrimary)return;yaw=drag[2]+(e.clientX-drag[0])*.012;tilt=Math.min(1.34,Math.max(.35,drag[3]+(e.clientY-drag[1])*.008));change()};
 canvas.onlostpointercapture=()=>{drag=null;change()};
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();yaw+=e.key==='ArrowRight'?.2:e.key==='ArrowLeft'?-.2:0;tilt=Math.min(1.34,Math.max(.35,tilt+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0)));change()};
 resize()
}
if(!root||!canvas)return;
fallback();
function init(){try{start()}catch(e){fallback()}}
// Keep the poster and form usable before the hero approaches the viewport.
if('IntersectionObserver' in window){
 const ready=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){ready.disconnect();init()}
 },{rootMargin:'96px 0px'});
 ready.observe(root)
}else init()
})();
