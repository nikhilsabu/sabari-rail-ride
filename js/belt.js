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
  const I=parts.map(([g,mat,leaf,lite])=>{const i=new THREE.InstancedMesh(g,mat,n);i.castShadow=name==='trees'||name==='bushes'&&!!Q.bushShadow;i.receiveShadow=true;i.frustumCulled=false;if(leaf)i.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);i.name=name;if(name==='grass'||Q.lite&&name==='bushes')i.userData.nr=true;scene.add(i);if(lite){i.userData.nr=true;const l=new THREE.InstancedMesh(lite,mat,1);l.count=n;l.frustumCulled=false;l.userData.refl=name==='trees'?2:1;scene.add(l);i.userData.lite=l}return i});
  pools.push({name,n,I,src:{m:new Float32Array(n*16),c:new Float32Array(n*3).fill(1),n},d0,sprd,s0,s1,seed,at:new Int32Array(n).fill(-1e9),step:RANGE/n})}
 const ground=(x,z,i)=>{const h=world.heightAt(x,z);if(h!==null)return h;return land(x,z,R.nearAt(x,z),o)};
 function plant(P,slot,j){const r=rng(P.seed*100003+slot*31);let s=(slot+r())*P.step;if(s<4)s=8-s;if(s>LEN-10)s=2*(LEN-10)-s;
  let x,z,h,side=slot&1?1:-1,i=0,d=0;
  for(let t=0;t<24;t++){i=clamp(Math.round(s/DS),2,N-3);
   if(BR[i]){const w=r()<.5?-1:1;while(BR[i])i+=w;s=(i+w*2)*DS+w*r()*60}
   i=clamp(Math.round(s/DS),2,N-3);
   let sd=1e9;for(const q of STATIONS)sd=Math.min(sd,Math.abs(q.s-s));const plat=side<0&&sd<112;
   const tw=side>0?R.townAt(s):0,fc=side<0?R.forecourtAt(s):0;d=P.d0+(fc>.05?(P.name==='trees'?46:52):plat?(P.name==='grass'?26:33):tw>.2?(P.name==='grass'?14:9):0)+Math.pow(r(),1.45)*P.sprd;
   // trees and bushes between the platform and the road, clear of the building and the yard
   if(plat&&P.name!=='grass'&&sd>48&&sd<104&&r()<.42)d=(P.name==='trees'?17.5:14)+r()*7;
   if(R.paddy(i*DS,side)>.3&&!plat&&d>15)d=P.name==='trees'?(r()<.16?14.6+r()*3:112+r()*48):P.name==='bushes'?(r()<.4?P.d0+r()*5:110+r()*30):P.d0+r()*11;
   x=X[i]-TZ[i]*d*side;z=Z[i]+TX[i]*d*side;land(x,z,R.nearAt(x,z),o);
   if(Math.abs(o.d)<P.d0-1.2||o.riv<4||o.road<1.5||world.nearHome(x,z,P.name==='trees'?8.5:6.5)){s=clamp(s+(r()-.5)*70,4,LEN-10);side=t>5?-side:side;continue}break}
  h=ground(x,z,i);const S=P.s0+Math.pow(r(),1.3)*P.s1,tilt=P.name==='trees'?.09:.16;
  e.set((r()-.5)*tilt,r()*6.283,(r()-.5)*tilt);q.setFromEuler(e);m.compose(p.set(x,h-(P.name==='grass'?.03:.12),z),q,sc.set(S*(.9+r()*.2),S*(.85+r()*.35),S*(.9+r()*.2)));
    const dry=r()<.14;col.setHSL(dry?.13+r()*.04:.19+r()*.13,.22+r()*.3,(P.name==='grass'?.5:.66)+r()*.3);
  m.toArray(P.src.m,j*16);col.toArray(P.src.c,j*3)}
 // loose ballast stones around the track nearest the camera
 const rock=new THREE.DodecahedronGeometry(.05,0);{const a=rock.attributes.position;for(let i=0;i<a.count;i++){const k=.8+.4*Math.abs(Math.sin(a.getX(i)*170+a.getY(i)*90+a.getZ(i)*230));a.setXYZ(i,a.getX(i)*k,a.getY(i)*k*.8,a.getZ(i)*k)}rock.computeVertexNormals()}
 const ST=new THREE.InstancedMesh(rock,std({color:'#fff',roughness:.95}),COUNT.stones);ST.receiveShadow=true;ST.userData.nr=true;ST.frustumCulled=false;scene.add(ST);
 const SR=74,sAt=new Int32Array(COUNT.stones).fill(-1e9),sst=SR/COUNT.stones;
 function stone(slot,j){const r=rng(slot*17+5);let s=clamp((slot+r())*sst,3,LEN-9),u=(r()*2-1),x=u*2.75;if(Math.abs(Math.abs(x)-.8)<.12)x+=.25*Math.sign(x);const ax=Math.abs(x);let y=ax<2?-.215:mix(-.24,-1.35,(ax-2)/1.7);
  if(ax<1.3){const c=(s/.62)%1;if(c<.24||c>.76)s+=.31}
  rail(s,x,y,p);e.set(r()*6,r()*6,r()*6);q.setFromEuler(e);m.compose(p,q,sc.setScalar(.55+r()*.9));ST.setMatrixAt(j,m);col.setHSL(.07+r()*.04,.04+r()*.10,.07+r()*.17);ST.setColorAt(j,col)}
 R.moved.push((dx,dz)=>{sAt.fill(-1e9);for(const P of pools)for(let i=0;i<P.n;i++){P.src.m[i*16+12]+=dx;P.src.m[i*16+14]+=dz}});
 function roll(at,n,first,fn){let c=0;for(let k=0;k<n;k++){const slot=first+k,j=((slot%n)+n)%n;if(at[j]!==slot){at[j]=slot;fn(slot,j);c++}}return c}
 return{pools,counts(){const c={};for(const P of pools)c[P.name]=(c[P.name]||0)+P.n;return c},
  replant(){for(const P of pools)P.at.fill(-1e9)},ready(from){for(const d of[0,320,640]){const i=clamp(Math.round((from+d)/DS),0,N-1);if(!R.geoReady(X[i],Z[i],330))return false}return true},
  update(from,cam){let ch=false;if(this.ready(from))for(const P of pools)if(roll(P.at,P.n,Math.floor(from/P.step),(s,j)=>plant(P,s,j)))ch=true;
   if(roll(sAt,COUNT.stones,Math.floor((cam-12)/sst),stone)){ST.instanceMatrix.needsUpdate=true;ST.instanceColor.needsUpdate=true}return ch}}}
