// PBR map sets (colour, roughness/metalness, normal) painted at load, plus the carriage glass.
import * as THREE from 'three';
import {std,M,canvas as cv,tex} from './mat.js';
import {rng,clamp} from './route.js';
const data=c=>tex(c,{data:1}),hsl=(h,s,l,a=1)=>`hsl(${h} ${s}% ${l}% / ${a})`;
const tile=(w,h,x,y,r,f)=>{for(const a of[-w,0,w])for(const b of[-h,0,h])if(x+a>-r&&x+a<w+r&&y+b>-r&&y+b<h+r)f(x+a,y+b)};
// height canvas -> tangent-space normal map
export function normalMap(c,k,wrap=true){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,[o,g]=cv(w,h),im=g.createImageData(w,h),q=im.data;
 const X=wrap?x=>(x+w)%w:x=>clamp(x,0,w-1),Y=wrap?y=>(y+h)%h:y=>clamp(y,0,h-1);
 for(let y=0;y<h;y++){const u=Y(y-1)*w,v=Y(y+1)*w,r=y*w;for(let x=0;x<w;x++){const nx=(d[(r+X(x-1))*4]-d[(r+X(x+1))*4])/255*k,ny=(d[(v+x)*4]-d[(u+x)*4])/255*k,l=1/Math.sqrt(nx*nx+ny*ny+1),i=(r+x)*4;q[i]=(nx*l*.5+.5)*255;q[i+1]=(ny*l*.5+.5)*255;q[i+2]=(l*.5+.5)*255;q[i+3]=255}}
 g.putImageData(im,0,0);const t=tex(o,{data:1,rep:wrap?1:0});return t}
// the same in slices, for work done while the ride is running
export async function normalMapSlow(c,k,rest,wrap=true){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data,[o,g]=cv(w,h),im=g.createImageData(w,h),q=im.data;
 const X=wrap?x=>(x+w)%w:x=>clamp(x,0,w-1),Y=wrap?y=>(y+h)%h:y=>clamp(y,0,h-1);
 for(let y=0;y<h;y++){if(y%48===0)await rest();const u=Y(y-1)*w,v=Y(y+1)*w,r=y*w;for(let x=0;x<w;x++){const nx=(d[(r+X(x-1))*4]-d[(r+X(x+1))*4])/255*k,ny=(d[(v+x)*4]-d[(u+x)*4])/255*k,l=1/Math.sqrt(nx*nx+ny*ny+1),i=(r+x)*4;q[i]=(nx*l*.5+.5)*255;q[i+1]=(ny*l*.5+.5)*255;q[i+2]=(l*.5+.5)*255;q[i+3]=255}}
 g.putImageData(im,0,0);const t=tex(o,{data:1,rep:wrap?1:0});return t}
const set=(w,h)=>{const a=cv(w,h),b=cv(w,h),c=cv(w,h);return{C:a[0],c:a[1],R:b[0],r:b[1],H:c[0],h:c[1]}};
const orm=(ro,me=0)=>`rgb(255,${ro*255|0},${me*255|0})`;

