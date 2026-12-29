// The stations. Angamaly and Kalady exist today; every other station here is a concept, because none has been built.
// Each one is made when the train comes near and removed after it has gone.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './mat.js';
import {std,M,glow,litWalls,canvas,tex} from './mat.js';
import * as R from './route.js';
import {sweep} from './world.js';
import {rusty} from './pbr.js';
import {buildTown,prepareTown,townMaterials,warmTown,townReady} from './town.js';
import {DS,LEN,BR,TN,frame,STATIONS} from './route.js';
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z),merge=a=>mergeGeometries(a.map(g=>g.index?g.toNonIndexed():g)),V=(x,y,z)=>new THREE.Vector3(x,y,z),cyl=(r,s,h,x,y,z,n=10)=>new THREE.CylinderGeometry(r,s,h,n).translate(x,y,z);
const bar=(a,b,r,n=6)=>{const d=V().subVectors(b,a),g=new THREE.CylinderGeometry(r,r,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z)};
export function buildStations(scene,{cS,roofG,tileM,way},hooks){const mtx=new THREE.Matrix4(),live=new Map();
 const lampPos=[],lampMat=glow(std({color:'#fff',emissive:'#ffc987',emissiveIntensity:0})),edge=std({color:'#d9a92b',roughness:.8}),post=rusty({color:'#6a2a24',roughness:.5,metalness:.35},.34,.7),wallS=std({map:T.wall(),color:'#f4ead2',roughness:.85},litWalls),wood=std({color:'#4b2f1e',roughness:.7}),paving=std({...cS,userData:{wet:1},color:'#c4b8a6',side:THREE.DoubleSide},s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ngPl=smoothstep(.6,.95,vNormalW);gPud=gPl*smoothstep(.50,.60,puddle(vFogW.xz*.9+50.));').replace('#include <common>','#include <common>\nvarying float vNormalW;');s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vNormalW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvNormalW=normal.y;')});
 const wallM2=wallS,white=std({color:'#e9e4d6'});let boardGlow=.05,night=false;
 const steel=rusty({color:'#7d807e',roughness:.52,metalness:.65},.44,.8),dark=std({color:'#0c0d0e',roughness:.6,side:THREE.DoubleSide}),lm=glow(M(new THREE.MeshBasicMaterial({color:'#fff'}))),lg=new THREE.CircleGeometry(.125,20).translate(0,0,.205);
 const sigG=merge([cyl(.08,.1,6,0,3,0),box(.7,.5,.7,0,0,0),box(.05,5.4,.05,-.3,2.9,.35),box(.05,5.4,.05,.3,2.9,.35),...[...Array(13)].map((_,i)=>box(.6,.035,.035,0,.5+i*.4,.35)),box(1.1,.06,.9,0,4.55,.25)]),headG=merge([box(.62,1.62,.1,0,5.75,.14),...[0,1,2].map(i=>new THREE.CylinderGeometry(.17,.17,.3,16,1,true,Math.PI*.5,Math.PI).rotateX(Math.PI/2).translate(0,5.27+i*.48,.33))]);
 const on=[new THREE.Color(2.6,.03,.02),new THREE.Color(2.4,.95,.03),new THREE.Color(.03,2.0,.62)],off=[new THREE.Color(.05,.006,.005),new THREE.Color(.05,.03,.004),new THREE.Color(.005,.04,.02)],sig=[];
 const nameBoard=t=>{const [cv,g]=canvas(1024,480);g.fillStyle='#f2c01d';g.fillRect(0,0,1024,480);g.strokeStyle='#111';g.lineWidth=10;g.strokeRect(16,16,992,448);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';const fit=(x,f,z,y)=>{do{g.font=`700 ${z}px ${f}`;z-=4}while(g.measureText(x).width>930);g.fillText(x,512,y)};
  fit(t.ml,'"Anek Malayalam","Noto Sans Malayalam",sans-serif',124,112);fit(t.hi,'"Anek Devanagari","Noto Sans Devanagari",sans-serif',112,248);fit(t.name.toUpperCase(),'"Anek Latin",Arial,sans-serif',118,382);
  const bm=std({map:tex(cv,{rep:0}),roughness:.55,emissive:'#fff',emissiveMap:tex(cv,{rep:0}),emissiveIntensity:boardGlow});return bm};
 function build(t,ti){const root=new THREE.Group(),lamps=[],boards=[];const add=(g,m,cs=false,rs=true)=>{const q=new THREE.Mesh(g,m);q.castShadow=cs;q.receiveShadow=rs;root.add(q);return q};
  if(t.town){const q=buildTown(t,{...way,nameBoard,tileM});root.add(q.root);lamps.push(...q.lamps);boards.push(...q.boards)}else{
  const s=t.s,a=Math.max(4,s-96),b=s+96,add2=(g,m,c=true)=>add(g,m,c);
  add2(sweep([[-1.99,-1.4],[-1.99,.82],[-1.93,.86],[-8.6,.86],[-8.6,-1.6]].reverse(),a,b,3,3),paving);add2(sweep([[-2.82,.868],[-2.45,.868]],a,b,3),edge,false);add2(sweep([[-2.03,.866],[-1.95,.866]],a,b,3),white,false);
  const c0=s-52,c1=s+52;add2(sweep([[-9.2,4.35],[-6.0,5.35],[-3.3,4.55],[-3.3,4.42],[-6.0,5.2],[-9.2,4.2],[-9.2,4.35]],c0,c1,3,3.2),tileM);
  const col=[],lm2=[];for(let q=c0+3;q<c1;q+=9.8){const g=merge([box(.22,4.3,.22,-6,3,0),bar(V(-6,3.9,0),V(-3.6,4.5,0),.05),bar(V(-6,3.9,0),V(-8.8,4.35,0),.05),box(.4,.3,.4,-6,1,0)]);frame(q,0,0,mtx);col.push(g.applyMatrix4(mtx));const l=box(.14,.06,1.3,-4.6,4.66,0);l.applyMatrix4(mtx);lm2.push(l);if((q-c0)%19<10)lamps.push(V(-4.6,4.2,0).applyMatrix4(mtx));
   if((q-c0)%19<10){const be=merge([box(.5,.06,2,-7.4,1.32,0),box(.06,.5,2,-7.65,1.6,0),box(.4,.42,.08,-7.4,1.08,.8),box(.4,.42,.08,-7.4,1.08,-.8)]);frame(q+4.8,0,0,mtx);col.push(be.applyMatrix4(mtx))}}
  for(const q of[s-88,s-70,s+70,s+88]){if(q<6)continue;frame(q,-4.9,.86,mtx);col.push(merge([new THREE.CylinderGeometry(.05,.08,5.2,10).translate(0,2.6,0),bar(V(0,5.1,0),V(1.25,5.3,0),.03),box(.62,.09,.26,1.35,5.32,0)]).applyMatrix4(mtx));lm2.push(box(.5,.05,.2,1.35,5.255,0).applyMatrix4(mtx));lamps.push(V(1.35,4.9,0).applyMatrix4(mtx))}
  add2(merge(col),post);add2(merge(lm2),lampMat,false);
  // building: two tiled wings and a porch
  frame(s-6,-16.5,.86,mtx);const mb=mtx.clone();const bl=(w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateY(Math.PI/2);return g.translate(x,y,z)};
  const w1=add2(merge([bl(13,3.8,8,0,1.9,-9.4),bl(13,3.8,8,0,1.9,9.4),bl(9,4.6,9,0,2.3,0)]),wallS);w1.applyMatrix4(mb);const pl=add2(merge([box(11,2.4,36,.5,-1.2,0),box(2.3,2.4,9,6.9,-1.21,1)]),paving);add2(merge([box(.05,2.5,1.7,4.52,1.25,1)]),dark,false).applyMatrix4(mb);pl.applyMatrix4(mb);
  const rf=(x,y,z,sx,sy,sz)=>{const g=roofG.clone().rotateY(Math.PI/2).translate(0,-2.75,0).scale(sx,sy,sz).translate(x,y,z);return g};const ro=add2(merge([rf(0,3.7,-9.4,1.1,1.25,1.2),rf(0,3.7,9.4,1.1,1.25,1.2),rf(0,4.5,0,1.22,1.5,.92)]),tileM);ro.applyMatrix4(mb);
  const po=[];for(let k=-16;k<=16;k+=4)po.push(new THREE.CylinderGeometry(.13,.15,3.4,10).translate(5.4,1.7,k));add2(merge(po),wood).applyMatrix4(mb);const vr=add2(merge([new THREE.BoxGeometry(2.4,.1,35).rotateZ(-.2).translate(5.0,3.5,0)]),tileM);vr.applyMatrix4(mb);
  // name boards face the approaching train
  const bm=nameBoard(t);boards.push(bm);
  for(const q of[s-90,s+20]){frame(Math.max(6,q),-5.9,.86,mtx);const p=add2(merge([box(4.5,2.12,.12,0,2.5,-.07),box(.2,3.5,.2,-1.9,1.75,-.14),box(.2,3.5,.2,1.9,1.75,-.14)]),post);p.applyMatrix4(mtx);const f=add2(new THREE.PlaneGeometry(4.4,2.06).translate(0,2.5,.01),bm,false);f.applyMatrix4(mtx)}

  }
  // signals: distant, home and starter
  const S=[];for(const [d,k]of[[-470,'distant'],[-215,'home'],[112,'starter']]){let q=t.s+d;while(q>40&&(BR[Math.round(q/DS)]||TN[Math.round(q/DS)]||BR[Math.round(q/DS)+4]))q-=DS;if(q>40&&q<LEN-40)S.push({s:q,k,m:frame(q,t.town&&k==='starter'?-3.2:-4.7,-1.1,new THREE.Matrix4())})}
  if(S.length){for(const [G,mm]of[[sigG,steel],[headG,dark]]){const I=new THREE.InstancedMesh(G,mm,S.length);S.forEach((q,i)=>I.setMatrixAt(i,q.m));I.castShadow=I.receiveShadow=true;I.computeBoundingSphere();root.add(I)}
   const LI=new THREE.InstancedMesh(lg,lm,S.length*3),m=new THREE.Matrix4();S.forEach((q,i)=>{q.lamp=V(0,5.7,1.1).applyMatrix4(q.m);q.LI=LI;q.i=i;for(let k=0;k<3;k++){m.copy(q.m).multiply(new THREE.Matrix4().makeTranslation(0,5.27+k*.48,0));LI.setMatrixAt(i*3+k,m);LI.setColorAt(i*3+k,off[k])}});LI.computeBoundingSphere();root.add(LI)}
  root.userData={lamps,boards,S};if(t.town)prepareTown().night(night);return root}
 const sync=()=>{lampPos.length=sig.length=0;for(const g of live.values()){lampPos.push(...g.userData.lamps);sig.push(...g.userData.S)}};
 R.moved.push((dx,dz)=>{for(const g of live.values()){g.position.x+=dx;g.position.z+=dz;for(const p of g.userData.lamps){p.x+=dx;p.z+=dz}for(const q of g.userData.S){q.lamp.x+=dx;q.lamp.z+=dz}}});
 function stream(s){let ch=false;STATIONS.forEach((t,i)=>{const d=Math.abs(t.s-s);if(d<1500&&!live.has(i)){const k=Math.round(t.s/DS);if(!R.geoReady(R.X[k],R.Z[k],300))return;if(t.town&&!townReady()){warmTown();return}const g=build(t,i);live.set(i,g);scene.add(g);hooks.tile&&hooks.tile(g);ch=true}else if(d>2100&&live.has(i)){const g=live.get(i);scene.remove(g);g.traverse(q=>{if(q.isInstancedMesh)q.dispose();else if(q.isMesh)q.geometry.dispose()});for(const b of g.userData.boards){b.map.dispose();b.emissiveMap.dispose();b.dispose()}live.delete(i);ch=true}});if(ch)sync()}
 return{lampPos,lampMat,sig,sigLamp:lm,wallM:wallM2,stream,warm:s=>s===undefined?warmTown():STATIONS.some(t=>t.town&&Math.abs(t.s-s)<1500)?warmTown(1):null,kit(){prepareTown().night(night);const g=new THREE.Group(),p=new THREE.PlaneGeometry(1,1);p.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(12).fill(1),3));for(const m of townMaterials()){const q=new THREE.Mesh(p,m);q.receiveShadow=true;g.add(q);if(m.vertexColors){const I=new THREE.InstancedMesh(p,m,1);I.receiveShadow=true;I.setColorAt(0,new THREE.Color());g.add(I)}}return g},glow(v,n){night=n;if(townMaterials().length)prepareTown().night(n);boardGlow=v;for(const g of live.values())for(const b of g.userData.boards)b.emissiveIntensity=v},
  // hold: the station whose starter is at red while a train is due or standing there
  update(front,tail,hold=null){for(const s of sig){const passed=front>s.s&&tail<s.s+520,h=hold!==null&&Math.abs(s.s-hold)<500,a=passed?(s.k==='distant'?1:0):h&&s.k==='starter'?0:h&&s.k==='distant'?1:2;if(s.a===a)continue;s.a=a;for(let k=0;k<3;k++)s.LI.setColorAt(s.i*3+k,k===a?on[k]:off[k]);s.LI.instanceColor.needsUpdate=true}}}}
