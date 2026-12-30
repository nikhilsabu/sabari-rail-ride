// Indian-style express: an electric box-cab locomotive and six long-distance coaches
// (two air-conditioned, four sleeper) in the ride's ivory, gold and maroon livery.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {U,std,M,glow,canvas,tex} from './mat.js';
import {Q} from './quality.js';
import {rail,cant,curv,basis,rng,clamp,STATIONS} from './route.js';
import {Dynamics} from './motion.js';
import {rusty,weather,bodyNormal,normalMap,glassMat,glassU} from './pbr.js';
const LC=23.5,LL=19.6,GAP=.62;                               // coach, locomotive, coupling gap
const CODES=['A1','B1','S1','S2','S3','S4'];
const CARS=[{L:LL,B:5.7,loco:1},...CODES.map((code,i)=>({L:LC,B:7.45,code,ac:i<2,last:i===5}))];
{let f=0;for(const c of CARS){c.c=f+c.L/2;f+=c.L+GAP}}
export const TRAIN=CARS.reduce((a,c)=>a+c.L+GAP,-GAP);
const IVORY='#efe7d3',GOLD='#c1913a',MAROON='#5c1720';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
const cyl=(r,l,x,y,z,ax='z',n=16)=>{const g=new THREE.CylinderGeometry(r,r,l,n);if(ax==='z')g.rotateX(Math.PI/2);if(ax==='x')g.rotateZ(Math.PI/2);return g.translate(x,y,z)};
const merge=a=>mergeGeometries(a.map(g=>{const q=g.index?g.toNonIndexed():g;return q}));
const bar=(a,b,r,n=8)=>{const d=V().subVectors(b,a),g=new THREE.CylinderGeometry(r,r,d.length(),n);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));const m=a.clone().add(b).multiplyScalar(.5);return g.translate(m.x,m.y,m.z)};
// half cross-section above rail level: near-vertical sides, tight cant rail, shallow arched roof
const HP=new THREE.CatmullRomCurve3([[1.56,1.04],[1.6,1.4],[1.62,1.9],[1.62,2.6],[1.6,3.1],[1.55,3.36],[1.38,3.6],[1.05,3.8],[.55,3.95],[0,4.0]].map(p=>V(p[0],p[1],0)),false,'centripetal').getSpacedPoints(24),K=24;
const vOf=y=>{if(y<=HP[0].y)return 0;for(let i=0;i<K;i++)if(y<=HP[i+1].y)return(i+(y-HP[i].y)/(HP[i+1].y-HP[i].y))/K;return 1};
const at=h=>{const v=vOf(h)*K,i=Math.min(K-1,v|0),t=v-i,a=HP[i],b=HP[i+1];return[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,b.y-a.y,a.x-b.x]};
const XS=.955;                                               // locomotive is slightly narrower
// cab ends rake backwards above the waist
const rake=(y,z,L)=>{const e=clamp((Math.abs(z)-(L/2-1.5))/1.5);return z-Math.sign(z)*e*Math.max(0,y-2.25)*.36};
function shell(L,loco){const pos=[],uv=[],ix=[],W=2*K+1,zs=[];const n=loco?40:16;for(let i=0;i<=n;i++)zs.push(-L/2+L*i/n);
 for(const z of zs){const e=loco?clamp((Math.abs(z)-(L/2-.5))/.5):0;for(let k=0;k<W;k++){const j=k<=K?k:2*K-k,p=HP[j],s=k<=K?-1:1;pos.push(s*p.x*(loco?XS:1)*(1-.07*e*e),p.y,loco?rake(p.y,z,L):z);uv.push((z+L/2)/L,j/K)}}
 for(let a=0;a<n;a++)for(let k=0;k<W-1;k++){const i=a*W+k;ix.push(i,i+1,i+W,i+1,i+W+1,i+W)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
// flat (or raked) end wall in the outline of the body; uv covers x -1.65..1.65, y 1..4.1
function endWall(L,dir,loco){const s=new THREE.Shape();const k=loco?XS*.93:1;s.moveTo(-HP[0].x*k,HP[0].y);for(let i=1;i<=K;i++)s.lineTo(-HP[i].x*k,HP[i].y);for(let i=K-1;i>=0;i--)s.lineTo(HP[i].x*k,HP[i].y);
 let g=new THREE.ShapeGeometry(s);if(loco){ // subdivide by rows so the rake bends cleanly
  const P=[],U=[],ix=[],R=26;for(let r=0;r<=R;r++){const y=HP[0].y+(HP[K].y-.004-HP[0].y)*r/R,w=at(y)[0]*k;for(let c=0;c<=8;c++)P.push(w*(c/4-1),y,0)}for(let r=0;r<R;r++)for(let c=0;c<8;c++){const i=r*9+c;ix.push(i,i+1,i+9,i+1,i+10,i+9)}g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(ix)}
 const p=g.attributes.position,u=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);u[i*2]=(x+1.65)/3.3;u[i*2+1]=(y-1)/3.1;const z=dir*(L/2);p.setXYZ(i,dir>0?x:-x,y,loco?rake(y,z,L)+dir*.004:z)}
 g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.deleteAttribute('normal');g.computeVertexNormals();return g}

