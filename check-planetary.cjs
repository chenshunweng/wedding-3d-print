const assert=require('node:assert/strict');
const {parts,pose}=require('./planetary.js');
for(const part of parts){
 assert(part.v.every(Number.isFinite)&&part.n.every(Number.isFinite));
 assert.equal(part.v.length,part.n.length);
 assert.equal(part.v.length%9,0);
}
for(let i=0;i<=1800;i++){
 const s=pose(i/100);
 assert.equal(s.sun,4*s.carrier);
 assert(s.tray>=s.base-.001);
 for(let j=0;j<6;j++){
  const [z,r]=s.bolt(j);
  assert(z>=0&&Number.isFinite(r));
  assert(z>=s.cap+.46*Math.max(0,(s.cap-.5)/1.58)-.00001);
  if(s.cap>.01)assert(z-1.37>s.cap+.87+.46);
 }
 for(let p of parts)assert(p.move(s).every(Number.isFinite));
}
for(const t of [0,9]){
 for(const p of parts){
  let a=p.move(pose(t)),b=p.move(pose(t?9.00001:18));
  for(let i=0;i<3;i++)assert(Math.abs(a[i]-b[i])<1e-6);
  assert(Math.cos(a[3]-b[3])>.999999);
 }
}
console.log('18s cycle OK');

// Every part in view at any yaw: project a conservative cylinder around it.
const {frameView}=require('./planetary.js');
const bands=parts.map(part=>{
 let radius=0,lo=Infinity,hi=-Infinity;
 for(let k=0;k<part.v.length;k+=3){
  radius=Math.max(radius,Math.hypot(part.v[k],part.v[k+1]));
  lo=Math.min(lo,part.v[k+2]);hi=Math.max(hi,part.v[k+2]);
 }
 return {radius,lo,hi,move:part.move};
});
for(let i=0;i<=180;i++){
 const t=i/10,s=pose(t);
 for(let j=0;j<3;j++){
  assert(s.planetLift(j)+.416 < s.cap+.51,'planet must clear cap');
  if(t===9)assert(s.planetLift(j)-.38>.51,'planet clears internal gear');
 }
 const bounds=bands.map(({radius,lo,hi,move})=>{
  const [x,y,z]=move(s);return [Math.hypot(x,y)+radius,lo+z,hi+z]
 });
 for(const aspect of [1,1.16,1.24,1.5,1.8,2])for(const tilt of [.35,.60,.82,1,1.34]){
  const {angle,roll,cx,cy,height}=frameView(s,aspect,tilt,t);
  const ax=Math.sin(angle)*Math.sin(roll),ay=Math.sin(angle)*Math.cos(roll);
  for(const [r,lo,hi] of bounds)for(const z of [lo,hi]){
   assert(Math.abs(z*ax-cx)+r*Math.sqrt(1-ax*ax)<height*aspect*.49,'x edge');
   assert(Math.abs(z*ay-cy)+r*Math.sqrt(1-ay*ay)<height*.49,'y edge');
   assert((Math.abs(z*Math.cos(angle))+r*Math.sin(angle))*.09<1,'depth');
  }
 }
}
console.log('Exploded view: clearances + 5,430 camera frames OK');