// ---- rust: used triplanar on every bare-metal part. colour.a = how much rust shows
export function rustSet(){const W=512,s=set(W,W),r=rng(61),m=cv(W,W);
 s.c.fillStyle='#6b3a20';s.c.fillRect(0,0,W,W);s.r.fillStyle='#d8d8d8';s.r.fillRect(0,0,W,W);s.h.fillStyle='#777';s.h.fillRect(0,0,W,W);m[1].fillStyle='#000';m[1].fillRect(0,0,W,W);
 for(let k=0;k<2600;k++){const x=r()*W,y=r()*W,R=2+r()*r()*26,l=13+r()*24;tile(W,W,x,y,R,(x,y)=>{s.c.fillStyle=hsl(13+r()*15,45+r()*28,l,.35);s.c.beginPath();s.c.ellipse(x,y,R,R*(.5+r()*.5),r()*3,0,7);s.c.fill();const v=60+r()*150;s.h.fillStyle=`rgba(${v},${v},${v},.3)`;s.h.beginPath();s.h.arc(x,y,R*.7,0,7);s.h.fill()})}
 for(let k=0;k<9000;k++){const x=r()*W,y=r()*W,v=r()*255|0;s.h.fillStyle=`rgba(${v},${v},${v},.35)`;s.h.fillRect(x,y,1+r()*2,1+r()*2);s.c.fillStyle=hsl(12+r()*22,55,10+r()*36,.3);s.c.fillRect(x,y,1.5,1.5)}
 for(let k=0;k<150;k++){const x=r()*W,y=r()*W,R=10+r()*46;tile(W,W,x,y,R,(x,y)=>{const g=m[1].createRadialGradient(x,y,0,x,y,R);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');m[1].fillStyle=g;m[1].fillRect(x-R,y-R,R*2,R*2)})}
 for(let k=0;k<60;k++){const x=r()*W,y=r()*W,L=40+r()*150;const g=m[1].createLinearGradient(0,y,0,y+L);g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');m[1].fillStyle=g;m[1].fillRect(x,y,2+r()*7,L)}
 return{map:tex(s.C),mask:data(m[0]),normal:normalMap(s.H,2.6)}}
let RS;const rust=()=>RS||(RS=rustSet());
// painted or bare steel that rusts; amount 0..1, scale = texture repeats per metre
export function rusty(o,amount=.5,scale=.9,fn){const t=rust();return std(o,s=>{Object.assign(s.uniforms,{rC:{value:t.map},rM:{value:t.mask},rN:{value:t.normal},rA:{value:amount},rS:{value:scale}});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO,vOn;').replace('#include <begin_vertex>',`#include <begin_vertex>
  vO=position;vOn=normal;
  #ifdef USE_INSTANCING
  vO+=fract(instanceMatrix[3].xyz*.137)*3.;
  #endif`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vO,vOn;uniform sampler2D rC,rM,rN;uniform float rA,rS;float gRust;vec2 gUv;vec3 gA;
  vec2 pick(vec3 p,vec3 n){n=abs(n);return n.x>n.y&&n.x>n.z?p.zy:n.y>n.z?p.xz:p.xy;}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
  gUv=pick(vO,normalize(vOn))*rS;gA=abs(normalize(vOn));float mk=texture2D(rM,gUv*.6).r*.75+texture2D(rM,gUv*2.3).r*.35;gRust=smoothstep(1.-rA,1.25-rA,mk+rA*.12);
  diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*texture2D(rN,gUv).r),mix(vec3(dot(texture2D(rC,gUv).rgb,vec3(.33))),texture2D(rC,gUv).rgb,.72)*1.1,gRust*.9);`)
 .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness+.12*(texture2D(rM,gUv*1.7).r-.4),.93,gRust);')
 .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(metalness,.12,gRust);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec2 b=(texture2D(rN,gUv).xy*2.-1.)*(.18+.75*gRust);vec3 w=gA.x>gA.y&&gA.x>gA.z?vec3(0.,b.y,b.x):gA.y>gA.z?vec3(b.x,0.,b.y):vec3(b,0.);normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz);}`);fn&&fn(s)})}

// ---- weathered concrete sleeper, laid out along its length
export function sleeperMat(){const W=1024,H=256,s=set(W,H),r=rng(62),{c,h}=s,R=s.r;
 c.fillStyle='#a39b8c';c.fillRect(0,0,W,H);R.fillStyle=orm(.88);R.fillRect(0,0,W,H);h.fillStyle='#909090';h.fillRect(0,0,W,H);
 for(let k=0;k<700;k++){const x=r()*W,y=r()*H,q=6+r()*60;c.fillStyle=r()<.55?`rgba(58,46,34,${r()*.12})`:`rgba(226,218,200,${r()*.13})`;c.beginPath();c.ellipse(x,y,q,q*.45,0,0,7);c.fill()}
 for(let k=0;k<9000;k++){const x=r()*W,y=r()*H,z=.6+r()*1.8,v=r()<.6?50:200;c.fillStyle=`rgba(${v},${v-8},${v-20},${r()*.35})`;c.fillRect(x,y,z,z);h.fillStyle=`rgba(${v*.8},${v*.8},${v*.8},.5)`;h.fillRect(x,y,z,z)}
 for(const u of[.18,.82]){const x=u*W,g=c.createRadialGradient(x,H/2,10,x,H/2,150);g.addColorStop(0,'rgba(96,44,18,.85)');g.addColorStop(.45,'rgba(112,58,28,.5)');g.addColorStop(1,'rgba(112,58,28,0)');c.fillStyle=g;c.fillRect(x-150,0,300,H);for(let k=0;k<46;k++){c.fillStyle=`rgba(88,38,14,${.1+r()*.25})`;c.fillRect(x-60+r()*120,r()*H*.5,2+r()*6,H)}h.fillStyle='#b4b4b4';h.fillRect(x-62,0,124,H)}
 {const g=c.createLinearGradient(W*.3,0,W*.7,0);g.addColorStop(0,'rgba(24,20,16,0)');g.addColorStop(.5,'rgba(24,20,16,.55)');g.addColorStop(1,'rgba(24,20,16,0)');c.fillStyle=g;c.fillRect(0,0,W,H);const q=R.createLinearGradient(W*.3,0,W*.7,0);q.addColorStop(0,'rgba(255,110,0,0)');q.addColorStop(.5,'rgba(255,110,0,.55)');q.addColorStop(1,'rgba(255,110,0,0)');R.fillStyle=q;R.fillRect(0,0,W,H)}
 for(let k=0;k<11;k++){let x=r()*W,y=r()<.5?0:H;const d=y?-1:1;for(const g of[c,h]){g.strokeStyle=g===c?'rgba(30,24,18,.75)':'#151515';g.lineWidth=g===c?1.6:3}c.beginPath();h.beginPath();c.moveTo(x,y);h.moveTo(x,y);for(let t=0;t<9;t++){x+=(r()-.5)*26;y+=d*r()*22;c.lineTo(x,y);h.lineTo(x,y)}c.stroke();h.stroke()}
 for(let k=0;k<34;k++){const x=r()*W,y=r()<.5?r()*14:H-r()*14,q=5+r()*15;c.fillStyle='rgba(118,108,92,.9)';c.beginPath();c.ellipse(x,y,q,q*.6,r(),0,7);c.fill();h.fillStyle='#3a3a3a';h.beginPath();h.ellipse(x,y,q,q*.6,r(),0,7);h.fill()}
 for(let k=0;k<60;k++){c.fillStyle=`rgba(70,82,38,${r()*.22})`;c.beginPath();c.arc(r()*W,r()<.5?r()*30:H-r()*30,4+r()*18,0,7);c.fill()}
 return std({userData:{wet:1},map:tex(s.C),roughnessMap:data(s.R),roughness:1,normalMap:normalMap(s.H,3.4),normalScale:new THREE.Vector2(1.1,1.1)},s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  gPl=1.;gPud=smoothstep(.50,.62,puddle(vFogW.xz*2.2+31.)*.8+wN(vFogW.xz*7.)*.2)*.85;`)})}

// ---- gravel ballast: maps + rust dust by the rails and an oily centre
export function ballastMat(col,height){const c=height,W=c.width,[ro,g]=cv(W,W),r=rng(63);g.fillStyle=orm(.93);g.fillRect(0,0,W,W);for(let k=0;k<1500;k++){g.fillStyle=orm(.62+r()*.36);g.globalAlpha=.4;g.beginPath();g.arc(r()*W,r()*W,6+r()*20,0,7);g.fill()}
 return std({userData:{wet:1},map:col,roughnessMap:data(ro),roughness:1,normalMap:normalMap(c,3.2),normalScale:new THREE.Vector2(1.5,1.5),color:'#fff0dc',side:THREE.DoubleSide},s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  float lx=abs(vMapUv.y*1.7-4.035);float n1=texture2D(map,vMapUv*.13).r;float rd=smoothstep(.62,.08,abs(lx-.82))*(.55+n1);float oil=smoothstep(.55,.05,lx)*(.5+n1);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.62,.40)+vec3(.018,.006,.0),clamp(rd,0.,.85));diffuseColor.rgb*=1.-.5*clamp(oil,0.,1.);diffuseColor.rgb*=.72+n1*1.2;
  float lo=smoothstep(.62,.45,lx)+smoothstep(.95,1.15,lx)*smoothstep(1.85,1.6,lx);gPl=smoothstep(2.3,1.9,lx);gPud=lo*smoothstep(.50,.60,puddle(vFogW.xz*1.3+11.)-(dot(diffuseColor.rgb,vec3(.33))-.10)*.55);`)})}

