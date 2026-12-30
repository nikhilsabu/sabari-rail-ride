// Land, rivers, roads, buildings and trees, streamed in tiles around the camera from real geographic data.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './mat.js';
import {std,M,U,glow,litWalls,canvas,tex} from './mat.js';
import {Q as QL} from './quality.js';
import * as R from './route.js';
import * as geo from './geo.js';
import {normalMap} from './pbr.js';
import {ORG,N,Y,place,land,near,rng,noise,fbm,mix,clamp,ss} from './route.js';
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const merge=a=>mergeGeometries(a.map(g=>g.index?g.toNonIndexed():g));
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const bar=(a,b,r,n=6)=>{const d=V().subVectors(b,a),g=new THREE.CylinderGeometry(r,r,d.length(),n,1,n<4||n===5);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z)};

// sweep a cross-section along the line; every face of the section gets its own flat strip
export function sweep(prof,s0,s1,step,uv=1,dy=null,put=place){const pos=[],nor=[],tx=[],ix=[],n=Math.max(1,Math.round((s1-s0)/step)),p=V(),o={};let c=0;
 for(let k=0;k<prof.length-1;k++){const [ax,ay]=prof[k],[bx,by]=prof[k+1],l=Math.hypot(bx-ax,by-ay)||1,nx=-(by-ay)/l,ny=(bx-ax)/l,b=pos.length/3;
  for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n,e=dy?dy(s):0;R.at(s,o);for(const [x,y,v] of[[ax,ay,c],[bx,by,c+l]]){put(s,x,y+e,p);pos.push(p.x,p.y,p.z);nor.push(o.rx*nx,ny,o.rz*nx);tx.push(s/uv,v/uv)}
   if(i<n){const q=b+i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2)}}c+=l}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(tx,2));g.setIndex(ix);return g}

function palm(seed,lo){const mid=!lo&&QL.detail<1;const r=rng(seed),h=8.5+r()*3.5,b=(r()-.5)*2.6,cx=t=>b*t*t,tr=[],fr=[];
 const curve=new THREE.CatmullRomCurve3([0,.25,.5,.75,1].map(t=>V(cx(t),t*h,0)));const g=new THREE.TubeGeometry(curve,lo?4:mid?6:9,.17,lo?4:mid?5:7);{const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1.25-.55*clamp(y/h)+(y<.6?.35:0),c=cx(clamp(y/h));p.setX(i,c+(p.getX(i)-c)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals()}
 const pos=[],nor=[],uv=[],ix=[];const nF=lo?11:mid?(QL.detail<.45?13:16):21;for(let f=0;f<nF;f++){const a=f*2.4+r()*.3,e=1.3-1.75*(f/nF)+r()*.15,len=4+r()*1.1,dir=V(Math.cos(a),0,Math.sin(a)),sd=V(-dir.z,0,dir.x);let q=V(b,h,0),ang=e;const S=lo?3:mid?4:7;
  for(let k=0;k<=S;k++){const base=pos.length/3,t=k/S,w=lo?1.25:1.05,up=V(-dir.x*Math.sin(ang),Math.cos(ang),-dir.z*Math.sin(ang));
   for(const s of[-1,0,1]){const v=q.clone().addScaledVector(sd,s*w).addScaledVector(up,s?-.42:0);pos.push(v.x,v.y,v.z);const n=up.clone().addScaledVector(sd,s*.45).add(V(0,.35,0)).normalize();nor.push(n.x,n.y,n.z);uv.push(.5+s*.5,.01+t*.98)}
   if(k<S){ix.push(base,base+1,base+3,base+1,base+4,base+3,base+1,base+2,base+4,base+2,base+5,base+4);q=q.clone().add(V(dir.x*Math.cos(ang),Math.sin(ang),dir.z*Math.cos(ang)).multiplyScalar(len/S));ang-=(.10+.055*k)*7/S}}}
 const F=new THREE.BufferGeometry();F.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));F.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));F.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));F.setIndex(ix);
 const nuts=[];for(let k=0;k<(mid?4:7);k++)nuts.push(new THREE.IcosahedronGeometry(mid?.19:.16,mid?0:1).translate(b+Math.cos(k*.9)*.32,h-.32-r()*.2,Math.sin(k*.9)*.32));return[lo?g.toNonIndexed():merge([g,...nuts]),F]}
