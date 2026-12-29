// Draws only the instances a camera can use. Plants keep a full model close by and a light one further out;
// long rows (masts, poles, droppers) are trimmed to the stretch around the camera.
import * as THREE from 'three';
const f=new THREE.Vector3(),M0=1,M2=4;
export class Culler{
 constructor(camera){this.camera=camera;this.list=[];this.k=0;this.yaw=9;this.p=new THREE.Vector3(1e9,0,0)}
 // full: InstancedMesh, src: {m,c,n} source matrices and colours, lite: optional far model, near/far in metres
 add(full,o){const n=o.src?o.src.n:full.count,e={full,n,near:o.near||o.far,far:o.far,shade:o.shade||0,lite:o.lite,src:o.src||{m:full.instanceMatrix.array.slice(),c:full.instanceColor?full.instanceColor.array.slice():null,n}};
  const hook=(q,pick)=>{const set=(r,s,cam)=>{q.count=pick(cam.layers.mask)};q.onBeforeRender=set;q.onBeforeShadow=()=>{q.count=e.b}};e.a=e.b=0;hook(full,k=>k&M2?e.b:e.a);
  if(e.lite){const L=e.lite;L.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(n*16),16);if(e.src.c)L.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3);L.count=n;L.layers.enable(0);e.la=e.lb=e.lc=0;L.onBeforeRender=(r,s,cam)=>{const k=cam.layers.mask;L.count=k&M0?e.la:k&M2?e.lc:e.lb}}
  for(const q of[full,e.lite])if(q){q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.frustumCulled=false}
  this.list.push(e);return e}
 update(force){const c=this.camera;c.getWorldDirection(f);const h=Math.hypot(f.x,f.z)||1e-6,yaw=Math.atan2(f.x,f.z),dy=Math.abs(Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw)));
  if(!force&&!this.dirty&&++this.k<8&&dy<.06&&this.p.distanceToSquared(c.position)<16)return;this.k=0;this.dirty=false;this.yaw=yaw;this.p.copy(c.position);
  const cx=c.position.x,cz=c.position.z,dx=f.x/h,dz=f.z/h,half=Math.atan(Math.tan(c.fov*Math.PI/360)*c.aspect)+.22,cs=h<.8?-2:Math.cos(Math.min(3.1,half));
  for(const e of this.list){const {m,c:col,n}=e.src,A=[],B=[],LA=[],LB=[],LC=[],N=e.near*e.near,F=e.far*e.far,S=e.shade*e.shade;
   for(let i=0;i<n;i++){const x=m[i*16+12]-cx,z=m[i*16+14]-cz,d=x*x+z*z;if(d>F)continue;const r=Math.sqrt(d),see=r<26||x*dx+z*dz>cs*r;
    if(!e.lite){if(see)A.push(i);else if(!S||d<S)B.push(i);continue}
    if(d<N){if(see)A.push(i);else if(d<S)B.push(i);(see?LB:LC).push(i)}else(see?LA:LC).push(i)}
   put(e.full,m,col,A.concat(B));e.a=A.length;e.b=A.length+B.length;
   if(e.lite){put(e.lite,m,col,LA.concat(LB,LC));e.la=LA.length;e.lb=LA.length+LB.length;e.lc=e.lb+LC.length}}}
}
function put(q,m,c,ids){const a=q.instanceMatrix,A=a.array,b=c&&q.instanceColor,B=b&&b.array;for(let j=0;j<ids.length;j++){const i=ids[j]*16,k=j*16;for(let t=0;t<16;t++)A[k+t]=m[i+t];if(B){const u=ids[j]*3;B[j*3]=c[u];B[j*3+1]=c[u+1];B[j*3+2]=c[u+2]}}
 a.clearUpdateRanges();a.addUpdateRange(0,Math.max(16,ids.length*16));a.needsUpdate=true;if(b){b.clearUpdateRanges();b.addUpdateRange(0,Math.max(3,ids.length*3));b.needsUpdate=true}}
