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