function tree(seed,h,w,trunk,n,cs){const lo=n<=34,mid=QL.detail<1;if(n>34){cs*=QL.detail<1?Math.pow(QL.detail,-.46):1;n=Math.round(n*QL.detail)}const r=rng(seed),P=[],Nn=[],Uv=[],Co=[],ix=[],parts=[];
 const lumps=[];for(let k=0;k<7;k++){const a=k*2.4+r(),d=k?w*(.35+r()*.3):0;lumps.push([Math.cos(a)*d,trunk+(h-trunk)*(k?.2+r()*.6:.62),Math.sin(a)*d,w*(.4+r()*.22)])}
 parts.push(bar(V(0,-.6,0),V(0,trunk+1,0),.03*h*.6+.05,lo?3:mid?5:8));for(const l of lo?[]:lumps.slice(1,mid?4:7))parts.push(bar(V(0,trunk*.75+r()*trunk*.25,0),V(l[0]*.9,l[1],l[2]*.9),.05+.004*h,mid?3:5));
 for(let k=0;k<n;k++){const l=lumps[k%7],a=r()*6.283,c=r()*1.75-.75,s=Math.sqrt(1-Math.min(1,c*c)),R0=l[3]*(.75+r()*.35),nx=Math.cos(a)*s,nz=Math.sin(a)*s,x=l[0]+nx*R0,y=l[1]+c*R0*.8,z=l[2]+nz*R0;
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(r()*6,r()*6,r()*6)),u=V(1,0,0).applyQuaternion(q),v=V(0,1,0).applyQuaternion(q),S=cs*(.8+r()*.5),b=P.length/3;
  const no=V(x*.9,(y-(trunk+(h-trunk)*.35)),z*.9).normalize().add(V(nx,c,nz).multiplyScalar(.6)).normalize(),ao=clamp(.42+.62*(y-trunk)/(h-trunk)+.12*r(),.3,1.05);
  for(const [i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(x+(u.x*i+v.x*j)*S,y+(u.y*i+v.y*j)*S,z+(u.z*i+v.z*j)*S);Nn.push(no.x,no.y,no.z);Uv.push((i+1)/2,(j+1)/2);Co.push(ao,ao,ao)}ix.push(b,b+1,b+2,b,b+2,b+3)}
 const F=new THREE.BufferGeometry();F.setAttribute('position',new THREE.Float32BufferAttribute(P,3));F.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));F.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));F.setAttribute('color',new THREE.Float32BufferAttribute(Co,3));F.setIndex(ix);return[merge(parts),F]}
