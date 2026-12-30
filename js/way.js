// Everything that belongs to the railway itself, built in 360 m lengths around the camera and dropped behind it:
// ballast, rails, sleepers, wires, masts, roadside poles, bridges, viaducts and tunnels.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {std,M} from './mat.js';
import {Q as QL} from './quality.js';
import * as R from './route.js';
import {sweep} from './world.js';
import {rusty,sleeperMat,ballastMat,railMats,concreteSet} from './pbr.js';
import {N,DS,LEN,X,Y,Z,TX,TZ,BR,TN,place,rail,railFrame,frame,land,nearAt,noise,mix,clamp} from './route.js';
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),merge=a=>mergeGeometries(a.map(g=>g.index?g.toNonIndexed():g)),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const bar=(a,b,r,n=6)=>{const d=V().subVectors(b,a),g=new THREE.CylinderGeometry(r,r,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z)};
const cyl=(r,s,h,x,y,z,n=10)=>new THREE.CylinderGeometry(r,s,h,n).translate(x,y,z);
const SEG=360,REACH=QL.lite?900:1300,HGT=8.2,PD=11.6;
export function buildWay(scene,maps,hooks){
 const [tGrav,bGrav]=maps.gravel,cS=concreteSet(maps.concrete);
 const gravM=ballastMat(tGrav,bGrav),concM=std({...cS,side:THREE.DoubleSide}),{top:railTop,side:railSide}=railMats(),wireM=std({color:'#6b4a35',roughness:.5,metalness:.85}),steelM=rusty({color:'#9a9c99',roughness:.48,metalness:.75},.34,.5),insM=std({color:'#6b2a1b',roughness:.25}),hand=rusty({color:'#b9b4a6',roughness:.55,metalness:.4},.42,.8),poleM=std({color:'#aaa598',roughness:.9}),porM=std({color:'#d8d2c4',roughness:.3}),lineM=M(new THREE.LineBasicMaterial({color:'#1c1a18'})),liningM=std({...cS,color:'#8b8880',side:THREE.DoubleSide,envMapIntensity:.16});liningM.defines.TUNNEL=1;
 const mtx=new THREE.Matrix4(),sc=V(),segs=new Map(),o={};
 const mastG=merge([box(.24,8.6,.05,-2.95,3.1,-.12),box(.24,8.6,.05,-2.95,3.1,.12),box(.04,8.6,.24,-2.95,3.1,0),box(.7,.5,.7,-2.95,-1,0),bar(V(-2.9,6.9,0),V(0,7.05,0),.035),bar(V(-2.9,5.75,0),V(-.55,6.95,0),.035),bar(V(-2.5,5.95,0),V(.25,5.75,0),.022),bar(V(.25,5.75,0),V(0,5.62,0),.015)]),insG=merge([...[0,1,2,3].map(k=>new THREE.CylinderGeometry(.09,.09,.05,10).rotateZ(1.57).translate(-2.62+k*.08,6.92,0)),...[0,1,2,3].map(k=>new THREE.CylinderGeometry(.09,.09,.05,10).rotateZ(1.57).translate(-2.62+k*.08,5.9+k*.04,0))]),dropG=new THREE.BoxGeometry(.012,1,.012).translate(0,.5,0);
 const poleG=merge([cyl(.09,.16,9,0,4,0,8),box(1.9,.1,.1,0,HGT-.45,0)]),porG=merge([-.85,0,.85].map(x=>cyl(.04,.07,.2,x,HGT+(x?-.3:.35),0,8)));
 const capG=box(3.6,1.1,2.4,0,-.55,0),pierG=box(2.6,1,1.7,0,-.5,0),postG=merge([box(.06,1,.06,-3.15,.1,0),box(.06,1,.06,3.15,.1,0)]);
 // tunnel mouth: a stone-coloured face with an arched opening
 const ARCH=[[-3.35,-1.4],[-3.35,4.4]];for(let k=1;k<12;k++){const a=Math.PI*(1-k/12);ARCH.push([Math.cos(a)*3.35,4.4+Math.sin(a)*3.35])}ARCH.push([3.35,4.4],[3.35,-1.4]);
 const portalG=(()=>{const s=new THREE.Shape();s.moveTo(-9.5,-2);s.lineTo(-9.5,7.2);s.lineTo(-6,11.4);s.lineTo(6,11.4);s.lineTo(9.5,7.2);s.lineTo(9.5,-2);s.lineTo(3.35,-2);for(const [x,y]of[...ARCH].reverse())s.lineTo(x,y);s.lineTo(-3.35,-2);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:1.1,bevelEnabled:false}).translate(0,0,-.55),ring=[];for(let k=1;k<ARCH.length;k++){const [ax,ay]=ARCH[k-1],[bx,by]=ARCH[k],l=Math.hypot(bx-ax,by-ay),b=new THREE.BoxGeometry(l+.06,.5,1.5);b.rotateZ(Math.atan2(by-ay,bx-ax)).translate((ax+bx)/2+(by-ay)/l*-.24,(ay+by)/2+(bx-ax)/l*.24,0);ring.push(b)}
  const q=merge([g,...ring]),p=q.attributes.position,u=q.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/4,p.getY(i)/4);return q})();
 const depth=s=>{const i=clamp(Math.round(s/DS),2,N-3);return land(X[i]+TZ[i]*0,Z[i],nearAt(X[i],Z[i]),o)};
 const WP=(x,y,w)=>[[x-w,y],[x+w,y],[x+w,y+w*2],[x-w,y+w*2],[x-w,y]],sag=s=>{const u=((s%48)/48-.5)*2;return -1.0*(1-u*u)};
 const inTown=s=>R.STATIONS.some(t=>t.plan.two&&s>t.s-112&&s<t.s+118);
 function build(k){const g=new THREE.Group(),a=Math.max(1.5,k*SEG),b=Math.min(LEN-6,a-(k?0:1.5)+SEG);if(b-a<6)return g;
  const add=(G,m,cs=false)=>{const q=new THREE.Mesh(G,m);q.castShadow=cs;q.receiveShadow=true;g.add(q);return q},inst=(G,m,L,cs=true)=>{if(!L.length)return;const I=new THREE.InstancedMesh(G,m,L.length);L.forEach((x,i)=>I.setMatrixAt(i,x));I.castShadow=cs;I.receiveShadow=true;I.computeBoundingSphere();g.add(I);return I};
  const at=(s,x=0,y=0)=>frame(clamp(s,1.5,LEN-8),x,y,new THREE.Matrix4()),flag=(A,s)=>A[clamp(Math.round(s/DS),0,N-1)],from=(d)=>Math.ceil(a/d)*d;
  add(sweep([[-3.7,-1.35],[-2.0,-.24],[-.86,-.22],[-.6,-.27],[.6,-.27],[.86,-.22],[2.0,-.24],[3.7,-1.35]],a,b,3,1.7,null,rail),gravM);
  for(const x of[-.8,.8]){add(sweep([[x-.075,-.17],[x-.02,-.14],[x-.02,-.05],[x-.036,-.04],[x-.036,-.005],[x+.036,-.005],[x+.036,-.04],[x+.02,-.05],[x+.02,-.14],[x+.075,-.17]],a,b,1.5,1,null,rail),railSide,true);add(sweep([[x-.03,.001],[x+.03,.001]],a,b,1.5,1,null,rail),railTop)}
  add(sweep(WP(0,5.6,.011),a,b,6),wireM);add(sweep(WP(0,7.05,.012),a,b,6,1,sag),wireM);
  const ms=[],dr=[];for(let s=from(48);s<b;s+=48){if(!flag(TN,s)&&!inTown(s))ms.push(at(s));for(let q=1;q<6;q++){const u=(q/6-.5)*2,y=7.05-1.0*(1-u*u);dr.push(at(s+q*8,0,5.62).scale(sc.set(1,y-5.62,1)))}}
  inst(mastG,steelM,ms);inst(insG,insM,ms);inst(dropG,steelM,dr,false);
  // roadside electricity poles, on the ground wherever that is
  const ps=[];for(let s=from(42);s<b+42;s+=42){const i=Math.round(s/DS);if(i>N-3||BR[i]||TN[i]||R.townAt(s)>.05){ps.push(null);continue}const x=X[i]-TZ[i]*PD,z=Z[i]+TX[i]*PD;land(x,z,nearAt(x,z),o);if(o.riv<8||o.road<1){ps.push(null);continue}const m=at(s);m.setPosition(x,o.h,z);ps.push(m)}
  const own=ps.filter((m,i)=>m&&from(42)+i*42<b);inst(poleG,poleM,own);inst(porG,porM,own);
  const L=[],A=V(),B=V();for(let q=1;q<ps.length;q++){if(!ps[q-1]||!ps[q])continue;for(const x of[-.85,0,.85]){const y=HGT+(x?-.18:.46);A.set(x,y,0).applyMatrix4(ps[q-1]);B.set(x,y,0).applyMatrix4(ps[q]);for(let t=0;t<8;t++)for(const u of[t/8,(t+1)/8])L.push(mix(A.x,B.x,u),mix(A.y,B.y,u)-2*u*(1-u),mix(A.z,B.z,u))}}
  if(L.length){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(L,3));g.add(new THREE.LineSegments(G,lineM))}
  for(const [p,q]of R.BRIDGES){const s=Math.max(a,p-7),e=Math.min(b,q+7);if(e-s<3)continue;
   add(sweep([[-3.3,-.35],[-3.3,-1.5],[-1.9,-1.7],[-1.7,-3.3],[1.7,-3.3],[1.9,-1.7],[3.3,-1.5],[3.3,-.35],[3.0,-.35],[3.0,-1.2],[-3.0,-1.2],[-3.0,-.35],[-3.3,-.35]],s,e,3,4),concM,true);
   for(const x of[-3.15,3.15])for(const y of[.1,.6])add(sweep([[x-.03,y],[x+.03,y],[x+.03,y+.06],[x-.03,y+.06],[x-.03,y]],s,e,3),hand);
   const n=Math.max(1,Math.round((q-p)/27)),cap=[],pier=[],po=[];for(let k=0;k<=n;k++){const t=p+(q-p)*k/n;if(t<a||t>=b)continue;cap.push(at(t,0,-3.2));const i=Math.round(t/DS),d=Math.max(1.5,Y[i]-4.3-depth(t)+3);pier.push(at(t,0,-4.3).scale(sc.set(d>16?1.25:1,d,d>16?1.35:1)))}for(let t=Math.ceil(s/2.4)*2.4;t<e;t+=2.4)po.push(at(t));inst(capG,concM,cap);inst(pierG,concM,pier);inst(postG,hand,po,false)}
  for(const [p,q]of R.TUNNELS){const s=Math.max(a,p),e=Math.min(b,q);if(e-s<3)continue;add(sweep(ARCH,s,e,3,4),liningM,true);for(const [t,f]of[[p,1],[q,-1]])if(t>=a&&t<b)inst(portalG,concM,[at(t)])}
  return g}
 // materials that may first appear far down the line are prepared at the start
 {const kit=new THREE.Group();kit.visible=false;const t=new THREE.PlaneGeometry(1,1);t.setAttribute('uv',t.attributes.uv);for(const m of[liningM,concM,hand]){const q=new THREE.Mesh(t,m);q.receiveShadow=true;kit.add(q)}for(const m of[concM,hand]){const q=new THREE.InstancedMesh(t,m,1);q.receiveShadow=true;kit.add(q)}scene.add(kit)}
 // ---- sleepers and their clips follow the camera
 const slp=(a,b)=>{const g=new THREE.BoxGeometry(2.5,.2,.27,a,1,b),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=Math.max(0,1-Math.abs(x)/.62);if(p.getY(i)>0){p.setZ(i,p.getZ(i)*.84);p.setY(i,.1-.035*Math.min(1,t*2))}}g.translate(0,-.262,0);g.computeVertexNormals();return g},slG=slp(10,2),slLo=slp(4,1);
 const clG=merge([-.8,.8].flatMap(x=>[box(.34,.022,.19,x,-.158,0),...[-1,1].flatMap(s=>[box(.05,.05,.13,x+s*.125,-.13,0),new THREE.TorusGeometry(.035,.011,QL.lite?3:6,QL.lite?5:10,Math.PI*1.5).rotateY(Math.PI/2).translate(x+s*.105,-.118,.035),new THREE.TorusGeometry(.035,.011,QL.lite?3:6,QL.lite?5:10,Math.PI*1.5).rotateY(Math.PI/2).translate(x+s*.105,-.118,-.035)])]));
 const CL=new THREE.InstancedMesh(clG,rusty({color:'#4d4742',roughness:.6,metalness:.7},.72,3),QL.lite?130:300),slM=sleeperMat(),NS=QL.lite?600:900,NN=QL.lite?200:360,SL=new THREE.InstancedMesh(slG,slM,NN),SF=new THREE.InstancedMesh(slLo,slM,NS-NN);for(const q of[SL,SF,CL]){q.userData.nr=true;q.receiveShadow=true;q.frustumCulled=false;scene.add(q)}const slC=new THREE.Color();let slS=-1e9;
 let slC0=-1e9;
 // full sleepers around the camera (cs), plain ones further off, and clips only where they can be made out
 function sleepers(s,cs){if(Math.abs(s-slS)<40&&Math.abs(cs-slC0)<18)return;slS=s;slC0=cs;const a=Math.floor((s-230)/.62),mid=Math.round(cs/.62)-a,S0=clamp(mid-NN/2,0,NS-NN),S1=S0+NN,c0=clamp(mid-(CL.count>>1),0,NS-CL.count);for(let i=0;i<NS;i++){const near=i>=S0&&i<S1,Q=near?SL:SF,j=near?i-S0:i<S0?i:i-S1+S0;railFrame(clamp((a+i)*.62,1,LEN-8),0,0,mtx);Q.setMatrixAt(j,mtx);if(i>=c0&&i<c0+CL.count)CL.setMatrixAt(i-c0,mtx);const u=noise((a+i)*.71,3.7),v=noise((a+i)*.13,9.1);Q.setColorAt(j,slC.setHSL(.075+.03*u,.10+.12*v,.60+.34*u))}SL.instanceMatrix.needsUpdate=SF.instanceMatrix.needsUpdate=SF.instanceColor.needsUpdate=CL.instanceMatrix.needsUpdate=SL.instanceColor.needsUpdate=true}
 R.moved.push((dx,dz)=>{slS=-1e9;for(const g of segs.values()){g.position.x+=dx;g.position.z+=dz}});
 const drop=g=>{scene.remove(g);g.traverse(q=>{if(q.isInstancedMesh)q.dispose();else if(q.isMesh||q.isLine)q.geometry.dispose()})};
 // build the nearest missing length; the budget is in milliseconds
 function stream(s,budget){const k0=Math.floor(s/SEG),r=Math.ceil(REACH/SEG),t0=performance.now();let left=0;for(let d=0;d<=r;d++)for(const k of d?[k0-d,k0+d]:[k0]){if(k<0||k*SEG>LEN-12||segs.has(k))continue;const c=clamp((k+.5)*SEG,0,LEN),i=Math.round(c/DS);if(!R.geoReady(X[i],Z[i],340)){left++;continue}if(performance.now()-t0>budget){left++;continue}const g=build(k);segs.set(k,g);scene.add(g);hooks.tile&&hooks.tile(g)}
  for(const [k,g]of segs)if(Math.abs(k-k0)>r+1){drop(g);segs.delete(k)}return left}
 return{gravM,railTop,railSide,cS,sleeperG:slG,sleeperLo:slLo,sleeperM:slM,sleepers,stream,segs}}
