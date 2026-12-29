// Land, water, trees, track furniture and stations, streamed in tiles around the camera.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './mat.js';
import {std,M,U,glow,litWalls,canvas,tex} from './mat.js';
import {Q as QL} from './quality.js';
import * as R from './route.js';
import {rusty,sleeperMat,ballastMat,railMats,concreteSet,normalMap} from './pbr.js';
import {N,DS,LEN,X,Y,Z,TX,TZ,BR,place,rail,railFrame,frame,land,near,rng,noise,fbm,mix,clamp,ss,STATIONS,RIVERS} from './route.js';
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
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 kind;varying vec4 vK;varying float vNy;'+(far?'':'attribute vec2 trk;varying vec2 vTk;')).replace('#include <begin_vertex>','#include <begin_vertex>\nvK=kind;vNy=normal.y;'+(far?'':'vTk=trk;'));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vK;varying float vNy;varying vec2 vTk;uniform vec3 uHole;uniform sampler2D gT,sT;float lum(vec3 c){return dot(c,vec3(.35,.5,.15));}')
  .replace('#include <color_fragment>',`${far?'if(distance(vFogW.xz,uHole.xy)<uHole.z)discard;':''}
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
   col=mix(col,col*.5,vK.w);diffuseColor.rgb=col;
   ${far?'':`float pn=puddle(w),ad=abs(vTk.x);float cess=smoothstep(3.3,4.2,ad)*smoothstep(11.5,8.0,ad)*smoothstep(.45,.12,abs(vTk.y));gPud=cess*smoothstep(.487,.525,pn+lum(ga)*.12);float pad=smoothstep(.45,.6,vK.y);gPud=max(gPud,pad*(1.-bund)*(.35+.55*smoothstep(.42,.56,pn)));
   gPl=smoothstep(4.2,2.2,abs(vTk.y))*smoothstep(190.,120.,ad);diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(.10,.055,.03),.35),cess*uWet);`}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.45,vK.w*.6);')
  .replace('#include <normal_fragment_maps>',`{float e=.05;vec2 w=vFogW.xz*.21;float h0=lum(mix(texture2D(gT,w).rgb,texture2D(sT,w*.8).rgb,vK.x)),hx=lum(mix(texture2D(gT,w+vec2(.004,0.)).rgb,texture2D(sT,(w+vec2(.004,0.))*.8).rgb,vK.x)),hz=lum(mix(texture2D(gT,w+vec2(0.,.004)).rgb,texture2D(sT,(w+vec2(0.,.004))*.8).rgb,vK.x));
   vec3 b=vec3(h0-hx,0.,h0-hz)*4.*exp(-distance(vFogW,cameraPosition)*.02);{vec2 q=vFogW.xz*.0085;float a=lum(texture2D(gT,q).rgb);b+=vec3(a-lum(texture2D(gT,q+vec2(.006,0.)).rgb),0.,a-lum(texture2D(gT,q+vec2(0.,.006)).rgb))*vK.z*6.;}normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz);}`)});
 const lm=landMat(false),lf=landMat(true);
 const kind=(o,ny,x,z,far)=>{const d=Math.abs(o.d);let soil=ss(.86,.62,ny)*.9+(d<11?ss(11,6.5,d)*.85:0);if(o.riv<9&&o.riv>-30)soil=Math.max(soil,ss(9,3,o.riv));soil+=Math.max(0,noise(x*.02,z*.02)-.72)*1.1;
  return[clamp(soil),o.pad,far?1:ss(60,190,d)*.9*(1-o.pad),o.riv<2?1:0]};
 // distant land, one coarse sheet
 {let a=1e9,b=-1e9,c=1e9,d=-1e9;for(let i=0;i<N;i++){a=Math.min(a,X[i]);b=Math.max(b,X[i]);c=Math.min(c,Z[i]);d=Math.max(d,Z[i])}a-=3800;b+=6500;c-=4200;d+=4200;const S=QL.far,nx=(b-a)/S|0,nz=(d-c)/S|0,P=new Float32Array((nx+1)*(nz+1)*3),K=new Float32Array((nx+1)*(nz+1)*4),ix=[],o={};let q=0;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=a+i*S,z=c+j*S;land(x,z,[],o);P.set([x,o.h+7*noise(x*.05,z*.05),z],q*3);K.set([0,0,1,0],q*4);q++;if(i<nx&&j<nz){const v=j*(nx+1)+i;ix.push(v,v+nx+1,v+1,v+1,v+nx+1,v+nx+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('kind',new THREE.BufferAttribute(K,4));g.setIndex(ix);g.computeVertexNormals();const m=new THREE.Mesh(g,lf);m.frustumCulled=false;scene.add(m)}

 // species
 const bark=std({color:'#b3a48c',roughness:.95,map:tConc}),bark2=std({color:'#8d7a64',roughness:.95,map:tConc});
 const mF=T.foliage(T.frond(),{sway:.011}),mL1=T.foliage(T.leaves(31,78),{vertexColors:true}),mL2=T.foliage(T.leaves(32,88),{vertexColors:true}),mL3=T.foliage(T.leaves(33,68),{vertexColors:true}),mT=T.foliage(T.tuft(),{sway:.09});
 const SP=[[...palm(1),bark,mF,palm(1,1)],[...palm(2),bark,mF,palm(2,1)],[...tree(5,11,4.6,3,130,1.2),bark2,mL1,tree(5,11,4.6,3,24,2.5)],[...tree(6,16,5.4,6,160,1.35),bark2,mL2,tree(6,16,5.4,6,28,2.9)],[...tree(8,13,3,5.5,84,1.1),bark2,mL3,tree(8,13,3,5.5,17,2.2)],[...tree(9,3,1.9,.3,44,.75),bark2,mL3,tree(9,3,1.9,.3,9,1.5)]];
 const tg=tuftG();
 const wallG=(()=>{const g=new THREE.BoxGeometry(10,3.2,7).translate(0,1.4,0);return g})(),wallM=std({map:T.wall(),roughness:.85},litWalls);
 const roofG=(()=>{const w=6.3,d=4.7,y0=2.75,y1=5.1,r=2.3,p=[[-w,y0,-d],[w,y0,-d],[w,y0,d],[-w,y0,d],[-r,y1,0],[r,y1,0]],f=[[3,2,5,4],[1,0,4,5],[0,3,4],[2,1,5]],P=[],Uv=[];for(const q of f)for(const t of q.length>3?[[0,1,2],[0,2,3]]:[[0,1,2]])for(const k of t){const v=p[q[k]];P.push(...v);const side=q.length>3;Uv.push((side?v[0]:v[2])/3.2,(v[1]-y0)/1.15)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.computeVertexNormals();return g})();
 const tileM=std({map:tTile,roughness:.82,normalMap:normalMap(tTile.image,2.2),side:THREE.DoubleSide});

 const rows=[],tiles=new Map(),mtx=new THREE.Matrix4(),qq=new THREE.Quaternion(),e=new THREE.Euler(),sc=V(),ps=V();
 function inst(g,m,list,cast,root,col){if(!list.length)return;const I=new THREE.InstancedMesh(g,m,list.length);list.forEach((l,i)=>{e.set(l[5]||0,l[3],l[6]||0);qq.setFromEuler(e);mtx.compose(ps.set(l[0],l[1],l[2]),qq,sc.setScalar(l[4]));I.setMatrixAt(i,mtx);if(col)I.setColorAt(i,col(i,l))});I.castShadow=cast;I.receiveShadow=true;I.computeBoundingSphere();root.add(I);return I}
 function make(ti,tj){const x0=ti*SZ,z0=tj*SZ,c=near(x0,z0,x0+SZ,z0+SZ),r=rng(ti*7919+tj*104729),W=SEG+3,H=new Float32Array(W*W),O=[],st=SZ/SEG,root=new THREE.Group();
  for(let j=0;j<W;j++)for(let i=0;i<W;i++){const o={};H[j*W+i]=land(x0+(i-1)*st,z0+(j-1)*st,c,o);O.push(o)}
  const n=SEG+1,P=new Float32Array(n*n*3),Q=new Float32Array(n*n*3),K=new Float32Array(n*n*4),TK=new Float32Array(n*n*2),ix=[];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j+1)*W+i+1,q=j*n+i,x=x0+i*st,z=z0+j*st;let nx=H[k-1]-H[k+1],nz=H[k-W]-H[k+W],ny=2*st;const l=Math.hypot(nx,ny,nz);P.set([x,H[k],z],q*3);Q.set([nx/l,ny/l,nz/l],q*3);K.set(kind(O[k],ny/l,x,z),q*4);TK[q*2]=O[k].d;TK[q*2+1]=O[k].i<0?99:H[k]-(Y[O[k].i]-1.15);if(i<n-1&&j<n-1)ix.push(q,q+n,q+1,q+1,q+n,q+n+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,3));g.setAttribute('kind',new THREE.BufferAttribute(K,4));g.setAttribute('trk',new THREE.BufferAttribute(TK,2));g.setIndex(ix);const m=new THREE.Mesh(g,lm);m.receiveShadow=true;root.add(m);
  const hAt=(x,z)=>{const u=clamp((x-x0)/st,0,SEG-.001),v=clamp((z-z0)/st,0,SEG-.001),i=u|0,j=v|0,a=u-i,b=v-j,k=(j+1)*W+i+1;return a+b<1?H[k]+(H[k+1]-H[k])*a+(H[k+W]-H[k])*b:H[k+W+1]+(H[k+W]-H[k+W+1])*(1-a)+(H[k+1]-H[k+W+1])*(1-b)};
  const oAt=(x,z)=>O[(Math.round((z-z0)/st)+1)*W+Math.round((x-x0)/st)+1];
  const lists=SP.map(()=>[]),grass=[],homes=[];
  const step=QL.step;
  for(let a=0;a<SZ;a+=step)for(let b=0;b<SZ;b+=step){const x=x0+a+r()*step,z=z0+b+r()*step;if(x>=x0+SZ||z>=z0+SZ)continue;const o=oAt(x,z),d=Math.abs(o.d),hl=R.highland(x,z),dens=fbm(x*.011+9,z*.011,3);
   if(o.riv<10||o.pad>.25&&!(o.pad<.7&&r()<.12))continue;if(d<(o.d<0?13:17))continue;const s=o.i*DS;let sd=1e9;if(o.i>=0)for(const t of STATIONS)sd=Math.min(sd,Math.abs(t.s-s));if(sd<115&&o.d<0&&d<44)continue;
   const keep=(d<62?.22:d<70?.55:d<200?.8:d<500?.50:.3)*ss(.26,.5,dens+(d>200?.2:0));
   if(d>38&&d<130&&r()<(sd<420?.06:.016)*(1-hl*.6)){homes.push([x,hAt(x,z)+.05,z,Math.atan2(TX[o.i],TZ[o.i])+Math.PI/2+(r()-.5)*.5,.85+r()*.35]);continue}
   if(r()>keep){if(d<90&&r()<.35)lists[5].push([x,hAt(x,z)-.1,z,r()*6.3,.6+r()*.9]);continue}
   const y=hAt(x,z)-.15,pp=mix(.55,.16,hl)*(d>250?.6:1),k=r()<pp?(r()<.5?0:1):r()<.42?3:r()<.55?2:4;lists[k].push([x,y,z,r()*6.3,(k<2?.85:.75)+r()*.45,(r()-.5)*.08,(r()-.5)*.08])}
  for(const h of homes)for(const l of lists)for(let k=l.length-1;k>=0;k--)if(Math.hypot(l[k][0]-h[0],l[k][2]-h[2])<8)l.splice(k,1);
  for(const i of c)if(X[i]>=x0-20&&X[i]<x0+SZ+20&&Z[i]>=z0-20&&Z[i]<z0+SZ+20)for(let k=0;k<QL.tuft;k++){const sd=r()<.5?-1:1,l=5+r()*r()*34,x=X[i]-TZ[i]*l*sd+TX[i]*r()*6,z=Z[i]+TX[i]*l*sd+TZ[i]*r()*6;if(x<x0||z<z0||x>=x0+SZ||z>=z0+SZ)continue;const o=oAt(x,z);if(o.riv<5||o.pad>.4)continue;if(sd<0&&STATIONS.some(t=>Math.abs(t.s-i*DS)<104)&&l<30)continue;if(l<8&&r()<.45)continue;grass.push([x,hAt(x,z),z,r()*6.3,(l<8?.35:.5)+r()*.65])}
  const hi=[],lo=[];SP.forEach((s,k)=>{if(!lists[k].length)return;const a=[inst(s[0],s[2],lists[k],true,root),inst(s[1],s[3],lists[k],true,root,()=>new THREE.Color().setHSL(.2+r()*.09,.25,.78+r()*.2))];for(const q of a)q.userData.nr=true;hi.push(...a);
   a.forEach((I,j)=>{const L=new THREE.InstancedMesh(s[4][j],I.material,1);L.count=I.count;L.instanceMatrix=I.instanceMatrix;L.instanceColor=I.instanceColor;L.receiveShadow=true;L.boundingSphere=I.boundingSphere;L.userData.refl=2;root.add(L);lo.push(L)})});
  const gm=inst(tg,mT,grass,false,root,()=>new THREE.Color().setHSL(.15+r()*.13,.3,.55+r()*.35));
  const pal=['#f3ead6','#f7f4ec','#e7cfa4','#cfdccf','#e6bfa0','#c9d8e0'];inst(wallG,wallM,homes,true,root,()=>new THREE.Color(pal[r()*6|0]));inst(roofG,tileM,homes,true,root);
  if(gm)gm.userData.nr=true;root.userData={homes,x0,z0,hAt,x:x0+SZ/2,z:z0+SZ/2,gm,hi,lo};return root}
 function drop(t){scene.remove(t);t.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.geometry.dispose()})}
 function stream(px,pz,budget){const a=Math.floor((px-VIEW)/SZ),b=Math.floor((px+VIEW)/SZ),c=Math.floor((pz-VIEW)/SZ),d=Math.floor((pz+VIEW)/SZ),want=[];
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const D=Math.hypot((i+.5)*SZ-px,(j+.5)*SZ-pz);if(D<VIEW&&!tiles.has(i+','+j))want.push([D,i,j])}
  want.sort((p,q)=>p[0]-q[0]);const t0=performance.now();let n=0;for(const [,i,j]of want){const t=make(i,j);tiles.set(i+','+j,t);scene.add(t);t.userData.nr=undefined;hooks.tile&&hooks.tile(t);n++;if(performance.now()-t0>budget)break}
  {let m=VIEW;if(want.length>n)m=want[n][0];hole.value.set(px,pz,Math.max(0,Math.min(m,VIEW)-SZ*.76))}
  for(const [k,t]of tiles){const D=Math.hypot(t.userData.x-px,t.userData.z-pz);if(D>VIEW+260){drop(t);tiles.delete(k)}else{const u=t.userData;if(u.gm)u.gm.visible=D<(QL.name==='high'?(lite.on?230:400):lite.on?150:230);const nr=D<(lite.on?Math.min(90,QL.near):QL.near);if(u.nr!==nr){u.nr=nr;for(const m of u.hi)m.visible=nr;for(const m of u.lo)nr?m.layers.disable(0):m.layers.enable(0)}}}
  last=want.length>n?want[n][0]:1e9;return want.length-n}let last=0;

 let riverM;
 // ---- permanent way
 const gravM=ballastMat(tGrav,bGrav),cS=concreteSet(tConc),concM=std({...cS,side:THREE.DoubleSide}),{top:railTop,side:railSide}=railMats();
 const add=(g,m,cs=false,rs=true)=>{const q=new THREE.Mesh(g,m);q.castShadow=cs;q.receiveShadow=rs;scene.add(q);return q};
 const wireM=std({color:'#6b4a35',roughness:.5,metalness:.85});const CH=420;for(let s=0;s<LEN-6;s+=CH){const e=Math.min(LEN-6,s+CH);
  add(sweep([[-3.7,-1.35],[-2.0,-.24],[-.86,-.22],[-.6,-.27],[.6,-.27],[.86,-.22],[2.0,-.24],[3.7,-1.35]],s,e,3,1.7,null,rail),gravM);
  for(const x of[-.8,.8]){add(sweep([[x-.075,-.17],[x-.02,-.14],[x-.02,-.05],[x-.036,-.04],[x-.036,-.005],[x+.036,-.005],[x+.036,-.04],[x+.02,-.05],[x+.02,-.14],[x+.075,-.17]],s,e,1.5,1,null,rail),railSide,true);add(sweep([[x-.03,.001],[x+.03,.001]],s,e,1.5,1,null,rail),railTop)}
  const sag=s=>{const u=((s%48)/48-.5)*2;return -1.0*(1-u*u)};
  const wire=(x,y,w)=>[[x-w,y],[x+w,y],[x+w,y+w*2],[x-w,y+w*2],[x-w,y]];const wm=wireM;
  add(sweep(wire(0,5.6,.011),s,e,6),wm);add(sweep(wire(0,7.05,.012),s,e,6,1,sag),wm)}
 const slG=(()=>{const g=new THREE.BoxGeometry(2.5,.2,.27,10,1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=Math.max(0,1-Math.abs(x)/.62);if(p.getY(i)>0){p.setZ(i,p.getZ(i)*.84);p.setY(i,.1-.035*Math.min(1,t*2))}}g.translate(0,-.262,0);g.computeVertexNormals();return g})(),
  clG=merge([-.8,.8].flatMap(x=>[box(.34,.022,.19,x,-.158,0),...[-1,1].flatMap(s=>[box(.05,.05,.13,x+s*.125,-.13,0),new THREE.TorusGeometry(.035,.011,QL.lite?3:6,QL.lite?5:10,Math.PI*1.5).rotateY(Math.PI/2).translate(x+s*.105,-.118,.035),new THREE.TorusGeometry(.035,.011,QL.lite?3:6,QL.lite?5:10,Math.PI*1.5).rotateY(Math.PI/2).translate(x+s*.105,-.118,-.035)])])),CL=new THREE.InstancedMesh(clG,rusty({color:'#4d4742',roughness:.6,metalness:.7},.72,3),QL.lite?170:420),SL=new THREE.InstancedMesh(slG,sleeperMat(),QL.lite?600:900);for(const q of[SL,CL]){q.userData.nr=true;q.receiveShadow=true;q.frustumCulled=false;scene.add(q)}const slC=new THREE.Color();let slS=-1e9;
 function sleepers(s){if(Math.abs(s-slS)<40)return;slS=s;const a=Math.floor((s-230)/.62);for(let i=0;i<SL.count;i++){railFrame(clamp((a+i)*.62,1,LEN-8),0,0,mtx);SL.setMatrixAt(i,mtx);if(i<CL.count)CL.setMatrixAt(i,mtx);const u=noise((a+i)*.71,3.7),v=noise((a+i)*.13,9.1);SL.setColorAt(i,slC.setHSL(.075+.03*u,.10+.12*v,.60+.34*u))}SL.instanceMatrix.needsUpdate=CL.instanceMatrix.needsUpdate=SL.instanceColor.needsUpdate=true}
 // overhead line masts on the left
 {const P=[],steelM=rusty({color:'#9a9c99',roughness:.48,metalness:.75},.34,.5),g=merge([box(.24,8.6,.05,-2.95,3.1,-.12),box(.24,8.6,.05,-2.95,3.1,.12),box(.04,8.6,.24,-2.95,3.1,0),box(.7,.5,.7,-2.95,-1,0),bar(V(-2.9,6.9,0),V(0,7.05,0),.035),bar(V(-2.9,5.75,0),V(-.55,6.95,0),.035),bar(V(-2.5,5.95,0),V(.25,5.75,0),.022),bar(V(.25,5.75,0),V(0,5.62,0),.015)]);
  for(let s=0;s<LEN-6;s+=48)if(!BR[Math.round(s/DS)]||1)P.push(s);const I=new THREE.InstancedMesh(g,steelM,P.length),ig=merge([...[0,1,2,3].map(k=>new THREE.CylinderGeometry(.09,.09,.05,10).rotateZ(1.57).translate(-2.62+k*.08,6.92,0)),...[0,1,2,3].map(k=>new THREE.CylinderGeometry(.09,.09,.05,10).rotateZ(1.57).translate(-2.62+k*.08,5.9+k*.04,0))]),J=new THREE.InstancedMesh(ig,std({color:'#6b2a1b',roughness:.25}),P.length);
  P.forEach((s,i)=>{frame(clamp(s,1,LEN-8),0,0,mtx);I.setMatrixAt(i,mtx);J.setMatrixAt(i,mtx)});I.castShadow=true;I.receiveShadow=true;I.frustumCulled=J.frustumCulled=false;scene.add(I,J);rows.push(I,J);
  const D=[];for(let s=0;s<LEN-60;s+=48)for(let k=1;k<6;k++){const u=(k/6-.5)*2;D.push([s+k*8,7.05-1.0*(1-u*u)])}const dr=new THREE.InstancedMesh(new THREE.BoxGeometry(.012,1,.012).translate(0,.5,0),steelM,D.length);D.forEach(([s,y],i)=>{frame(clamp(s,1,LEN-8),0,5.62,mtx);mtx.scale(sc.set(1,y-5.62,1));dr.setMatrixAt(i,mtx)});dr.frustumCulled=false;scene.add(dr);rows.push(dr)}
 // bridges and water
 {let a=-1;const piers=[],pg=merge([box(3.6,1,2.4,0,-.5,0),box(2.6,20,1.7,0,-10.5,0)]);for(let i=0;i<N;i++){if(BR[i]&&a<0)a=i;if(!BR[i]&&a>=0){const s=a*DS-7,e=i*DS+7;add(sweep([[-3.3,-.35],[-3.3,-1.5],[-1.9,-1.7],[-1.7,-3.3],[1.7,-3.3],[1.9,-1.7],[3.3,-1.5],[3.3,-.35],[3.0,-.35],[3.0,-1.2],[-3.0,-1.2],[-3.0,-.35],[-3.3,-.35]],s,e,3,4),concM,true);
   for(const x of[-3.15,3.15])for(const y of[.1,.6])add(sweep([[x-.03,y],[x+.03,y],[x+.03,y+.06],[x-.03,y+.06],[x-.03,y]],s,e,3),rusty({color:'#b9b4a6',roughness:.55,metalness:.4},.42,.8),true);
   const n=Math.max(2,Math.round((e-s)/27));for(let k=0;k<=n;k++)piers.push([s+4+(e-s-8)*k/n,0]);for(let q=s;q<e;q+=2.4)piers.push([q,1]);a=-1}}
  const A=piers.filter(p=>!p[1]),B=piers.filter(p=>p[1]),I=new THREE.InstancedMesh(pg,concM,A.length),J=new THREE.InstancedMesh(merge([box(.06,1,.06,-3.15,.1,0),box(.06,1,.06,3.15,.1,0)]),rusty({color:'#b9b4a6',roughness:.55,metalness:.4},.42,.8),B.length);A.forEach((p,i)=>{frame(p[0],0,-3.2,mtx);I.setMatrixAt(i,mtx)});B.forEach((p,i)=>{frame(p[0],0,0,mtx);J.setMatrixAt(i,mtx)});for(const q of[I,J]){q.castShadow=q.receiveShadow=true;q.frustumCulled=false;scene.add(q)}
  riverM=std({userData:{wet:1},color:'#20301f',roughness:.09,metalness:0,envMapIntensity:1.5},s=>{s.fragmentShader=s.fragmentShader.replace('#include <fog_pars_fragment>',`#include <fog_pars_fragment>
   float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
   float wv(vec2 p){return ns(p*.35+uT*.25)*1.4+ns(p*1.1-vec2(uT*.5,uT*.2))*.5+ns(p*3.1+uT*.9)*.16;}`).replace('#include <normal_fragment_maps>',`{vec2 p=vFogW.xz;float e=.15,a=wv(p),k=.032+.05*uRain;vec3 n=normalize(vec3((a-wv(p+vec2(e,0.)))/e*k*2.,1.,(a-wv(p+vec2(0.,e)))/e*k*2.));normal=normalize((viewMatrix*vec4(n,0.)).xyz);gPl=uRiver;}`)});const wm=riverM;
  for(const r of RIVERS){const P=[],ix=[];let k=0;for(let v=-R.LIM[r.k];v<=R.LIM[r.k];v+=14){for(const h of[-1,1]){const u=R.meander(r,v)+h*(R.halfW(r,v)+7)*1.3;P.push(r.x+r.tx*u-r.tz*v,r.y,r.z+r.tz*u+r.tx*v)}if(k)ix.push(k*2-2,k*2-1,k*2,k*2-1,k*2+1,k*2);k++}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setIndex(ix);const w=add(g,wm);wm.side=THREE.DoubleSide}}
 // stations on the left
 const lampPos=[],lampMat=glow(std({color:'#fff',emissive:'#ffc987',emissiveIntensity:0})),edge=std({color:'#d9a92b',roughness:.8}),post=rusty({color:'#6a2a24',roughness:.5,metalness:.35},.34,.7),wallS=std({map:T.wall(),color:'#f4ead2',roughness:.85},litWalls),wood=std({color:'#4b2f1e',roughness:.7}),paving=std({...cS,userData:{wet:1},color:'#c4b8a6',side:THREE.DoubleSide},s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ngPl=smoothstep(.6,.95,vNormalW);gPud=gPl*smoothstep(.50,.60,puddle(vFogW.xz*.9+50.));').replace('#include <common>','#include <common>\nvarying float vNormalW;');s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vNormalW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvNormalW=normal.y;')});
 STATIONS.forEach((t,ti)=>{const s=t.s,a=Math.max(4,s-96),b=s+96,add2=(g,m,c=true)=>add(g,m,c);
  add2(sweep([[-1.99,-1.4],[-1.99,.82],[-1.93,.86],[-8.6,.86],[-8.6,-1.6]].reverse(),a,b,3,3),paving);add2(sweep([[-2.82,.868],[-2.45,.868]],a,b,3),edge,false);add2(sweep([[-2.03,.866],[-1.95,.866]],a,b,3),std({color:'#e9e4d6'}),false);
  const c0=s-52,c1=s+52;add2(sweep([[-9.2,4.35],[-6.0,5.35],[-3.3,4.55],[-3.3,4.42],[-6.0,5.2],[-9.2,4.2],[-9.2,4.35]],c0,c1,3,3.2),tileM);
  const col=[],lm2=[];for(let q=c0+3;q<c1;q+=9.8){const g=merge([box(.22,4.3,.22,-6,3,0),bar(V(-6,3.9,0),V(-3.6,4.5,0),.05),bar(V(-6,3.9,0),V(-8.8,4.35,0),.05),box(.4,.3,.4,-6,1,0)]);frame(q,0,0,mtx);col.push(g.applyMatrix4(mtx));const l=box(.14,.06,1.3,-4.6,4.66,0);l.applyMatrix4(mtx);lm2.push(l);if((q-c0)%19<10)lampPos.push(V(-4.6,4.2,0).applyMatrix4(mtx));
   if((q-c0)%19<10){const be=merge([box(.5,.06,2,-7.4,1.32,0),box(.06,.5,2,-7.65,1.6,0),box(.4,.42,.08,-7.4,1.08,.8),box(.4,.42,.08,-7.4,1.08,-.8)]);frame(q+4.8,0,0,mtx);col.push(be.applyMatrix4(mtx))}}
  for(const q of[s-88,s-70,s+70,s+88]){if(q<6)continue;frame(q,-4.9,.86,mtx);col.push(merge([new THREE.CylinderGeometry(.05,.08,5.2,10).translate(0,2.6,0),bar(V(0,5.1,0),V(1.25,5.3,0),.03),box(.62,.09,.26,1.35,5.32,0)]).applyMatrix4(mtx));lm2.push(box(.5,.05,.2,1.35,5.255,0).applyMatrix4(mtx));lampPos.push(V(1.35,4.9,0).applyMatrix4(mtx))}
  add2(merge(col),post);add2(merge(lm2),lampMat,false);
  // building: two tiled wings and a porch
  frame(s-6,-16.5,.86,mtx);const mb=mtx.clone();const bl=(w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d);g.rotateY(Math.PI/2);return g.translate(x,y,z)};
  const w1=add2(merge([bl(13,3.8,8,0,1.9,-9.4),bl(13,3.8,8,0,1.9,9.4),bl(9,4.6,9,0,2.3,0)]),wallS);w1.applyMatrix4(mb);const pl=add2(merge([box(11,2.4,36,.5,-1.2,0)]),paving);pl.applyMatrix4(mb);
  const rf=(x,y,z,sx,sy,sz)=>{const g=roofG.clone().rotateY(Math.PI/2).translate(0,-2.75,0).scale(sx,sy,sz).translate(x,y,z);return g};const ro=add2(merge([rf(0,3.7,-9.4,1.1,1.25,1.2),rf(0,3.7,9.4,1.1,1.25,1.2),rf(0,4.5,0,1.22,1.5,.92)]),tileM);ro.applyMatrix4(mb);
  const po=[];for(let k=-16;k<=16;k+=4)po.push(new THREE.CylinderGeometry(.13,.15,3.4,10).translate(5.4,1.7,k));add2(merge(po),wood).applyMatrix4(mb);const vr=add2(merge([new THREE.BoxGeometry(2.4,.1,35).rotateZ(-.2).translate(5.0,3.5,0)]),tileM);vr.applyMatrix4(mb);
  // name boards face the approaching train
  const [cv,g]=canvas(1024,480);g.fillStyle='#f2c01d';g.fillRect(0,0,1024,480);g.strokeStyle='#111';g.lineWidth=10;g.strokeRect(16,16,992,448);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';const fit=(x,f,z,y)=>{do{g.font=`700 ${z}px ${f}`;z-=4}while(g.measureText(x).width>930);g.fillText(x,512,y)};
  fit(t.ml,'"Anek Malayalam","Noto Sans Malayalam",sans-serif',124,112);fit(t.hi,'"Anek Devanagari","Noto Sans Devanagari",sans-serif',112,248);fit(t.name.toUpperCase(),'"Anek Latin",Arial,sans-serif',118,382);
  const bm=std({map:tex(cv,{rep:0}),roughness:.55,emissive:'#fff',emissiveMap:tex(cv,{rep:0}),emissiveIntensity:.05});boards.push(bm);
  for(const q of[s-90,s+20]){frame(Math.max(6,q),-5.9,.86,mtx);const p=add2(merge([box(4.5,2.12,.12,0,2.5,-.07),box(.2,3.5,.2,-1.9,1.75,-.14),box(.2,3.5,.2,1.9,1.75,-.14)]),post);p.applyMatrix4(mtx);const f=add2(new THREE.PlaneGeometry(4.4,2.06).translate(0,2.5,.01),bm,false);f.applyMatrix4(mtx)}
 });
 const tileAt=(x,z)=>tiles.get(Math.floor(x/SZ)+','+Math.floor(z/SZ));
 return{rows,nearest:()=>last,lampPos,hooks,noReflect:[gravM,railTop,railSide,riverM],kit:{SP,tuft:tg,barkM:bark,mats:{frond:mF,tuft:mT}},heightAt(x,z){const t=tileAt(x,z);return t?t.userData.hAt(x,z):null},nearHome(x,z,r){const t=tileAt(x,z);return!!t&&t.userData.homes.some(h=>Math.hypot(h[0]-x,h[2]-z)<r)},lite,stream,sleepers,lampMat,boards,wallM,tiles,ready:(x,z)=>stream(x,z,1e9)}}
const boards=[];