// ---- painted skins
const SW=4096,SH=1024;
function skin(kind,seed){const loco=kind==='loco',ac=kind==='ac',L=loco?LL:LC,r=rng(seed),[c,g]=canvas(SW,SH),[o,m]=canvas(SW,SH),wins=[],doors=[];
 const X=z=>z/L*SW,yy=h=>(1-vOf(h))*SH;
 const band=(h1,h0,col,ro,me=0,x0=0,x1=SW)=>{const a=yy(h1),b=yy(h0);g.fillStyle=col;g.fillRect(x0,a,x1-x0,b-a);m.fillStyle=`rgb(255,${ro*255|0},${me*255|0})`;m.fillRect(x0,a,x1-x0,b-a)};
 band(4.1,1,IVORY,.34);band(4.1,3.5,'#85857f',.68);band(3.5,3.22,MAROON,.36);band(3.22,3.16,GOLD,.28,.8);band(1.84,1,MAROON,.36);band(1.92,1.84,GOLD,.28,.8);
 const win=(z,w,y0,y1,frame='#b9b6ad')=>{const x=X(z),a=yy(y1),b=yy(y0),q=X(.045);g.fillStyle=frame;g.beginPath();g.roundRect(x-q,a-14,X(w)+q*2,b-a+28,20);g.fill();m.fillStyle='rgb(120,110,190)';m.beginPath();m.roundRect(x-q,a-14,X(w)+q*2,b-a+28,20);m.fill();g.fillStyle='#0b1013';g.beginPath();g.roundRect(x,a,X(w),b-a,14);g.fill();wins.push({z,w,y0,y1})};
 if(!loco){doors.push(1.05,L-1.05);
  if(ac)for(let k=0;k<9;k++)win(3.05+k*1.98,1.42,2.03,2.86,'#14181a');
  else for(let k=0;k<10;k++)win(3.0+k*1.795,1.3,2.03,2.86);
  for(const z of[2.02,L-2.02-.42]){const x=X(z),a=yy(2.85),b=yy(2.42);g.fillStyle='#b9b6ad';g.fillRect(x-8,a-8,X(.42)+16,b-a+16);g.fillStyle='#8fa0a0';g.fillRect(x,a,X(.42),b-a);g.fillStyle='rgba(30,40,40,.35)';for(let i=0;i<5;i++)g.fillRect(x,a+(b-a)*i/5,X(.42),4);m.fillStyle='rgb(255,120,0)';m.fillRect(x,a,X(.42),b-a)}
  for(const d of doors){const x=X(d-.4),a=yy(3.12),b=yy(1.06),w=X(.8);g.fillStyle='#140a0c';g.fillRect(x-10,a-10,w+20,b-a+10);g.fillStyle='#6d1f2a';g.fillRect(x,a,w,b-a);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,a,14,b-a);g.fillRect(x,a,w,12);g.strokeStyle='rgba(20,6,8,.8)';g.lineWidth=4;g.strokeRect(x+w*.12,yy(1.92),w*.76,yy(1.14)-yy(1.92));win(d-.2,.4,2.18,2.78);g.fillStyle='#c9c5b8';g.fillRect(x+w*.8,yy(2.02),16,yy(1.92)-yy(2.02)+8)}
  g.strokeStyle='rgba(30,20,14,.4)';g.lineWidth=2;for(let z=2.75;z<L-2.5;z+=3.6){g.beginPath();g.moveTo(X(z),yy(1.94));g.lineTo(X(z),yy(1.05));g.stroke()}
 }else{ // cab side windows and doors, louvre banks, equipment doors
  for(const f of[0,1]){const q=z=>f?L-z:z,wz=(z,w)=>f?L-z-w:z;win(wz(1.02,.62),.62,2.32,2.98,'#1a1b1c');const d=q(2.35);doors.push(d);const x=X(d-.34),a=yy(3.08),b=yy(1.08),w=X(.68);g.strokeStyle='#1a0d0c';g.lineWidth=7;g.strokeRect(x,a,w,b-a);win(d-.2,.4,2.38,2.95,'#1a1b1c')}
  for(let k=0;k<6;k++){const z=4.1+k*1.95,x=X(z),w=X(1.55),a=yy(3.02),b=yy(2.12);g.fillStyle='#403d38';g.fillRect(x-8,a-8,w+16,b-a+16);for(let i=0;i<13;i++){const h=(b-a)/13,q=g.createLinearGradient(0,a+i*h,0,a+(i+1)*h);q.addColorStop(0,'#c9c2b0');q.addColorStop(.6,'#8a857a');q.addColorStop(1,'#1c1a18');g.fillStyle=q;g.fillRect(x,a+i*h,w,h)}m.fillStyle='rgb(90,150,60)';m.fillRect(x-8,a-8,w+16,b-a+16)}
  g.strokeStyle='rgba(20,8,8,.55)';g.lineWidth=3;for(let z=4;z<L-3;z+=1.95)g.strokeRect(X(z),yy(1.78),X(1.75),yy(1.14)-yy(1.78));
 }
 weather(g,m,SW,SH,yy,X,false,seed+90);
 const half=k=>{if(Q.skin===1)return k;const [d,e]=canvas(SW*Q.skin,SH*Q.skin);e.imageSmoothingQuality='high';e.drawImage(k,0,0,d.width,d.height);k.width=k.height=1;return d};
 return{wins,map:tex(half(c),{rep:0}),orm:tex(half(o),{rep:0,data:1}),normal:bodyNormal(yy,X,false,wins,loco?[]:doors,L)}}
