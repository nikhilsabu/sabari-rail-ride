// Trackside planting: exactly 700 trees, 1,500 bushes and 5,000 grass tufts, all InstancedMesh.
// Every plant has a fixed home along the line. As the train moves, plants left behind are re-planted ahead,
// so the counts stay constant and nothing moves or pops beside the train.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './mat.js';
import {std,M,glow} from './mat.js';
import {Q} from './quality.js';
import * as R from './route.js';
import {rusty} from './pbr.js';
import {DS,N,LEN,BR,X,Z,TX,TZ,rng,clamp,mix,ss,land,frame,place,rail,highland,STATIONS} from './route.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const COUNT={trees:700,bushes:1500,grass:5000,stones:Q.lite?1500:3200};
const RANGE=640;                                   // metres of line planted at any moment

// a ring of arching leaves: areca crown, banana plant, fern
function rosette(seed,n,len,w,y0,e0,e1,droop,fold,S=5){const r=rng(seed),P=[],Q=[],U=[],ix=[];
 for(let f=0;f<n;f++){const a=f*2.4+r()*.5,d=V(Math.cos(a),0,Math.sin(a)),sd=V(-d.z,0,d.x),L=len*(.75+r()*.45);let q=V(0,y0*(.9+r()*.1),0),g=mix(e0,e1,f/n)+r()*.15;
  for(let k=0;k<=S;k++){const b=P.length/3,u=V(-d.x*Math.sin(g),Math.cos(g),-d.z*Math.sin(g));for(const s of[-1,0,1]){const v=q.clone().addScaledVector(sd,s*w).addScaledVector(u,s?fold*w:0),m=u.clone().addScaledVector(sd,-s*fold).add(V(0,.4,0)).normalize();P.push(v.x,v.y,v.z);Q.push(m.x,m.y,m.z);U.push(.5+s*.5,.01+k/S*.98)}
   if(k<S){ix.push(b,b+1,b+3,b+1,b+4,b+3,b+1,b+2,b+4,b+2,b+5,b+4);q=q.clone().add(V(d.x*Math.cos(g),Math.sin(g),d.z*Math.cos(g)).multiplyScalar(L/S));g-=droop*(1+k*.35)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(ix);return g}
const stem=(h,a,b,n=7)=>new THREE.CylinderGeometry(a,b,h+.6,n).translate(0,h/2-.3,0);

export function buildBelt(scene,world,opt){
 const {SP,tuft,barkM,mats}=world.kit;
 const mBan=T.foliage(T.blade(),{sway:.03}),mStem=std({color:'#8a9450',roughness:.7}),mAreca=std({color:'#a8a690',roughness:.9});
 // [share of the group, parts[[geometry,material]], nearest distance from track, spread, min scale, extra scale, hue, hue range, lightness, lightness range]
 const sp=k=>[[SP[k][0],SP[k][2],0,SP[k][4][0]],[SP[k][1],SP[k][3],1,SP[k][4][1]]]; // last item: light copy drawn only in reflections
 const GROUPS={
  trees:[[190,sp(0),14.6,33,.8,.5],[110,sp(1),14.6,39,.75,.55],[90,[[stem(10.5,.09,.13),mAreca],[rosette(41,9,2.5,.55,10.4,1.25,.1,.2,-.4),mats.frond,1]],14.7,25,.8,.4],[130,sp(2),17,38,.75,.5],[90,sp(3),19,44,.75,.45],[90,sp(4),16,36,.8,.5]],
  bushes:[[720,sp(5),9.5,30,.4,.75],[380,[[stem(1.9,.09,.16),mStem],[rosette(43,9,2.3,.36,1.85,1.4,.55,.17,.35,6),mBan,1]],10.5,24,.8,.65],[400,[[rosette(44,13,1.35,.27,.05,1.25,.35,.2,-.3,4),mats.frond,1]],7.5,24,.7,.8]],
  grass:[[3600,[[tuft,mats.tuft,1]],5.2,22,.45,.75],[1400,[[tuft.clone().scale(.8,1.9,.8),mats.tuft,1]],6.4,26,.55,.7]]};
 const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=V(),sc=V(),col=new THREE.Color(),o={},pools=[];
 let seed=0;
 for(const [name,list] of Object.entries(GROUPS))for(const [n,parts,d0,sprd,s0,s1] of list){seed++;
  const I=parts.map(([g,mat,leaf,lite])=>{const i=new THREE.InstancedMesh(g,mat,n);i.castShadow=name==='trees'||name==='bushes'&&!!Q.bushShadow;i.receiveShadow=true;i.frustumCulled=false;if(leaf)i.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);i.name=name;if(name==='grass')i.userData.nr=true;scene.add(i);if(lite){i.userData.nr=true;const l=new THREE.InstancedMesh(lite,mat,1);l.count=n;l.instanceMatrix=i.instanceMatrix;l.instanceColor=i.instanceColor;l.frustumCulled=false;l.userData.refl=name==='trees'?2:1;scene.add(l)}return i});
  pools.push({name,n,I,d0,sprd,s0,s1,seed,at:new Int32Array(n).fill(-1e9),step:RANGE/n})}
 const ground=(x,z,i)=>{const h=world.heightAt(x,z);if(h!==null)return h;return land(x,z,near(i),o)};
 const near=i=>{const a=[];for(let k=Math.max(0,i-56);k<Math.min(N,i+56);k+=2)a.push(k);return a};
 function plant(P,slot,j){const r=rng(P.seed*100003+slot*31);let s=(slot+r())*P.step;if(s<4)s=8-s;if(s>LEN-10)s=2*(LEN-10)-s;
  let x,z,h,side=slot&1?1:-1,i=0,d=0;
  for(let t=0;t<24;t++){i=clamp(Math.round(s/DS),2,N-3);
   if(BR[i]){const w=r()<.5?-1:1;while(BR[i])i+=w;s=(i+w*2)*DS+w*r()*60}
   i=clamp(Math.round(s/DS),2,N-3);
   let sd=1e9;for(const q of STATIONS)sd=Math.min(sd,Math.abs(q.s-s));const plat=side<0&&sd<112;
   d=P.d0+(plat?(P.name==='grass'?26:33):0)+Math.pow(r(),1.45)*P.sprd;
   if(R.paddy(i*DS,side)>.3&&!plat&&d>15)d=P.name==='trees'?(r()<.16?14.6+r()*3:112+r()*48):P.name==='bushes'?(r()<.4?P.d0+r()*5:110+r()*30):P.d0+r()*11;
   x=X[i]-TZ[i]*d*side;z=Z[i]+TX[i]*d*side;land(x,z,near(i),o);
   if(Math.abs(o.d)<P.d0-1.2||o.riv<7||world.nearHome(x,z,P.name==='trees'?8.5:6.5)){s=clamp(s+(r()-.5)*70,4,LEN-10);side=t>5?-side:side;continue}break}
  h=ground(x,z,i);const S=P.s0+Math.pow(r(),1.3)*P.s1,tilt=P.name==='trees'?.09:.16;
  e.set((r()-.5)*tilt,r()*6.283,(r()-.5)*tilt);q.setFromEuler(e);m.compose(p.set(x,h-(P.name==='grass'?.03:.12),z),q,sc.set(S*(.9+r()*.2),S*(.85+r()*.35),S*(.9+r()*.2)));
    const dry=r()<.14;col.setHSL(dry?.13+r()*.04:.19+r()*.13,.22+r()*.3,(P.name==='grass'?.5:.66)+r()*.3);
  for(const I of P.I){I.setMatrixAt(j,m);if(I.instanceColor)I.setColorAt(j,col)}}
 // loose ballast stones around the track nearest the camera
 const rock=new THREE.DodecahedronGeometry(.05,0);{const a=rock.attributes.position;for(let i=0;i<a.count;i++){const k=.8+.4*Math.abs(Math.sin(a.getX(i)*170+a.getY(i)*90+a.getZ(i)*230));a.setXYZ(i,a.getX(i)*k,a.getY(i)*k*.8,a.getZ(i)*k)}rock.computeVertexNormals()}
 const ST=new THREE.InstancedMesh(rock,std({color:'#fff',roughness:.95}),COUNT.stones);ST.receiveShadow=true;ST.userData.nr=true;ST.frustumCulled=false;scene.add(ST);
 const SR=74,sAt=new Int32Array(COUNT.stones).fill(-1e9),sst=SR/COUNT.stones;
 function stone(slot,j){const r=rng(slot*17+5);let s=clamp((slot+r())*sst,3,LEN-9),u=(r()*2-1),x=u*2.75;if(Math.abs(Math.abs(x)-.8)<.12)x+=.25*Math.sign(x);const ax=Math.abs(x);let y=ax<2?-.215:mix(-.24,-1.35,(ax-2)/1.7);
  if(ax<1.3){const c=(s/.62)%1;if(c<.24||c>.76)s+=.31}
  rail(s,x,y,p);e.set(r()*6,r()*6,r()*6);q.setFromEuler(e);m.compose(p,q,sc.setScalar(.55+r()*.9));ST.setMatrixAt(j,m);col.setHSL(.07+r()*.04,.04+r()*.10,.07+r()*.17);ST.setColorAt(j,col)}
 function roll(at,n,first,fn){let c=0;for(let k=0;k<n;k++){const slot=first+k,j=((slot%n)+n)%n;if(at[j]!==slot){at[j]=slot;fn(slot,j);c++}}return c}
 return{pools,counts(){const c={};for(const P of pools)c[P.name]=(c[P.name]||0)+P.n;return c},
  replant(){for(const P of pools)P.at.fill(-1e9)},
  update(from,cam){for(const P of pools)if(roll(P.at,P.n,Math.floor(from/P.step),(s,j)=>plant(P,s,j)))for(const I of P.I){I.instanceMatrix.needsUpdate=true;if(I.instanceColor)I.instanceColor.needsUpdate=true}
   if(roll(sAt,COUNT.stones,Math.floor((cam-12)/sst),stone)){ST.instanceMatrix.needsUpdate=true;ST.instanceColor.needsUpdate=true}}}}

// roadside electricity poles on the right, colour-light signals on the left
export function buildLineside(scene){
 const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),merge=a=>mergeGeometries(a.map(g=>g.index?g.toNonIndexed():g)),cyl=(r,s,h,x,y,z,n=10)=>new THREE.CylinderGeometry(r,s,h,n).translate(x,y,z);
 const add=(g,mat,list)=>{const I=new THREE.InstancedMesh(g,mat,list.length);list.forEach((a,i)=>I.setMatrixAt(i,a));I.castShadow=I.receiveShadow=true;I.frustumCulled=false;scene.add(I);return I};
 const o={},poles=[],D=11.6,HGT=8.2;
 for(let s=20;s<LEN-20;s+=42){const i=Math.round(s/DS);if(BR[i])continue;const x=X[i]-TZ[i]*D,z=Z[i]+TX[i]*D,c=[];for(let k=Math.max(0,i-50);k<Math.min(N,i+50);k+=2)c.push(k);land(x,z,c,o);if(o.riv<8)continue;const m=frame(s,0,0,new THREE.Matrix4());m.setPosition(x,o.h,z);poles.push({s,m})}
 const conc=std({color:'#aaa598',roughness:.9}),steel=rusty({color:'#7d807e',roughness:.52,metalness:.65},.44,.8),por=std({color:'#d8d2c4',roughness:.3});
 add(merge([cyl(.09,.16,9,0,4,0,8),box(1.9,.1,.1,0,HGT-.45,0)]),conc,poles.map(p=>p.m));
 add(merge([-.85,0,.85].map(x=>cyl(.04,.07,.2,x,HGT+(x?-.3:.35),0,8))),por,poles.map(p=>p.m));
 const L=[],a=V(0,0,0),b=V(0,0,0);for(let k=1;k<poles.length;k++){const p=poles[k-1],q=poles[k];if(q.s-p.s>260)continue;for(const x of[-.85,0,.85]){const y=HGT+(x?-.18:.46);a.set(x,y,0).applyMatrix4(p.m);b.set(x,y,0).applyMatrix4(q.m);const sag=.5*(q.s-p.s)/42,S=8;for(let t=0;t<S;t++)for(const u of[t/S,(t+1)/S])L.push(mix(a.x,b.x,u),mix(a.y,b.y,u)-sag*4*u*(1-u),mix(a.z,b.z,u))}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(L,3));const ln=new THREE.LineSegments(g,M(new THREE.LineBasicMaterial({color:'#1c1a18'})));ln.frustumCulled=false;scene.add(ln);
 // signals: distant, home and starter for every station
 const sig=[];for(const t of STATIONS)for(const [d,k]of[[-470,'distant'],[-215,'home'],[112,'starter']]){let s=t.s+d;while(s>40&&(BR[Math.round(s/DS)]||BR[Math.round(s/DS)+4]))s-=DS;if(s>40&&s<LEN-40)sig.push({s,k,m:frame(s,-4.7,-1.1,new THREE.Matrix4())})}
 add(merge([cyl(.08,.1,6,0,3,0),box(.7,.5,.7,0,0,0),box(.05,5.4,.05,-.3,2.9,.35),box(.05,5.4,.05,.3,2.9,.35),...[...Array(13)].map((_,i)=>box(.6,.035,.035,0,.5+i*.4,.35)),box(1.1,.06,.9,0,4.55,.25)]),steel,sig.map(s=>s.m));
 const dark=std({color:'#0c0d0e',roughness:.6});add(merge([box(.62,1.62,.1,0,5.75,.14),...[0,1,2].map(i=>new THREE.CylinderGeometry(.17,.17,.3,16,1,true,Math.PI*.5,Math.PI).rotateX(Math.PI/2).translate(0,5.27+i*.48,.33))]),(dark.side=THREE.DoubleSide,dark),sig.map(s=>s.m));
 const lm=glow(M(new THREE.MeshBasicMaterial({color:'#fff'}))),lg=new THREE.CircleGeometry(.125,20).translate(0,0,.205),LI=new THREE.InstancedMesh(lg,lm,sig.length*3);LI.frustumCulled=false;scene.add(LI);
 const m=new THREE.Matrix4(),on=[new THREE.Color(2.6,.03,.02),new THREE.Color(2.4,.95,.03),new THREE.Color(.03,2.0,.62)],off=[new THREE.Color(.05,.006,.005),new THREE.Color(.05,.03,.004),new THREE.Color(.005,.04,.02)];
 sig.forEach((s,i)=>{s.lamp=new THREE.Vector3(0,5.7,1.1).applyMatrix4(s.m);for(let k=0;k<3;k++){m.copy(s.m).multiply(new THREE.Matrix4().makeTranslation(0,5.27+k*.48,0));LI.setMatrixAt(i*3+k,m)}});
 return{sig,lampMat:lm,signals:sig.length,poles:poles.length,update(front,tail){sig.forEach((s,i)=>{const passed=front>s.s&&tail<s.s+520,a=passed?(s.k==='distant'?1:0):2;if(s.a===a)return;s.a=a;for(let k=0;k<3;k++)LI.setColorAt(i*3+k,k===a?on[k]:off[k]);LI.instanceColor.needsUpdate=true})}}}