// ---- rails: mirror-worn head, rusted web and foot
export function railMats(){const W=256,H=1024,r=rng(64),s=set(W,H);
 s.r.fillStyle=orm(.13,1);s.r.fillRect(0,0,W,H);s.c.fillStyle='#d6d5d1';s.c.fillRect(0,0,W,H);s.h.fillStyle='#808080';s.h.fillRect(0,0,W,H);
 // u runs along the rail, so scratches are horizontal in the canvas
 for(let k=0;k<1500;k++){const y=r()*H,l=30+r()*226,x=r()*W;s.r.fillStyle=orm(.08+r()*.32,1);s.r.globalAlpha=.5;s.r.fillRect(x,y,l,1+r()*2);const v=100+r()*60;s.h.fillStyle=`rgb(${v},${v},${v})`;s.h.fillRect(x,y,l,1);s.c.fillStyle=`rgba(${r()<.5?'255,255,255':'90,84,78'},.10)`;s.c.fillRect(x,y,l,1+r()*2)}
 for(const y of[0,H-150]){const g=s.c.createLinearGradient(0,y,0,y+150);const a=y?0:.75,b=y?.75:0;g.addColorStop(0,`rgba(92,50,28,${a})`);g.addColorStop(1,`rgba(92,50,28,${b})`);s.c.fillStyle=g;s.c.fillRect(0,y,W,150);const q=s.r.createLinearGradient(0,y,0,y+150);q.addColorStop(0,`rgba(255,200,120,${a})`);q.addColorStop(1,`rgba(255,200,120,${b})`);s.r.globalAlpha=1;s.r.fillStyle=q;s.r.fillRect(0,y,W,150)}
 const o=data(s.R),m=tex(s.C),n=normalMap(s.H,.7);for(const t of[o,m,n])t.repeat.set(1,1/.06);
 const t=rust();return{top:std({userData:{wet:1},map:m,roughnessMap:o,metalnessMap:o,normalMap:n,normalScale:new THREE.Vector2(.35,.35),roughness:1,metalness:1},s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ngPl=1.;')}),
  side:std({map:t.map,color:'#a8988c',normalMap:t.normal,normalScale:new THREE.Vector2(.9,.9),roughnessMap:t.mask,roughness:.95,metalness:.25,side:THREE.DoubleSide})}}

export function concreteSet(map,k=1.6){const c=map.image,[ro,g]=cv(512,512),r=rng(65);g.fillStyle=orm(.86);g.fillRect(0,0,512,512);for(let i=0;i<220;i++){g.globalAlpha=.3;g.fillStyle=orm(.6+r()*.4);g.beginPath();g.arc(r()*512,r()*512,8+r()*50,0,7);g.fill()}return{map,roughnessMap:data(ro),roughness:1,normalMap:normalMap(c,k)}}

// ---- grime over the finished livery. The paint, band and graphics underneath are untouched.
export function weather(g,m,W,H,yy,X,nose,seed){const r=rng(seed);
 const streak=(x,y,l,w,a,c='54,38,24')=>{const q=g.createLinearGradient(0,y,0,y+l);q.addColorStop(0,`rgba(${c},0)`);q.addColorStop(.12,`rgba(${c},${a*.5})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;for(let e=0;e<3;e++)g.fillRect(x+w*e*.17,y,w*(1-e*.34),l);const p=m.createLinearGradient(0,y,0,y+l);p.addColorStop(0,`rgba(90,190,0,${a})`);p.addColorStop(1,'rgba(90,190,0,0)');m.fillStyle=p;m.fillRect(x,y,w,l)};
 const y0=yy(1.45),y1=H;{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,'rgba(86,58,36,0)');const f=nose?.45:1;q.addColorStop(.6,`rgba(80,52,31,${.15*f})`);q.addColorStop(1,`rgba(62,40,24,${.5*f})`);g.fillStyle=q;g.fillRect(0,y0,W,y1-y0);const p=m.createLinearGradient(0,y0,0,y1);p.addColorStop(0,'rgba(70,200,0,0)');p.addColorStop(1,'rgba(40,215,0,.8)');m.fillStyle=p;m.fillRect(0,y0,W,y1-y0)}
 for(const c of[3.6,18.8])for(let k=0;k<1500;k++){const x=X(c)+(r()+r()+r()-1.5)*X(1.9),y=H-r()*r()*(H-yy(1.7)),R=.8+r()*r()*3.2;g.fillStyle=`rgba(58,36,20,${.06+r()*.2})`;g.beginPath();g.ellipse(x,y,R*1.8,R,0,0,7);g.fill();m.fillStyle=`rgba(50,215,0,${.1+r()*.2})`;m.fill&&(m.beginPath(),m.ellipse(x,y,R*1.8,R,0,0,7),m.fill())}
 for(let k=0;k<150;k++)streak(r()*W,yy(3.68)+r()*8,40+r()*190,2+r()*7,.05+r()*.13);
 for(let k=0;k<110;k++)streak(X(nose?7:1)+r()*(W-X(nose?8:2)),yy(1.72),30+r()*110,2+r()*6,.06+r()*.14);
 {const so=(q,a,b)=>{const t=q.createLinearGradient(0,0,0,yy(3.62));t.addColorStop(0,a);t.addColorStop(.7,a);t.addColorStop(1,b);if(!nose)return t;const n=q.createLinearGradient(X(5),0,X(9.5),0);n.addColorStop(0,b);n.addColorStop(1,a);return n};g.fillStyle=so(g,'rgba(38,30,24,.32)','rgba(38,30,24,0)');g.fillRect(X(nose?5:0),0,W,yy(nose?3.74:3.62));for(let k=0;k<260;k++){g.fillStyle=`rgba(24,20,17,${r()*.13})`;g.beginPath();g.ellipse(X(nose?9:0)+r()*W,r()*yy(3.7),12+r()*60,4+r()*14,0,0,7);g.fill()}m.fillStyle=so(m,'rgba(30,215,0,.6)','rgba(30,215,0,0)');m.fillRect(X(nose?5:0),0,W,yy(nose?3.74:3.62))}
 if(nose)for(let k=0;k<420;k++){const x=r()*r()*X(4),y=H*(.25+r()*.7),R=.8+r()*2.6;g.fillStyle=`rgba(52,42,28,${.15+r()*.3})`;g.beginPath();g.arc(x,y,R,0,7);g.fill()}}
// seams, rivets, recessed glazing and the slight oil-canning of sheet metal
export function bodyNormal(yy,X,nose,wins,doors,L){const W=2048,H=512,[c,g]=cv(W,H),r=rng(66),x=z=>X(z)/2,y=h=>yy(h)/2;g.fillStyle='#909090';g.fillRect(0,0,W,H);
 for(let k=0;k<90;k++){const X0=r()*W,Y0=r()*H,R=50+r()*110,v=r()<.5?255:0,q=g.createRadialGradient(X0,Y0,0,X0,Y0,R);q.addColorStop(0,`rgba(${v},${v},${v},.07)`);q.addColorStop(1,`rgba(${v},${v},${v},0)`);g.fillStyle=q;g.fillRect(X0-R,Y0-R,R*2,R*2)}
 g.fillStyle='#4a4a4a';for(let z=nose?7:3.6;z<L;z+=3.6){g.fillRect(x(z)-1,y(1.68),2,H);g.fillRect(x(z)-1,y(3.9),2,y(2.9)-y(3.9))}g.fillRect(x(nose?6:0),y(1.03),W,2);g.fillRect(x(nose?6:0),y(3.7),W,2);
 g.fillStyle='#c4c4c4';for(let z=nose?7.1:.3;z<L;z+=.22){g.fillRect(x(z),y(.92),2,2);g.fillRect(x(z),y(3.62),2,2)}
 for(let z=nose?7.5:.6;z<L-.5;z+=.55){g.fillStyle='#c8c8c8';g.fillRect(x(z),0,3,y(3.74))}
 for(const w of wins){g.fillStyle='#b8b8b8';g.beginPath();g.roundRect(x(w.z)-3,y(w.y1)-3,x(w.w)+6,y(w.y0)-y(w.y1)+6,12);g.fill();g.fillStyle='#5a5a5a';g.beginPath();g.roundRect(x(w.z),y(w.y1),x(w.w),y(w.y0)-y(w.y1),10);g.fill()}
 for(const d of doors){g.strokeStyle='#303030';g.lineWidth=3;g.strokeRect(x(d-.62),y(3.02),x(1.24),y(.72)-y(3.02));g.beginPath();g.moveTo(x(d),y(3.02));g.lineTo(x(d),y(.72));g.stroke();g.fillStyle='#e8e8e8';g.fillRect(x(d+.62)+5,y(2),4,y(1.35)-y(2))}
 return normalMap(c,1.5,false)}

// ---- carriage glass: MeshPhysicalMaterial over a ray-traced saloon with seats, passengers and light strips
export const glassU={value:.05};
// 7 vehicles x 80 seats: shirt colour of whoever sits there, alpha 0 when empty
export const seatT=new THREE.DataTexture(new Uint8Array(80*7*4),80,7,THREE.RGBAFormat);seatT.needsUpdate=true;
export function glassMat(){return M(new THREE.MeshPhysicalMaterial({userData:{wet:2},color:'#04070a',roughness:.045,metalness:0,ior:1.52,reflectivity:.62,clearcoat:1,clearcoatRoughness:.02,specularIntensity:1,specularColor:'#e8fbff'}),s=>{s.uniforms.uIn=glassU;s.uniforms.tSeat={value:seatT};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 pane;attribute float car;flat varying int vCar;varying vec4 vPane;varying vec2 vW;varying vec3 vL,vE;varying mat3 modelW3;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPane=pane;vCar=int(car+.5);vW=uv;modelW3=mat3(modelMatrix);vL=position;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  varying vec4 vPane;varying vec2 vW;varying vec3 vL,vE;varying mat3 modelW3;uniform float uIn,uDoor;flat varying int vCar;uniform sampler2D tSeat;
  float h1(float n){return fract(sin(n*91.7)*4375.85);}
  uniform float uSpeed;
  float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}`)
 .replace('#include <fog_pars_fragment>',`#include <fog_pars_fragment>
  // rain on glass: beads that sit still, and drops that run back along the pane leaving trails. xy = lens slope, z = cover
  vec3 beads(vec2 p,float sz,float amt,float sd){vec2 g=p/sz,id=floor(g),f=fract(g)-.5;float n=wH(id+sd),m=wH(id+sd+17.);vec2 c=(vec2(m,fract(m*57.))-.5)*.5;float life=fract(n*9.+uT*.035*(.4+m));float r=(.16+.24*n)*step(1.-amt,m)*smoothstep(0.,.12,life)*smoothstep(1.,.75,life);vec2 d=(f-c)*vec2(1.,.86);float l=length(d);float k=smoothstep(r,r*.55,l)*step(.001,r);return vec3(d/max(r,.01)*k,k);}
  vec3 runs(vec2 p,float sz,float amt,float sd){float lean=clamp(uSpeed/30.,0.,1.)*1.5;p.x+=p.y*lean;float col=floor(p.x/sz),h=wH(vec2(col,sd));if(h>amt)return vec3(0.);float fx=fract(p.x/sz)-.5+(wN(vec2(p.y*9.,col))-.5)*.5;float L0=.42,y=p.y+uT*(.10+.16*h)*(1.+lean*.8)+h*7.,cy=fract(y/L0),r=.20;vec2 d=vec2(fx,(cy-.12)*L0/sz);float hd=smoothstep(r,r*.5,length(d*vec2(1.,.75)));float tr=smoothstep(.11,.03,abs(fx))*smoothstep(.10,.16,cy)*smoothstep(.95,.3,cy);return vec3(d/r*hd+vec2(fx*5.*tr,0.),max(hd,tr*.55));}`)
 .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
  vec2 hs2=vPane.xy*.5;vec2 pp=(vW-.5)*vPane.xy;float sd=rbox(pp,hs2,.11);if(sd>0.||uDoor>0.&&vL.x<0.&&abs(abs(vL.z)-10.7)<.42)discard;`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  {vec2 wp=vW*vPane.xy+vPane.zz*vec2(1.,.37);float dn=distance(vL,vE),fine=smoothstep(26.,7.,dn);vec3 dr=vec3(0.);float am=uWet*mix(.30,1.,uRain);
  dr+=beads(wp,.062,am*.55,1.)*smoothstep(60.,22.,dn);dr+=beads(wp+3.1,.030,am*.72,5.)*fine;dr+=beads(wp+7.7,.017,am*.6,9.)*smoothstep(14.,5.,dn);dr+=runs(wp,.075,am*.55,3.)*smoothstep(55.,20.,dn);dr=clamp(dr,vec3(-1.),vec3(1.));
  vec3 gx=vec3(0.,0.,1.),gy=vec3(0.,1.,0.);vec3 d=normalize(normalize(vL-vE)-(gx*dr.x+gy*dr.y)*.85),p=vL;
  normal=normalize(normal+(viewMatrix*vec4((modelW3*(gx*dr.x+gy*dr.y)),0.)).xyz*.75);
  #ifdef USE_CLEARCOAT
  clearcoatNormal=normal;
  #endif
  float sx=sign(p.x);vec3 day=uHaze*.55+uSunCol*.02;vec3 lamp=mix(vec3(1.,.82,.58),vec3(1.,.70,.38),uNight)*uIn;
  float tx=(-sx*1.42-p.x)/d.x,ty=((d.y>0.?3.32:1.3)-p.y)/d.y;tx=tx<0.?1e3:tx;ty=ty<0.?1e3:ty;
  float t=min(tx,ty);vec3 q=p+d*t;vec3 c;
  if(tx<ty){float b=step(2.02,q.y)*step(q.y,2.86)*step(.11,fract(q.z/1.8));c=mix(vec3(.50,.44,.35)*(day*.5+lamp*.8),day*1.5,b);}
  else if(d.y>0.){float st=smoothstep(.10,.07,abs(abs(q.x)-.55));c=vec3(.62,.6,.55)*(day*.45+lamp*.8)+st*(lamp*5.+day*.25);}
  else c=vec3(.16,.10,.08)*(day*.5+lamp*.6);
  // the same twenty rows as inside, with whoever really sits there
  float dz=d.z>0.?1.:-1.;float k0=dz>0.?ceil((p.z+8.62)/.8975):floor((p.z+8.62)/.8975);
  for(int i=0;i<4;i++){float k=k0+dz*float(i);float ts=(k*.8975-8.62-p.z)/d.z;if(k<0.||k>19.||vCar<1)continue;if(ts<0.||ts>=t)continue;vec3 s=p+d*ts;float ax=abs(s.x);if(ax>1.49||ax<.36)continue;float seat=floor((ax-.36)/.565);float cx=.36+(seat+.5)*.565;vec2 l=vec2(ax-cx,s.y);
   vec4 who=texelFetch(tSeat,ivec2(int(k)*4+(s.x<0.?1-int(seat):2+int(seat)),vCar),0);float back=rbox(l-vec2(0.,1.84),vec2(.275,.52),.06);float head=length((l-vec2(0.,2.48))*vec2(1.,.80))-.115;float bod=rbox(l-vec2(0.,2.05),vec2(.22,.30),.16);bool pas=who.a>.1;
   if(back<0.){c=vec3(.12,.25,.35)*(day*.55+lamp*(.35+.5*smoothstep(1.3,2.4,s.y)))*(1.+back*1.2);t=ts;}
   else if(pas&&head<0.){c=(l.y>2.54?mix(vec3(.45),vec3(.05,.04,.035),step(.7,who.a)):vec3(.42,.26,.17))*(day*.8+lamp*.7);t=ts;}
   else if(pas&&bod<0.){c=who.rgb*who.rgb*(day*.5+lamp*.6);t=ts;}}
  c*=exp(-t*.10);
  float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),4.);c*=vec3(.62,.72,.70)*(1.-fr*.9);
  float gasket=smoothstep(-.035,-.02,sd);c*=1.-gasket;c*=mix(1.,.72+.9*smoothstep(-.2,.9,-dr.y),dr.z)*(1.-am*.10);totalEmissiveRadiance+=c;gGl=uNight*(1.-gasket)*smoothstep(.12,.75,dot(c,vec3(.3,.59,.11)))*.75;
  float dust=smoothstep(-.16,0.,sd)*.35+smoothstep(.35,0.,vW.y)*.22;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.15,.10),dust*(1.-gasket)*.55);diffuseColor.rgb*=1.-gasket*.8;roughnessFactor=mix(roughnessFactor,.7,max(gasket,dust*.35));}`)})}