// end walls: coach gangway end, last-vehicle end, locomotive cab
function endSkin(kind){const W=1024,H=960,[c,g]=canvas(W,H),[o,m]=canvas(W,H),[hc,h]=canvas(W,H),r=rng(77),x=a=>(a+1.65)/3.3*W,y=a=>(1-(a-1)/3.1)*H;
 const R=(x0,y1,x1,y0,col,ro=.4,me=0,hv)=>{for(const [k,f]of[[g,col],[m,`rgb(255,${ro*255|0},${me*255|0})`],[h,hv]])if(f){k.fillStyle=f;k.fillRect(x(x0),y(y1),x(x1)-x(x0),y(y0)-y(y1))}};
 h.fillStyle='#808080';h.fillRect(0,0,W,H);R(-1.65,4.1,1.65,1,MAROON,.42);
 if(kind==='cab'){R(-1.65,4.1,1.65,3.5,'#85857f',.65);R(-1.65,3.5,1.65,1.92,IVORY,.34);R(-1.65,1.92,1.65,1.82,GOLD,.28,.8);
  g.fillStyle=MAROON;g.beginPath();g.moveTo(x(-1.65),y(1.92));g.lineTo(x(-.5),y(1.92));g.lineTo(x(0),y(2.22));g.lineTo(x(.5),y(1.92));g.lineTo(x(1.65),y(1.92));g.lineTo(x(1.65),y(1));g.lineTo(x(-1.65),y(1));g.fill();g.strokeStyle=GOLD;g.lineWidth=20;g.beginPath();g.moveTo(x(-1.65),y(1.9));g.lineTo(x(-.5),y(1.9));g.lineTo(x(0),y(2.2));g.lineTo(x(.5),y(1.9));g.lineTo(x(1.65),y(1.9));g.stroke();
  for(const s of[-1,1]){const a=s<0?-1.3:.1,b=s<0?-.1:1.3;R(a-.05,3.2,b+.05,2.38,'#191a1b',.7,0,'#b0b0b0');R(a,3.15,b,2.43,'#0a0f12',.05,0,'#505050');g.strokeStyle='#070707';g.lineWidth=7;g.beginPath();g.moveTo(x((a+b)/2+s*.2),y(2.42));g.lineTo(x((a+b)/2-s*.25),y(3.0));g.stroke()}
  R(-.32,3.62,.32,3.3,'#2a2a2a',.6,0,'#c0c0c0')}
 else{for(let a=-1.55;a<1.6;a+=.155){if(Math.abs(a)<.62)continue;R(a,3.55,a+.05,1.2,'rgba(0,0,0,.16)',.45,0,'#b8b8b8')}R(-1.65,4.1,1.65,3.62,'#77766f',.7);R(-.55,3.22,.55,1.05,'#17181a',.8,0,'#404040');R(-.42,3.1,.42,1.1,'#5f6264',.55,.35,'#909090');R(-.22,2.85,.22,2.3,'#0c1114',.08,0,'#505050');
  if(kind==='last'){const cx=1.07,cy=2.42,q=.40;for(const [k,f]of[[g,'#f3c21c'],[m,'rgb(255,120,0)']]){k.strokeStyle=f;k.lineWidth=x(.105)-x(0);k.beginPath();k.moveTo(x(cx-q),y(cy-q*1.25));k.lineTo(x(cx+q),y(cy+q*1.25));k.moveTo(x(cx+q),y(cy-q*1.25));k.lineTo(x(cx-q),y(cy+q*1.25));k.stroke()}
   g.fillStyle='#f3c21c';g.fillRect(x(.78),y(1.72),x(1.36)-x(.78),y(1.34)-y(1.72));g.fillStyle='#111';g.font='700 100px "Anek Latin",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('LV',x(1.07),y(1.52))}}
 for(let k=0;k<130;k++){const l=30+r()*190,a=r()*W,b=r()*H,q=g.createLinearGradient(0,b,0,b+l);q.addColorStop(0,'rgba(48,32,20,0)');q.addColorStop(.15,`rgba(48,32,20,${.05+r()*.16})`);q.addColorStop(1,'rgba(48,32,20,0)');g.fillStyle=q;g.fillRect(a,b,2+r()*6,l)}{const q=g.createLinearGradient(0,y(1.9),0,H);q.addColorStop(0,'rgba(60,38,22,0)');q.addColorStop(1,'rgba(60,38,22,.5)');g.fillStyle=q;g.fillRect(0,y(1.9),W,H)}
 return std({userData:{wet:2},map:tex(c,{rep:0}),roughnessMap:tex(o,{rep:0,data:1}),metalnessMap:tex(o,{rep:0,data:1}),roughness:1,metalness:1,normalMap:normalMap(hc,1.6,false),side:THREE.DoubleSide})}

function panes(wins,seed,L,k=1){const P=[],Q=[],Uv=[],A=[],ix=[],r=rng(seed);
 for(const w of wins)for(const s of[-1,1]){const lit=r(),b=P.length/3,S=4;for(let j=0;j<=S;j++){const [x,y,nx,ny]=at(w.y0+(w.y1-w.y0)*j/S),l=Math.hypot(nx,ny);for(let q=0;q<2;q++){P.push(s*(x+nx/l*.006)*k,y,w.z+w.w*q-L/2);Q.push(s*nx/l,ny/l,0);Uv.push(q,j/S);A.push(w.w,w.y1-w.y0,w.z,lit)}if(j<S){const q=b+j*2;s>0?ix.push(q,q+2,q+1,q+1,q+2,q+3):ix.push(q,q+1,q+2,q+1,q+3,q+2)}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Q,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setAttribute('pane',new THREE.Float32BufferAttribute(A,4));g.setIndex(ix);return g}
function label(text,w,h,bg,fg,lines){const [c,g]=canvas(Math.round(w*400),Math.round(h*400));if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.strokeStyle=fg;g.lineWidth=5;g.strokeRect(7,7,c.width-14,c.height-14)}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const L=lines||[text];L.forEach((t,i)=>{let z=c.height/L.length*.72;do{g.font=`700 ${z}px "Anek Latin","Anek Malayalam","Noto Sans Malayalam",Arial,sans-serif`;z-=2}while(g.measureText(t).width>c.width*.92);g.fillText(t,c.width/2,c.height*(i+.54)/L.length)});return tex(c,{rep:0})}

// platform-side doors of a coach: where the painted door is, the shell opens and a real one swings in
const DZ=LC/2-1.05,DY0=1.10,DY1=3.10,DW=.80;
const doorway=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vDr;').replace('#include <begin_vertex>','#include <begin_vertex>\nvDr=position;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vDr;uniform float uDoor;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\n if(uDoor>0.&&vDr.x<0.&&abs(abs(vDr.z)-${DZ.toFixed(3)})<${(DW/2).toFixed(2)}&&vDr.y>${DY0.toFixed(2)}&&vDr.y<${DY1.toFixed(2)})discard;`)};
const inLamp=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.16,.15,.13),vec3(.62,.44,.24),uNight);')};
const tint=(g,col)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,c=new THREE.Color(col),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
// the lobby behind each door: walls, floor, the far door, and the way through to the seats
function lobby(){const A=[],p=(w,h,x,y,z,ry,rx,col)=>A.push(tint(new THREE.PlaneGeometry(w,h).rotateX(rx||0).rotateY(ry||0).translate(x,y,z),col));for(const e of[-1,1]){const z=e*DZ,W=1.72,H=2.12,cy=1.12+H/2;
  p(2.46,W,-.23,1.121,z,0,-Math.PI/2,'#4b4a47');p(2.46,W,-.23,1.12+H,z,0,Math.PI/2,'#d8d4c6');p(W,H,1.0,cy,z,-Math.PI/2,0,'#cfc8b4');p(.80,1.95,.985,2.1,z,-Math.PI/2,0,'#6d1f2a');p(.40,.58,.975,2.48,z,-Math.PI/2,0,'#27333a');
  const o=z+e*W/2*.985,i=z-e*W/2;p(2.46,H,-.23,cy,o,e>0?Math.PI:0,0,'#c4bca6');p(2.46,H,-.23,cy,i,e>0?0:Math.PI,0,'#a9845a');p(.72,1.95,-.1,2.1,i+e*.012,e>0?0:Math.PI,0,'#1d1a17');p(.5,.34,-.95,2.7,i+e*.014,e>0?0:Math.PI,0,'#e6e2d4');
  A.push(tint(new THREE.SphereGeometry(.09,10,6).translate(-.35,3.18,z),'#fff6dd'),tint(box(.10,.025,DW,-1.53,1.115,z),'#c9a13a'))}
 return mergeGeometries(A)}
const leaf=()=>mergeGeometries([tint(box(.045,DY1-DY0-.03,DW-.03,0,(DY0+DY1)/2,DW/2),'#6d1f2a'),tint(box(.055,.60,.42,0,2.48,DW/2),'#24313a'),tint(box(.065,.62,.03,0,2.48,DW/2-.22),'#b9b6ad'),tint(box(.065,.62,.03,0,2.48,DW/2+.22),'#b9b6ad'),tint(box(.12,.16,.035,-.02,1.95,DW-.10),'#c9c5b8'),tint(box(.052,.30,.60,0,1.36,DW/2),'#58171f')]);

export function buildTrain(scene){
 const lamps={win:[]};
 const paint=(t,fn)=>M(new THREE.MeshPhysicalMaterial({userData:{wet:2},map:t.map,roughnessMap:t.orm,metalnessMap:t.orm,roughness:1,metalness:1,clearcoat:.5,clearcoatRoughness:.16,clearcoatMap:t.orm,normalMap:t.normal,normalScale:new THREE.Vector2(.6,.6),side:THREE.DoubleSide}),fn);
 const sk={loco:skin('loco',21),ac:skin('ac',22),sl:skin('sl',23)},mt={loco:paint(sk.loco),ac:paint(sk.ac,doorway),sl:paint(sk.sl,doorway)},gc=shell(LC),gl=shell(LL,1),glass=glassMat();glass.side=THREE.DoubleSide;
 const pn={loco:panes(sk.loco.wins,4,LL,XS),ac:panes(sk.ac.wins,5,LC),sl:panes(sk.sl.wins,6,LC)};
 const eC=endSkin('coach'),eL=endSkin('last'),eB=endSkin('cab');
 const dark=rusty({color:'#2b2c2e',roughness:.60,metalness:.5},.36,1.9),grey=rusty({color:'#7d7d76',roughness:.6,metalness:.4},.32,.6),steel=rusty({color:'#827f79',roughness:.36,metalness:.95},.34,2.6),alu=std({color:'#c4c2ba',roughness:.36,metalness:.85}),yellow=rusty({color:'#d9a41c',roughness:.45,metalness:.2},.16,2),rub=std({color:'#101112',roughness:.95}),por=std({color:'#6b2a1b',roughness:.25});
 const head=glow(std({color:'#fff',emissive:'#fff0cf',emissiveIntensity:10})),tail=glow(std({color:'#200',emissive:'#ff0000',emissiveIntensity:.95})),chrome=std({color:'#d8d8d4',roughness:.12,metalness:1});
 const mirror=f=>[-1,1].flatMap(f);
 // ---- coach parts
 const under=(ac,last)=>{const E=LC/2;return merge([box(3.0,.2,LC-.1,0,1.0,0),box(.5,.14,LC-1,0,.93,0),
  ...mirror(s=>[box(.55,.55,2.6,s*1.1,.66,-1.9),box(.5,.5,1.3,s*1.12,.68,.55),box(.6,.42,1.0,s*1.05,.7,2.4),cyl(.24,2.3,s*.95,.62,3.9+0),...[-1,1].map(e=>box(.75,.62,1.0,s*.85,.62,e*(E-1.95)))]),   // battery boxes, air tanks, bio-toilet tanks
  ...(ac?[box(2.4,.62,2.0,0,.62,-4.2)]:[]),
  ...mirror(e=>mirror(s=>[0,1,2].map(k=>box(.34,.035,.82,s*(1.44+.03*k),.95-.27*k,e*(E-1.05)))).flat().concat(mirror(s=>[-1,1].map(q=>box(.05,.62,.04,s*1.5,.68,e*(E-1.05)+q*.41))).flat(),
   [...(last&&e>0?[box(.34,.3,.62,0,.98,e*(E+.12)),box(.44,.44,.2,0,.98,e*(E+.34))]:[]),...mirror(s=>[cyl(.035,.55,s*.36,.72,e*(E+.1),'y',8),cyl(.03,.5,s*.55,.75,e*(E+.1),'y',8)])]))])};
 const roof=ac=>{const a=[];if(ac)for(const e of[-1,1])a.push(box(2.0,.34,3.2,0,4.06,e*(LC/2-3)),box(1.7,.06,2.9,0,4.26,e*(LC/2-3)),...[-.7,.7].map(z=>cyl(.42,.05,0,4.31,e*(LC/2-3)+z,'y',24)));
  else for(let k=0;k<9;k++)for(const s of[-1,1])a.push(cyl(.15,.10,s*.72,3.95,-8.8+k*2.2,'y',14),cyl(.24,.05,s*.72,4.04,-8.8+k*2.2,'y',16));
  a.push(...mirror(s=>[bar(V(s*1.2,3.75,-LC/2+.2),V(s*1.2,3.75,LC/2-.2),.018,6)]));return merge(a)};
 const rails=merge(mirror(e=>mirror(s=>[-1,1].map(q=>bar(V(s*1.69,1.25,e*(LC/2-1.05)+q*.5),V(s*1.68,2.75,e*(LC/2-1.05)+q*.5),.02)).concat([-1,1].flatMap(q=>[1.25,2.75].map(y=>bar(V(s*1.58,y,e*(LC/2-1.05)+q*.5),V(s*1.7,y,e*(LC/2-1.05)+q*.5),.016))))).flat()));
 // sleeper-class window bars and part-lowered shutters
 const big=sk.sl.wins.filter(w=>w.w>1),r=rng(9);
 const bars=merge(big.flatMap(w=>mirror(s=>[...[0,1,2,3,4].map(k=>{const y=w.y0+.12+k*.148;return bar(V(s*(at(y)[0]+.022),y,w.z-LC/2),V(s*(at(y)[0]+.022),y,w.z+w.w-LC/2),.0095,6)}),box(.03,w.y1-w.y0,.055,s*1.632,(w.y0+w.y1)/2,w.z+w.w/2-LC/2)])));
 const shut=merge(big.flatMap(w=>mirror(s=>[0,1].flatMap(q=>{if(r()>.34)return[];const hgt=(w.y1-w.y0)*(r()<.4?.98:.5),z=w.z+w.w*(.25+q*.5)-LC/2,a=[];for(let y=0;y<hgt-.03;y+=.055)a.push(new THREE.BoxGeometry(.012,.052,w.w*.45).rotateZ(s*.35).translate(s*1.627,w.y1-.03-y,z));return a}))));
 // gangway bellows and end furniture
 const gang=e=>{const z=e*(LC/2),a=[];for(let k=0;k<4;k++){const w=k%2?.0:.05,d=z+e*(.04+k*.075);a.push(box(.16,2.2+w,.06,-.62-w/2,2.15,d),box(.16,2.2+w,.06,.62+w/2,2.15,d),box(1.4+w,.17,.06,0,3.3+w/2,d))}a.push(box(1.3,.05,.32,0,1.06,z+e*.16));return merge(a)};
 const ladder=(e,x)=>merge([bar(V(x-.17,1.1,e*(LC/2+.07)),V(x-.17,3.55,e*(LC/2+.07)),.016),bar(V(x+.17,1.1,e*(LC/2+.07)),V(x+.17,3.55,e*(LC/2+.07)),.016),...[...Array(9)].map((_,i)=>bar(V(x-.17,1.3+i*.27,e*(LC/2+.07)),V(x+.17,1.3+i*.27,e*(LC/2+.07)),.012))]);
 // ---- locomotive parts
 const E=LL/2;
 const locoUnder=merge([box(2.85,.26,LL-.2,0,.98,0),box(2.3,.7,3.6,0,.62,0),...mirror(s=>[box(.4,.55,2.2,s*1.28,.62,0),cyl(.2,2.6,s*1.2,.42,0)]),
  ...mirror(e=>[box(2.9,.55,.18,0,.86,e*E),...(e<0?[box(.36,.32,.6,0,.98,e*(E+.12)),box(.46,.46,.2,0,.98,e*(E+.42)),...mirror(s=>[cyl(.10,.5,s*.98,1.02,e*(E+.28)),cyl(.25,.06,s*.98,1.02,e*(E+.55),'z',24)])]:[]),
   ...(e>0?[]:[-1.1,-.73,-.37,0,.37,.73,1.1].map(x=>bar(V(x,.72,e*(E+.08)),V(x*.86,.2,e*(E+.42)),.035))),...(e>0?[]:[box(2.5,.09,.1,0,.2,e*(E+.42))]),...mirror(s=>[0,1].map(k=>box(.3,.04,.5,s*1.36,.75-.3*k,e*(E-2.35)))).flat()])]);
 const panto=(z,up)=>{const h=up?5.52:4.62,k=up?4.85:4.4;return merge([box(1.5,.08,1.7,0,4.24,z),bar(V(-.55,4.28,z+.7),V(-.12,k,z-.8),.045),bar(V(.55,4.28,z+.7),V(.12,k,z-.8),.045),bar(V(-.12,k,z-.8),V(-.5,h,z+(up?.25:.9)),.03),bar(V(.12,k,z-.8),V(.5,h,z+(up?.25:.9)),.03),box(1.7,.05,.1,0,h+.03,z+(up?.1:.75)),box(1.7,.05,.1,0,h+.03,z+(up?.4:1.05)),bar(V(-.85,h+.03,z+(up?.25:.9)),V(-1.05,h-.12,z+(up?.25:.9)),.025),bar(V(.85,h+.03,z+(up?.25:.9)),V(1.05,h-.12,z+(up?.25:.9)),.025)])};
 const locoRoof=merge([box(1.9,.22,3.0,0,4.02,0),box(1.5,.16,2.2,0,4.18,0),box(1.7,.16,1.5,0,4.0,3.0),box(1.7,.16,1.5,0,4.0,-3.0),bar(V(.55,4.42,-5.6),V(.55,4.42,5.6),.03),box(.6,.3,.5,-.5,4.2,2.3)]);
 const locoIns=merge([-6.2,6.2].flatMap(z=>[-.6,.6].flatMap(x=>[-.6,.6].flatMap(d=>[0,1,2].map(k=>cyl(.09-k*.012,.03,x,4.02+k*.055,z+d,'y',12))))).concat([-4.4,-1.6,1.6,4.4].flatMap(z=>[0,1,2,3].map(k=>cyl(.08,.03,.55,4.15+k*.06,z,'y',10)))));
 const yz=(y,e)=>rake(y,e*E,LL);
 const locoRails=merge(mirror(e=>mirror(s=>[-1,1].map(q=>bar(V(s*1.6,1.2,e*(E-2.35)+q*.43),V(s*1.6,2.7,e*(E-2.35)+q*.43),.02)).concat([bar(V(s*.35,2.12,yz(2.12,e)+e*.07),V(s*1.15,2.12,yz(2.12,e)+e*.07),.018)])).flat()));
 const lampsAt=(e,f)=>f(e);
 const headG=e=>merge([...[-.13,.13].map(x=>cyl(.105,.05,x,3.46,yz(3.46,e)+e*.05,'z',24)),...mirror(s=>[cyl(.085,.05,s*1.05,1.55,e*(E+.03),'z',20)])]),bez=e=>merge([...[-.13,.13].map(x=>new THREE.TorusGeometry(.115,.02,8,24).translate(x,3.46,yz(3.46,e)+e*.07)),...mirror(s=>[new THREE.TorusGeometry(.095,.018,8,24).translate(s*1.05,1.55,e*(E+.05)),new THREE.TorusGeometry(.075,.016,8,24).translate(s*.80,1.55,e*(E+.05))])]);
 // ---- assemble
 const first=STATIONS[0].name.toUpperCase(),lastS=STATIONS[13].name.toUpperCase(),board=M(new THREE.MeshStandardMaterial({map:label('',2.6,.36,'#f4c321','#111',[first+' – '+lastS,STATIONS[0].ml+' – '+STATIONS[13].ml]),roughness:.5}));
 const groups=CARS.map((C,i)=>{const g=new THREE.Group();g.matrixAutoUpdate=false;const add=(G,mm,cast=true)=>{const q=new THREE.Mesh(G,mm);q.castShadow=cast;q.receiveShadow=true;q.frustumCulled=false;g.add(q);return q};
  if(C.loco){add(gl,mt.loco);pn.loco.setAttribute('car',new THREE.BufferAttribute(new Float32Array(pn.loco.attributes.position.count),1));add(pn.loco,glass,false);for(const e of[-1,1])add(endWall(LL,e,1),eB);add(locoUnder,dark);add(locoRoof,grey);add(panto(-6.2,false),dark);add(panto(6.2,true),dark);add(locoIns,por);add(locoRails,alu);add(headG(-1),head,false);add(bez(-1),chrome);add(bez(1),chrome)}
  else{const k=C.ac?'ac':'sl';add(gc,mt[k]);{const q=pn[k].clone();q.setAttribute('car',new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(i),1));add(q,glass,false)};add(endWall(LC,-1),eC);add(endWall(LC,1),C.last?eL:eC);add(under(C.ac,C.last),dark);add(roof(C.ac),grey);add(rails,yellow);if(!C.ac){add(bars,alu,false);add(shut,alu,false)}
   if(i===1)add(gang(-1),rub);if(C.last)add(gang(1),rub);add(ladder(1,-1.28),alu);
   if(C.last){add(merge(mirror(s=>[cyl(.10,.07,s*1.3,3.18,LC/2+.04,'z',22)])),tail,false);add(merge(mirror(s=>[new THREE.TorusGeometry(.11,.02,8,24).translate(s*1.3,3.18,LC/2+.07)])),chrome);add(box(1.12,2.05,.05,0,2.1,LC/2+.2),grey);add(box(.4,.5,.02,0,2.55,LC/2+.235),glassFlat())}
   const code=M(new THREE.MeshStandardMaterial({map:label(C.code,.62,.36),transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2}));code.map=label(C.code,.62,.36,null,'#5c1720');
   for(const s of[-1,1]){const pl=(w,h,y,z,mm)=>{const [x,,nx,ny]=at(y);const G=new THREE.PlaneGeometry(w,h).rotateX(0).rotateY(s*Math.PI/2).translate(s*(x+.014),y,z);add(G,mm,false)};pl(.42,.25,2.62,s*-1*0-LC/2+1.76,code);pl(.42,.25,2.62,LC/2-1.76,code);pl(2.6,.30,1.66,0,board)}}
  scene.add(g);return g});
 function glassFlat(){return std({color:'#0b1114',roughness:.06})}
 // ---- running gear
 const spring=(x,y,z,h)=>[...Array(5)].map((_,k)=>new THREE.TorusGeometry(.085,.02,6,14).rotateX(Math.PI/2).translate(x,y-h/2+h*k/4,z));
 const bogC=merge([...mirror(s=>[box(.15,.24,3.5,s*1.02,.66,0),box(.19,.16,1.1,s*1.02,.56,0),...[-1,1].flatMap(e=>[box(.26,.34,.34,s*1.06,.46,e*1.28),...spring(s*1.06,.76,e*1.28-.0,.22)]),...spring(s*1.02,.79,.24,.18),...spring(s*1.02,.79,-.24,.18),box(.07,.42,.14,s*1.14,.62,.72),box(.07,.42,.14,s*1.14,.62,-.72),cyl(.05,.9,s*1.15,.80,.0)]),box(2,.2,.5,0,.68,0),box(1.7,.1,.1,0,.5,.62),box(1.7,.1,.1,0,.5,-.62)]);
 const bogL=merge([...mirror(s=>[box(.17,.30,4.7,s*1.05,.66,0),...[-1.85,0,1.85].flatMap(z=>[box(.28,.4,.4,s*1.1,.52,z),...spring(s*1.1,.76,z+.32,.12),...spring(s*1.1,.76,z-.32,.12)]),box(.08,.5,.16,s*1.2,.6,.95),box(.08,.5,.16,s*1.2,.6,-.95),box(.12,.2,.5,s*1.2,.73,1.4)]),box(2,.24,.7,0,.68,.92),box(2,.24,.7,0,.68,-.92)]);
 const wg=merge([...mirror(s=>[cyl(.45,.125,s*.806,0,0,'x',48),cyl(.478,.024,s*.744,0,0,'x',48),cyl(.17,.15,s*.83,0,0,'x',18),new THREE.TorusGeometry(.385,.028,8,40).rotateY(Math.PI/2).translate(s*.862,0,0)]),cyl(.08,1.5,0,0,0,'x',12),...[-.35,.35].map(x=>cyl(.32,.05,x,0,0,'x',28)),...[0,1,2,3].flatMap(k=>[-.875,.875].map(x=>cyl(.035,.05,x,.26*Math.cos(k*1.57),.26*Math.sin(k*1.57),'x',8)))]);
 // Every bogie and wheelset has a full model for close views and a plain one with the same outline. The plain one also
 // stands in for it in shadows and reflections, where the springs and bolts could never be seen.
 const bogC2=merge([...mirror(s=>[box(.17,.26,3.5,s*1.04,.65,0),...[-1,0,1].map(e=>box(.24,.42,.4,s*1.06,.60,e*1.24))]),box(2,.2,.5,0,.68,0)]),bogL2=merge([...mirror(s=>[box(.19,.32,4.7,s*1.07,.65,0),...[-1.85,0,1.85].map(z=>box(.28,.46,.7,s*1.1,.58,z))]),box(2,.24,2.2,0,.68,0)]),
  wg2=merge([...mirror(s=>[cyl(.45,.13,s*.806,0,0,'x',20),cyl(.478,.024,s*.744,0,0,'x',20)]),cyl(.08,1.5,0,0,0,'x',6)]);
 const gear=(G,G2,mm,n)=>{const src=new Float32Array(n*16),full=new THREE.InstancedMesh(G,mm,n),lo=new THREE.InstancedMesh(G2,mm,n);let far=0,near=0;for(const q of[full,lo]){q.receiveShadow=true;q.frustumCulled=false;q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(q)}
  full.userData.nr=true;lo.castShadow=true;full.onBeforeRender=()=>{full.count=near};lo.onBeforeRender=(r,sc,cam)=>{lo.count=cam.layers.mask&1?far:n};lo.onBeforeShadow=()=>{lo.count=n};
  return{full,lo,setMatrixAt(i,m){m.toArray(src,i*16)},sort(c,D){const F=full.instanceMatrix.array,L=lo.instanceMatrix.array,put=(A,j,i)=>{for(let t=0;t<16;t++)A[j*16+t]=src[i*16+t]};near=far=0;let b=n;for(let i=0;i<n;i++){const x=src[i*16+12]-c.x,y=src[i*16+13]-c.y,z=src[i*16+14]-c.z;if(x*x+y*y+z*z<D*D){put(F,near++,i);put(L,--b,i)}else put(L,far++,i)}full.instanceMatrix.needsUpdate=lo.instanceMatrix.needsUpdate=true}}};
 const nC=CARS.length-1,IC=gear(bogC,bogC2,dark,nC*2),IL=gear(bogL,bogL2,dark,2),IW=gear(wg,wg2,steel,nC*4+6);
// ---- couplers: each half pivots on its own vehicle and points at its partner; bellows are rigid hoops spread between the two ends
 const PIV=.95,YC=.98,half=PIV+GAP/2,cg=merge([box(.17,.17,half-.12,0,0,-(half-.12)/2),box(.30,.32,.24,.02,0,-half+.09),box(.12,.30,.17,-.12,0,-half-.06),cyl(.05,.36,-.1,0,-half-.05,'y',10),box(.42,.3,.12,0,0,-.55)]),
  IK=new THREE.InstancedMesh(cg,dark,12),NH=7,hg=merge([box(.15,2.22,.055,-.62,2.17,0),box(.15,2.22,.055,.62,2.17,0),box(1.39,.15,.055,0,3.32,0),box(1.39,.08,.055,0,1.08,0)]),IH=new THREE.InstancedMesh(hg,rub,NH*5);
 for(const q of[IK,IH]){q.castShadow=q.receiveShadow=true;q.frustumCulled=false;scene.add(q)}
 const doorM=std({vertexColors:true,roughness:.55},inLamp),lobbyG=lobby(),lobbies=CARS.map((C,i)=>{if(C.loco)return null;const q=new THREE.Mesh(lobbyG,doorM);q.frustumCulled=false;q.visible=false;q.receiveShadow=true;groups[i].add(q);return q}),leaves=new THREE.InstancedMesh(leaf(),doorM,nC*2);leaves.frustumCulled=false;leaves.visible=false;leaves.receiveShadow=true;scene.add(leaves);let doorAt=0;
 const a=V(0,0,0),b=V(0,0,0),m=new THREE.Matrix4(),rot=new THREE.Matrix4(),q=new THREE.Matrix4(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),qa=new THREE.Quaternion(),one=V(1,1,1),sc=V(1,1,1),p1=V(0,0,0),p2=V(0,0,0),dyn=new Dynamics(CARS),RW=.45,TAU=Math.PI*2,axleS=[];
 const spot=new THREE.SpotLight('#ffe9c4',0,260,.36,.7,1.4);spot.target=new THREE.Object3D();scene.add(spot,spot.target);
 const axles=CARS.flatMap(C=>[1,-1].flatMap(e=>(C.loco?[-1.85,0,1.85]:[-1.28,1.28]).map(w=>C.c-e*C.B-w)));
 eL.emissive.set('#fff');eL.emissiveMap=eL.map;eL.emissiveIntensity=0;lamps.end=eL;lamps.head=head;lamps.tail=tail;
return{cons:CARS,dyn,axles,axleS,solid:[...groups,IC.lo,IL.lo,IW.lo,IK,IH],glass:glassU,lamps,cars:groups,spot,wheels:IW,detail(eye,D){for(const q of[IC,IL,IW])q.sort(eye,D)},leaves,lobbies,
  // A second train from the same shapes: other paint, plain wheels, shut doors. It is placed by other.js
  twin(){const swap=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n{float k=smoothstep(.40,.24,diffuseColor.g/max(diffuseColor.r,.002));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.r*vec3(.17,.52,1.5),k);}')};
   const end=e=>{const c=e.clone();c.userData={...e.userData};c.emissiveIntensity=0;return M(c,swap)},map=new Map([[mt.loco,paint(sk.loco,swap)],[mt.ac,paint(sk.ac,swap)],[mt.sl,paint(sk.sl,swap)],[eC,end(eC)],[eL,end(eL)],[eB,end(eB)]]);
   const cars=groups.map(g=>{const G=new THREE.Group();G.name='other';G.matrixAutoUpdate=false;for(const c of g.children){const mm=c.material;if(mm===doorM||mm.transparent||Q.lite&&(mm===alu||mm===chrome))continue;const n=new THREE.Mesh(c.geometry,map.get(mm)||mm);n.castShadow=Q.lite?mm===mt.loco||mm===mt.ac||mm===mt.sl:c.castShadow;n.receiveShadow=true;n.userData.nr=Q.lite;G.add(n)}G.visible=false;scene.add(G);return G});
   const I=(g,mm,n)=>{const q=new THREE.InstancedMesh(g,mm,n);q.name='other';q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.frustumCulled=false;q.castShadow=!Q.lite;q.receiveShadow=true;q.userData.nr=Q.lite;q.visible=false;scene.add(q);return q};
   const C1=I(bogC2,dark,nC*2),L1=I(bogL2,dark,2),W1=I(wg2,steel,nC*4+6),K1=I(cg,dark,12),H1=I(hg,rub,NH*5),all=[...cars,C1,L1,W1,K1,H1];
   return{cars,show(v){if(all[0].visible!==v)for(const q of all)q.visible=v},
    place(o){let ic=0,il=0,iw=0,k=0,h=0;const sp=clamp(o.v/14);CARS.forEach((C,i)=>{const c=o.p+C.c,sway=e=>.012*sp*Math.sin((c+e*9)/6.3+i*1.7);
      o.at(c-C.B,.006*sp*Math.sin(c/3.1+i),a,sway(1));o.at(c+C.B,.006*sp*Math.sin(c/3.7+i*2),b,sway(-1));basis(a,b,m);m.setPosition((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);const g=cars[i];g.matrix.copy(m);g.matrixWorldNeedsUpdate=true;
      for(const e of[1,-1]){const z=c-e*C.B,W=C.loco?[1.85,0,-1.85]:[1.28,-1.28];o.at(z-W[0],0,a);o.at(z+W[0],0,b);basis(a,b,m);q.copy(m);m.setPosition(p1.addVectors(a,b).multiplyScalar(.5));C.loco?L1.setMatrixAt(il++,m):C1.setMatrixAt(ic++,m);for(const w of W){o.at(z-w,RW,a);m.copy(q).setPosition(a);m.multiply(rot.makeRotationX(((z-w)/RW)%TAU));W1.setMatrixAt(iw++,m)}}});
     for(let i=0;i<CARS.length-1;i++){const A=cars[i].matrix,D=cars[i+1].matrix;p1.set(0,YC,CARS[i].L/2-PIV).applyMatrix4(A);p2.set(0,YC,-CARS[i+1].L/2+PIV).applyMatrix4(D);basis(p2,p1,m).setPosition(p1);K1.setMatrixAt(k++,m);basis(p1,p2,m).setPosition(p2);K1.setMatrixAt(k++,m);
      if(i>0){q1.setFromRotationMatrix(A);q2.setFromRotationMatrix(D);p1.set(0,0,CARS[i].L/2+.03).applyMatrix4(A);p2.set(0,0,-CARS[i+1].L/2-.03).applyMatrix4(D);for(let j=0;j<NH;j++){const t=j/(NH-1),u=j%2?.955:1;qa.slerpQuaternions(q1,q2,t);a.lerpVectors(p1,p2,t);sc.set(u,1,1);m.compose(a,qa,sc);H1.setMatrixAt(h++,m)}}}
     for(const q of[C1,L1,W1,K1,H1])q.instanceMatrix.needsUpdate=true}}},
  // 0 shut, 1 open. `skip` is the coach the camera sits in, which has its own lobby
  doors(k,skip=-1){doorAt=k;U.uDoor.value=k;leaves.visible=k>0;lobbies.forEach((q,i)=>{if(q)q.visible=k>0&&i!==skip});if(!k)return;const e=k*k*(3-2*k)*1.42;let n=0;CARS.forEach((C,i)=>{if(C.loco)return;for(const s of[-1,1]){rot.makeRotationY(s>0?Math.PI-e:e).setPosition(-1.575,0,s*(DZ+DW/2));leaves.setMatrixAt(n++,m.multiplyMatrices(groups[i].matrix,rot))}});leaves.instanceMatrix.needsUpdate=true},
  // draws the train exactly where the simulation has put it
  update(s,jig){if(Math.abs(dyn.front-s)>.6)dyn.reset(s,dyn.v[0]);let ic=0,il=0,iw=0;
  CARS.forEach((C,i)=>{const c=dyn.x[i],B=dyn.body[i],sf=c+C.B,sr=c-C.B;
   // body: rigid, carried on the two bogie pivots, then bounced, rolled and swayed on its springs
   rail(sf,B.lat[0]*jig,B.y[0]*jig,a);rail(sr,B.lat[1]*jig,B.y[1]*jig,b);basis(a,b,m);m.setPosition((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);
   m.multiply(rot.makeRotationZ((cant(sf)+cant(sr))/2)).multiply(rot.makeTranslation(0,.62,0)).multiply(rot.makeRotationZ(B.roll*jig)).multiply(rot.makeTranslation(0,-.62,0));
   const g=groups[i];g.matrix.copy(m);g.matrixWorld.copy(m);g.matrixWorldNeedsUpdate=true;
   for(const e of[1,-1]){const z=c+e*C.B,W=C.loco?[1.85,0,-1.85]:[1.28,-1.28];
    // bogie: turned by the two outer axles, both of which sit on the rails
    rail(z+W[0],0,0,a);rail(z-W[0],0,0,b);basis(a,b,m).multiply(rot.makeRotationZ(cant(z)));q.copy(m);rail(z,0,0,p1);m.setPosition(C.loco?p1:p1.addVectors(a,b).multiplyScalar(.5));C.loco?IL.setMatrixAt(il++,m):IC.setMatrixAt(ic++,m);
    // wheelsets: centre one wheel radius above the rail, angle = distance rolled / radius, so they can neither float nor slide
    for(const w of W){const sw=z+w;rail(sw,0,RW,a);axleS[iw]=sw;m.copy(q).setPosition(a);m.multiply(rot.makeRotationX(-((sw/RW)%TAU)));IW.setMatrixAt(iw++,m)}}});
  // couplers and bellows between neighbours
  let k=0,h=0;for(let i=0;i<CARS.length-1;i++){const A=groups[i].matrix,D=groups[i+1].matrix;p1.set(0,YC,CARS[i].L/2-PIV).applyMatrix4(A);p2.set(0,YC,-CARS[i+1].L/2+PIV).applyMatrix4(D);
   basis(p2,p1,m).setPosition(p1);IK.setMatrixAt(k++,m);basis(p1,p2,m).setPosition(p2);IK.setMatrixAt(k++,m);
   if(i>0){q1.setFromRotationMatrix(A);q2.setFromRotationMatrix(D);p1.set(0,0,CARS[i].L/2+.03).applyMatrix4(A);p2.set(0,0,-CARS[i+1].L/2-.03).applyMatrix4(D);for(let j=0;j<NH;j++){const t=j/(NH-1);qa.slerpQuaternions(q1,q2,t);a.lerpVectors(p1,p2,t);const u=j%2?.955:1;sc.set(u,1,1);m.compose(a,qa,sc);IH.setMatrixAt(h++,m)}}}
  for(const o of[IK,IH])o.instanceMatrix.needsUpdate=true;
  spot.position.set(0,3.3,-LL/2-.7).applyMatrix4(groups[0].matrix);spot.target.position.set(0,.2,-LL/2-85).applyMatrix4(groups[0].matrix);s=dyn.front;rail(s+85,0,.4,p1);spot.target.position.lerp(p1,.35)}}}