function tuftG(){const P=[],Nn=[],Uv=[],ix=[];for(let k=0;k<3;k++){const a=k*1.047,b=P.length/3,c=Math.cos(a)*.62,s=Math.sin(a)*.62;P.push(-c,-.08,-s,c,-.08,s,c,.8,s,-c,.8,-s);for(let j=0;j<4;j++)Nn.push(0,1,0);Uv.push(0,0,1,0,1,1,0,1);ix.push(b,b+1,b+2,b,b+2,b+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(ix);return g}

const lite={on:0},hooks={},hole={value:new THREE.Vector3(0,0,0)};const SZ=280,SEG=44,VIEW=QL.view;
export function buildWorld(scene,opt){
 const tGrass=T.grass(),tSoil=T.soil(),[tGrav,bGrav]=T.gravel(),tConc=T.concrete(),tTile=T.tiles();
 const landMat=far=>std({userData:{wet:far?0:1,sk:far?'f':'n'},color:'#fff',roughness:.95,envMapIntensity:.55},s=>{s.uniforms.gT={value:tGrass};s.uniforms.uHole=hole;s.uniforms.sT={value:tSoil};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 kind;varying vec4 vK;varying float vNy;'+(far?'':'attribute vec3 trk;varying vec3 vTk;')).replace('#include <begin_vertex>','#include <begin_vertex>\nvK=kind;vNy=normal.y;'+(far?'':'vTk=trk;'));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vK;varying float vNy;varying vec3 vTk;uniform vec3 uHole;uniform sampler2D gT,sT;float lum(vec3 c){return dot(c,vec3(.35,.5,.15));}')
  .replace('#include <color_fragment>',`${far?'if(distance(vFogW.xz,uHole.xy)<uHole.z)discard;':'if(abs(vTk.x)<3.55&&vTk.y>.6&&vTk.y<8.3)discard;'}
   vec2 w=vFogW.xz;float dd=distance(vFogW,cameraPosition);
   vec3 ga=texture2D(gT,w*.21).rgb,gb=texture2D(gT,mat2(.8,.6,-.6,.8)*w*.047).rgb,gc=texture2D(gT,w*.0063).rgb;
   vec3 gr=mix(ga,gb,.35+.4*smoothstep(30.,160.,dd))*(1.25+lum(gc)*8.);
   vec3 so=mix(texture2D(sT,w*.17).rgb,texture2D(sT,w*.031).rgb,.4);
   float br=lum(gb)*3.+lum(gc)*2.;
   float sm=smoothstep(.35,.65,vK.x+(br-.6)*.9);
   vec3 col=mix(gr,so,sm);
   vec2 f=mat2(.94,.34,-.34,.94)*w;vec2 c2=abs(fract(f/vec2(31.,23.))-.5);float bund=smoothstep(.476,.488,max(c2.x,c2.y));vec2 cell=floor(f/vec2(31.,23.));float cr=fract(sin(dot(cell,vec2(12.9,78.2)))*437.5);
   vec3 pd=mix(vec3(.13,.24,.035),vec3(.27,.31,.07),cr)*(1.0+lum(ga)*5.);pd*=.88+.12*sin(f.x*5.)*exp(-dd*.012);pd=mix(pd,gr*.8,bund);
   col=mix(col,pd,smoothstep(.45,.6,vK.y));
   vec3 fo=vec3(.07,.115,.03)*(.5+lum(gb)*4.5)*(.6+lum(gc)*4.);col=mix(col,fo,vK.z);
   {float rk=smoothstep(.60,.40,vNy+(lum(gb)-.12)*1.1+(lum(gc)-.1)*1.2)*step(.5,vK.z);vec3 rc=vec3(.20,.18,.145)*(.6+lum(gb)*3.);col=mix(col,rc,rk*.75);float ridge=texture2D(gT,w*.0021).g;col*=mix(1.,.55+ridge*3.2,vK.z);}
   col=mix(col,col*.5,vK.w);${far?'':`{float rw=vTk.z,ed=lum(ga)*2.2;vec3 as=vec3(.052,.054,.057)*(.75+lum(ga)*3.);col=mix(col,mix(so,vec3(.16,.13,.10),.4),smoothstep(1.7,.35,rw+ed*.7)*.85);col=mix(col,as,smoothstep(.22,-.12,rw+ed*.25-.2));}`}diffuseColor.rgb=col;
   ${far?'':`float pn=puddle(w),ad=abs(vTk.x);float cess=smoothstep(3.3,4.2,ad)*smoothstep(11.5,8.0,ad)*smoothstep(.45,.12,abs(vTk.y));gPud=cess*smoothstep(.487,.525,pn+lum(ga)*.12);float pad=smoothstep(.45,.6,vK.y);gPud=max(gPud,pad*(1.-bund)*(.35+.55*smoothstep(.42,.56,pn)));
   gPl=smoothstep(4.2,2.2,abs(vTk.y))*smoothstep(190.,120.,ad);gPud=max(gPud,smoothstep(.1,-.6,vTk.z)*smoothstep(.40,.62,pn)*.8);diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(.10,.055,.03),.35),cess*uWet);`}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.45,vK.w*.6);')
  .replace('#include <normal_fragment_maps>',`{float e=.05;vec2 w=vFogW.xz*.21;float h0=lum(mix(texture2D(gT,w).rgb,texture2D(sT,w*.8).rgb,vK.x)),hx=lum(mix(texture2D(gT,w+vec2(.004,0.)).rgb,texture2D(sT,(w+vec2(.004,0.))*.8).rgb,vK.x)),hz=lum(mix(texture2D(gT,w+vec2(0.,.004)).rgb,texture2D(sT,(w+vec2(0.,.004))*.8).rgb,vK.x));
   vec3 b=vec3(h0-hx,0.,h0-hz)*4.*exp(-distance(vFogW,cameraPosition)*.02);{vec2 q=vFogW.xz*.0085;float a=lum(texture2D(gT,q).rgb);b+=vec3(a-lum(texture2D(gT,q+vec2(.006,0.)).rgb),0.,a-lum(texture2D(gT,q+vec2(0.,.006)).rgb))*vK.z*6.;}normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz);}`)});
 const lm=landMat(false),lf=landMat(true);
 const kind=(o,ny,x,z,far)=>{const field=o.pad*ss(.955,.988,ny);const d=Math.abs(o.d);let soil=ss(.86,.62,ny)*.9+(d<11?ss(11,6.5,d)*.85:0);if(o.riv<9&&o.riv>-30)soil=Math.max(soil,ss(9,3,o.riv));soil+=Math.max(0,noise(x*.02,z*.02)-.72)*1.1;
  soil+=(o.built||0)*.35;return[clamp(soil),field,far?1:ss(60,190,d)*.9*(1-o.pad)*(1-(o.built||0)*.7),o.riv<2?1:0]};
 // distant land: real heights every 300 m for 21 km around, made again every few kilometres
 const farM=new THREE.Mesh(new THREE.BufferGeometry(),lf);farM.frustumCulled=false;scene.add(farM);let farAt=null;
 function farLand(px,pz){const gx=px+ORG.x,gz=pz+ORG.z;if(farAt&&Math.hypot(farAt[0]-gx,farAt[1]-gz)<3600)return;const S=300,n=141,x0=(Math.round(gx/S)-70)*S,z0=(Math.round(gz/S)-70)*S;farAt=[gx,gz];
  const P=new Float32Array(n*n*3),K=new Float32Array(n*n*4),ix=[],ox=ORG.x,oz=ORG.z;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=j*n+i,x=x0+i*S,z=z0+j*S;P.set([x-ox,geo.farGround(x,z)-3+6*noise(x*.0051,z*.0051),z-oz],q*3);K[q*4+2]=1;if(i<n-1&&j<n-1)ix.push(q,q+n,q+1,q+1,q+n,q+n+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('kind',new THREE.BufferAttribute(K,4));g.setIndex(ix);g.computeVertexNormals();farM.geometry.dispose();farM.geometry=g;farM.position.set(0,0,0)}

 // species
 const bark=std({color:'#b3a48c',roughness:.95,map:tConc}),bark2=std({color:'#8d7a64',roughness:.95,map:tConc});
 const mF=T.foliage(T.frond(),{sway:.011}),mL1=T.foliage(T.leaves(31,78),{vertexColors:true}),mL2=T.foliage(T.leaves(32,88),{vertexColors:true}),mL3=T.foliage(T.leaves(33,68),{vertexColors:true}),mT=T.foliage(T.tuft(),{sway:.09});
 const SP=[[...palm(1),bark,mF,palm(1,1)],[...palm(2),bark,mF,palm(2,1)],[...tree(5,11,4.6,3,130,1.2),bark2,mL1,tree(5,11,4.6,3,24,2.5)],[...tree(6,16,5.4,6,160,1.35),bark2,mL2,tree(6,16,5.4,6,28,2.9)],[...tree(8,13,3,5.5,84,1.1),bark2,mL3,tree(8,13,3,5.5,17,2.2)],[...tree(9,3,1.9,.3,44,.75),bark2,mL3,tree(9,3,1.9,.3,9,1.5)]];
 const tg=tuftG();
 const wallG=(()=>{const g=new THREE.BoxGeometry(10,3.2,7).translate(0,1.4,0);return g})(),wallM=std({map:T.wall(),roughness:.85},litWalls);
 const roofG=(()=>{const w=6.3,d=4.7,y0=2.75,y1=5.1,r=2.3,p=[[-w,y0,-d],[w,y0,-d],[w,y0,d],[-w,y0,d],[-r,y1,0],[r,y1,0]],f=[[3,2,5,4],[1,0,4,5],[0,3,4],[2,1,5]],P=[],Uv=[];for(const q of f)for(const t of q.length>3?[[0,1,2],[0,2,3]]:[[0,1,2]])for(const k of t){const v=p[q[k]];P.push(...v);const side=q.length>3;Uv.push((side?v[0]:v[2])/3.2,(v[1]-y0)/1.15)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.computeVertexNormals();return g})();
 const slabG=mergeGeometries([box(10.5,.34,7.5,0,3.12,0),...[-1,1].flatMap(s=>[box(10.5,.55,.18,0,3.55,s*3.66),box(.18,.55,7.5,s*5.16,3.55,0)]),box(2.6,1.5,2.4,-2.6,4.0,1.4)].map(g=>g.toNonIndexed())),slabM=std({color:'#c9c4b6',roughness:.92,map:tConc});
 const tileM=std({map:tTile,roughness:.82,normalMap:normalMap(tTile.image,2.2),side:THREE.DoubleSide});

 const tiles=new Map(),mtx=new THREE.Matrix4(),qq=new THREE.Quaternion(),e=new THREE.Euler(),sc=V(),ps=V();
 function inst(g,m,list,cast,root,col){if(!list.length)return;const I=new THREE.InstancedMesh(g,m,list.length);list.forEach((l,i)=>{e.set(l[5]||0,l[3],l[6]||0);qq.setFromEuler(e);mtx.compose(ps.set(l[0],l[1],l[2]),qq,Array.isArray(l[4])?sc.set(...l[4]):sc.setScalar(l[4]));I.setMatrixAt(i,mtx);if(col)I.setColorAt(i,col(i,l))});I.castShadow=cast;I.receiveShadow=true;I.computeBoundingSphere();root.add(I);return I}
 function make(ti,tj){const x0=ti*SZ-ORG.x,z0=tj*SZ-ORG.z,c=near(x0,z0,x0+SZ,z0+SZ),r=rng(ti*7919+tj*104729),W=SEG+3,H=new Float32Array(W*W),O=[],st=SZ/SEG,root=new THREE.Group();
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const o={};H[j*W+i]=land(x0+(i-1)*st,z0+(j-1)*st,c,o);O.push(o)}
  const n=SEG+1,P=new Float32Array(n*n*3),Q=new Float32Array(n*n*3),K=new Float32Array(n*n*4),TK=new Float32Array(n*n*3),ix=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j+1)*W+i+1,q=j*n+i,x=x0+i*st,z=z0+j*st;let nx=H[k-1]-H[k+1],nz=H[k-W]-H[k+W],ny=2*st;const l=Math.hypot(nx,ny,nz);P.set([x,H[k],z],q*3);Q.set([nx/l,ny/l,nz/l],q*3);K.set(kind(O[k],ny/l,x,z),q*4);TK[q*3]=O[k].d;TK[q*3+1]=O[k].i<0?99:H[k]-(Y[O[k].i]-1.15);TK[q*3+2]=Math.abs(O[k].d)<9?Math.max(O[k].road,3):O[k].road;if(i<n-1&&j<n-1)ix.push(q,q+n,q+1,q+1,q+n,q+n+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,3));g.setAttribute('kind',new THREE.BufferAttribute(K,4));g.setAttribute('trk',new THREE.BufferAttribute(TK,3));g.setIndex(ix);const m=new THREE.Mesh(g,lm);m.receiveShadow=true;root.add(m);
  const hAt=(x,z)=>{const u=clamp((x-x0)/st,0,SEG-.001),v=clamp((z-z0)/st,0,SEG-.001),i=u|0,j=v|0,a=u-i,b=v-j,k=(j+1)*W+i+1;return a+b<1?H[k]+(H[k+1]-H[k])*a+(H[k+W]-H[k])*b:H[k+W+1]+(H[k+W]-H[k+W+1])*(1-a)+(H[k+1]-H[k+W+1])*(1-b)};
  const oAt=(x,z)=>O[(Math.round((z-z0)/st)+1)*W+Math.round((x-x0)/st)+1];
  const lists=SP.map(()=>[]),grass=[],homes=[],blocks=[];
  const step=QL.step;for(const t of geo.around(ti*SZ,tj*SZ,ti*SZ+SZ-1,tj*SZ+SZ-1))for(const [gx,gz,wd,dp,an,ty]of t.homes){const x=gx-ORG.x,z=gz-ORG.z;if(x<x0||z<z0||x>=x0+SZ||z>=z0+SZ)continue;const o=oAt(x,z),rad=Math.hypot(wd,dp)/2;if(Math.abs(o.d)<13+rad||o.riv<2||o.road<-1)continue;let sd=1e9;if(o.i>=0)for(const t of R.STATIONS)sd=Math.min(sd,Math.abs(t.s-o.i*R.DS));if(sd<120&&o.d<0&&o.d>-44||o.i>=0&&(o.d>0&&o.d<21+rad&&R.townAt(o.i*R.DS)>.2||o.d<0&&o.d>-64-rad&&R.forecourtAt(o.i*R.DS)>.05))continue;const area=wd*dp,big=area>230||ty>3,sy=big?1.05+Math.min(1.5,area/420)+(r()<.3?.9:0):.92+r()*.3;(big?blocks:homes).push([x,hAt(x,z)+.05,z,an,[wd/10,sy,dp/7],0,0,rad])}
 
  for(let a=0;a<SZ;a+=step)for(let b=0;b<SZ;b+=step){const x=x0+a+r()*step,z=z0+b+r()*step;if(x>=x0+SZ||z>=z0+SZ)continue;const o=oAt(x,z),d=Math.abs(o.d),hl=R.highland(x,z),dens=fbm((x+ORG.x)*.011+9,(z+ORG.z)*.011,3);
   if(o.riv<5||o.road<3||o.pad>.3&&!(o.pad<.8&&r()<.14)||r()<o.built*.75)continue;if(d<(o.d<0?13:17))continue;const s=o.i*R.DS;let sd=1e9;if(o.i>=0)for(const t of R.STATIONS)sd=Math.min(sd,Math.abs(t.s-s));if(sd<115&&o.d<0&&d<44||o.i>=0&&(o.d>0&&d<21&&R.townAt(s)>.2||o.d<0&&d<62&&R.forecourtAt(s)>.05))continue;
   const keep=(d<62?.22:d<70?.55:d<200?.85:d<500?.62:.42)*ss(.16,.42,dens+(d>200?.2:0));
   if(r()>keep){if(d<90&&r()<.35)lists[5].push([x,hAt(x,z)-.1,z,r()*6.3,.6+r()*.9]);continue}
   const y=hAt(x,z)-.15,pp=mix(.55,.16,hl)*(d>250?.6:1),k=r()<pp?(r()<.5?0:1):r()<.42?3:r()<.55?2:4;lists[k].push([x,y,z,r()*6.3,(k<2?.85:.75)+r()*.45,(r()-.5)*.08,(r()-.5)*.08])}
  {const G=new Map(),gk=(x,z)=>(x/20|0)*4096+(z/20|0);for(const h of[...homes,...blocks]){const k=Math.ceil((h[7]+3)/20);for(let a=-k;a<=k;a++)for(let b=-k;b<=k;b++){const q=gk(h[0]-x0+a*20+200,h[2]-z0+b*20+200);G.has(q)?G.get(q).push(h):G.set(q,[h])}}if(G.size)lists.forEach((l,k)=>{lists[k]=l.filter(p=>{const L=G.get(gk(p[0]-x0+200,p[2]-z0+200));return!L||!L.some(h=>Math.hypot(p[0]-h[0],p[2]-h[2])<h[7]+(k===5?1:3))})})}
  for(const i of c.c)if(R.X[i]>=x0-20&&R.X[i]<x0+SZ+20&&R.Z[i]>=z0-20&&R.Z[i]<z0+SZ+20)for(let k=0;k<QL.tuft;k++){const sd=r()<.5?-1:1,l=5+r()*r()*34,x=R.X[i]-R.TZ[i]*l*sd+R.TX[i]*r()*6,z=R.Z[i]+R.TX[i]*l*sd+R.TZ[i]*r()*6;if(x<x0||z<z0||x>=x0+SZ||z>=z0+SZ)continue;const o=oAt(x,z);if(o.riv<3||o.road<1||o.pad>.6||R.BR[i]||R.TN[i])continue;if(sd<0&&R.STATIONS.some(t=>Math.abs(t.s-i*R.DS)<104)&&l<30||sd>0&&l<19&&R.townAt(i*R.DS)>.2||sd<0&&l<60&&R.forecourtAt(i*R.DS)>.05)continue;if(l<8&&r()<.45)continue;grass.push([x,hAt(x,z),z,r()*6.3,(l<8?.35:.5)+r()*.65])}
  const hi=[],lo=[];SP.forEach((s,k)=>{if(!lists[k].length)return;const a=[inst(s[0],s[2],lists[k],true,root),inst(s[1],s[3],lists[k],true,root,()=>new THREE.Color().setHSL(.2+r()*.09,.25,.78+r()*.2))];for(const q of a)q.userData.nr=true;hi.push(...a);
   a.forEach((I,j)=>{const L=new THREE.InstancedMesh(s[4][j],I.material,1);L.count=I.count;L.instanceMatrix=I.instanceMatrix;L.instanceColor=I.instanceColor;L.receiveShadow=true;L.boundingSphere=I.boundingSphere;L.userData.refl=2;root.add(L);lo.push(L)})});
  const gm=inst(tg,mT,grass,false,root,()=>new THREE.Color().setHSL(.15+r()*.13,.3,.55+r()*.35));
  const pal=['#f3ead6','#f7f4ec','#e7cfa4','#cfdccf','#e6bfa0','#c9d8e0'];inst(wallG,wallM,homes,true,root,()=>new THREE.Color(pal[r()*6|0]));inst(roofG,tileM,homes,true,root);inst(wallG,wallM,blocks,true,root,()=>new THREE.Color(pal[r()*6|0]));inst(slabG,slabM,blocks,true,root);
  if(gm)gm.userData.nr=true;root.userData={homes:[...homes,...blocks],hAt,x:x0+SZ/2,z:z0+SZ/2,gm,hi,lo};return root}
 function drop(t){scene.remove(t);t.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.geometry.dispose()})}
 function stream(px,pz,budget){farLand(px,pz);const ox=ORG.x,oz=ORG.z,a=Math.floor((px+ox-VIEW)/SZ),b=Math.floor((px+ox+VIEW)/SZ),c=Math.floor((pz+oz-VIEW)/SZ),d=Math.floor((pz+oz+VIEW)/SZ),want=[];
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const D=Math.hypot((i+.5)*SZ-ox-px,(j+.5)*SZ-oz-pz);if(D<VIEW&&!tiles.has(i+','+j))want.push([D,i,j])}
  if(++wAt>40||Math.hypot(px+ORG.x-wx,pz+ORG.z-wz)>160||waters.size<1){wAt=0;wx=px+ORG.x;wz=pz+ORG.z;waterLand(px,pz);geo.tidy()}want.sort((p,q)=>p[0]-q[0]);const t0=performance.now();let n=0;for(const [,i,j]of want){if(!R.geoReady((i+.5)*SZ-ox,(j+.5)*SZ-oz,SZ/2+60))break;const t=make(i,j);tiles.set(i+','+j,t);scene.add(t);t.userData.nr=undefined;hooks.tile&&hooks.tile(t);n++;if(performance.now()-t0>budget)break}
  {let m=VIEW;if(want.length>n)m=want[n][0];hole.value.set(px,pz,Math.max(0,Math.min(m,VIEW)-SZ*.76))}
  for(const [k,t]of tiles){const D=Math.hypot(t.userData.x-px,t.userData.z-pz);if(D>VIEW+260){drop(t);tiles.delete(k)}else{const u=t.userData;if(u.gm)u.gm.visible=D<(QL.name==='high'?(lite.on?230:400):lite.on?150:230);const rf=!QL.lite||D<430;if(u.rf!==rf){u.rf=rf;t.traverse(m=>{if(!m.isInstancedMesh)return;const q=m.userData;if(q.mk===undefined)q.mk=m.layers.mask&6;m.layers.mask=m.layers.mask&~6|(rf?q.mk:0)})}const nr=D<(lite.on?Math.min(90,QL.near):QL.near);if(u.nr!==nr){u.nr=nr;for(const m of u.hi)m.visible=nr;for(const m of u.lo)nr?m.layers.disable(0):m.layers.enable(0)}}}
  last=want.length>n?want[n][0]:1e9;return want.length-n}let last=0;

const riverM=std({userData:{wet:1},color:'#20301f',roughness:.09,metalness:0,envMapIntensity:1.5},s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_pars_fragment>',`#include <fog_pars_fragment>
   float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
   float wv(vec2 p){return ns(p*.35+uT*.25)*1.4+ns(p*1.1-vec2(uT*.5,uT*.2))*.5+ns(p*3.1+uT*.9)*.16;}`).replace('#include <normal_fragment_maps>',`{vec2 p=vFogW.xz;float e=.15,a=wv(p),k=.032+.05*uRain;vec3 n=normalize(vec3((a-wv(p+vec2(e,0.)))/e*k*2.,1.,(a-wv(p+vec2(0.,e)))/e*k*2.));normal=normalize((viewMatrix*vec4(n,0.)).xyz);gPl=uRiver;}`)});
 // rivers and canals: one ribbon of water for each data tile, on the real course, at the real level
 const waters=new Map();function waterLand(px,pz){const gx=px+ORG.x,gz=pz+ORG.z,seen=new Set();for(const t of geo.around(gx-VIEW,gz-VIEW,gx+VIEW,gz+VIEW)){const k=t.i+'_'+t.j;seen.add(k);if(waters.has(k))continue;const P=[],ix=[];
   for(const l of t.water){const n=l.x.length;let b0=-1;for(let i=0;i<n;i++){if(l.w[i]<2.4){b0=-1;continue}const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=l.x[b]-l.x[a],dz=l.z[b]-l.z[a],L=Math.hypot(dx,dz)||1,h=l.w[i]*1.05+3,q=P.length/3;for(const s of[-1,1])P.push(l.x[i]-dz/L*h*s-ORG.x,l.y[i],l.z[i]+dx/L*h*s-ORG.z);if(b0>=0)ix.push(b0,b0+1,q,b0+1,q+1,q);b0=q}}
   if(!ix.length){waters.set(k,null);continue}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);const m=new THREE.Mesh(g,riverM);m.receiveShadow=true;scene.add(m);waters.set(k,m);hooks.tile&&hooks.tile(m)}
  for(const [k,m]of waters)if(!seen.has(k)){if(m){scene.remove(m);m.geometry.dispose()}waters.delete(k)}}
 riverM.side=THREE.DoubleSide;let wAt=99,wx=0,wz=0;
 R.moved.push((dx,dz)=>{const mv=o=>{o.position.x+=dx;o.position.z+=dz};mv(farM);for(const m of waters.values())m&&mv(m);for(const t of tiles.values()){mv(t);t.userData.x+=dx;t.userData.z+=dz}});
 const tileAt=(x,z)=>tiles.get(Math.floor((x+ORG.x)/SZ)+','+Math.floor((z+ORG.z)/SZ));
 return{nearest:()=>last,hooks,riverM,maps:{gravel:[tGrav,bGrav],concrete:tConc},kit:{SP,tuft:tg,barkM:bark,mats:{frond:mF,tuft:mT},roofG,tileM},heightAt(x,z){const t=tileAt(x,z),p=t&&t.position;return t?t.userData.hAt(x-p.x,z-p.z)+p.y:null},nearHome(x,z,r){const t=tileAt(x,z);if(!t)return false;const p=t.position;return t.userData.homes.some(h=>Math.hypot(h[0]+p.x-x,h[2]+p.z-z)<r+h[7]*.7)},lite,stream,wallM,tiles}}
