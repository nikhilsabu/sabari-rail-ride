// Shared materials, haze and procedurally painted textures.
import * as THREE from 'three';
import {rng,clamp,mix} from './route.js';
export const U={uDoor:{value:0},uT:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Color()},uHaze:{value:new THREE.Color()},uGlow:{value:new THREE.Color()},uDens:{value:.0006},uFogY:{value:0},uWet:{value:0},uWind:{value:1},
 uRain:{value:0},uNight:{value:0},uClear:{value:1},uSpeed:{value:0},uRiver:{value:0},uRefl:{value:null},uProbe:{value:null},uReflM:{value:new THREE.Matrix4()},uProbeM:{value:new THREE.Matrix4()},uPlane:{value:new THREE.Vector4(0,1,0,0)},uReflOn:{value:0},uProbeOn:{value:0},uReflLod:{value:0}};
// WETM: 0 damp surface, 1 ground that also shows the mirrored camera's image, 2 train panels and glass (side probe)
const WET=`uniform sampler2D uRefl,uProbe;uniform mat4 uReflM,uProbeM;uniform vec4 uPlane;uniform float uReflOn,uProbeOn,uRain,uRiver,uReflLod;
float gPud=0.,gPl=0.,gGl=0.;uniform float uNight;
float wH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float wN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wH(i),wH(i+vec2(1,0)),f.x),mix(wH(i+vec2(0,1)),wH(i+vec2(1,1)),f.x),f.y);}
float puddle(vec2 w){return wN(w*.17+3.)*.62+wN(w*.55)*.28+wN(w*1.9)*.10;}
vec2 rings(vec2 p){vec2 o=vec2(0.);for(int k=0;k<2;k++){vec2 c=floor(p),f=fract(p)-.5;float h=wH(c+float(k)*7.),t=fract(uT*(.8+h*.5)+h*9.);vec2 q=f-(vec2(wH(c+3.),wH(c+5.))-.5)*.5;float d=length(q);o+=q/(d+.02)*sin((d-t*.42)*46.)*smoothstep(.10,0.,abs(d-t*.42))*(1.-t);p=p*1.31+4.7;}return o;}
vec3 waterN(vec2 w,float dist){vec2 n=(vec2(wN(w*2.1+uT*.5),wN(w*2.1+9.-uT*.4))-.5)*.022;n+=rings(w*2.6)*.20*uRain*exp(-dist*.035);return normalize(vec3(n.x,1.,n.y));}
vec4 mirrorAt(vec3 P,vec3 n,float r){vec3 v=P-cameraPosition;float t=-(dot(uPlane.xyz,cameraPosition)+uPlane.w)/min(dot(uPlane.xyz,v),-1e-4);float D=length(v);vec4 q=uReflM*vec4(cameraPosition+v*min(t,40.),1.);vec2 u=q.xy/q.w+n.xz*vec2(-.10,.16)/(1.+D*.012);
 vec2 e=smoothstep(vec2(-.02),vec2(.03),u)*smoothstep(vec2(1.02),vec2(.97),u);float l=clamp((r-.055)*11.+uReflLod,0.,6.);vec2 s=vec2(.6,1.6)*exp2(l)/vec2(textureSize(uRefl,0));vec3 c=textureLod(uRefl,u,l).rgb*.4;c+=(textureLod(uRefl,u+s*vec2(.5,.8),l).rgb+textureLod(uRefl,u+s*vec2(-.6,.5),l).rgb+textureLod(uRefl,u+s*vec2(.4,-.8),l).rgb+textureLod(uRefl,u+s*vec2(-.5,-.6),l).rgb)*.15;return vec4(c,e.x*e.y*step(0.,t));}
vec4 probeAt(vec3 d,float r){vec4 q=uProbeM*vec4(d,0.);if(q.w<=.02)return vec4(0.);vec2 u=q.xy/q.w;vec2 e=smoothstep(vec2(0.),vec2(.10),u)*smoothstep(vec2(1.),vec2(.90),u);return vec4(textureLod(uProbe,clamp(u,0.,1.),clamp(r*8.,0.,5.)).rgb,e.x*e.y);}
`;
export const HAZE=`uniform vec3 uSun,uSunCol,uHaze,uGlow;uniform float uDens,uFogY,uWet,uT;
vec3 hazeCol(vec3 d){float c=max(dot(normalize(vec3(d.x,max(d.y,0.),d.z)),uSun),0.);return uHaze+uGlow*(pow(c,5.)*.55+pow(c,40.)*.5);}`;
const C=THREE.ShaderChunk;
C.fog_pars_vertex='varying vec3 vFogW;';
C.fog_vertex=`vec4 fw=vec4(transformed,1.);
#ifdef USE_INSTANCING
fw=instanceMatrix*fw;
#endif
vFogW=(modelMatrix*fw).xyz;`;
C.fog_pars_fragment='varying vec3 vFogW;uniform vec3 fogColor;'+HAZE+WET;
C.fog_fragment=`vec3 fv=vFogW-cameraPosition;float fd=length(fv);float hh=max(0.,(cameraPosition.y+vFogW.y)*.5-uFogY);
float ff=1.-exp(-fd*uDens*exp(-hh*.011));gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeCol(fv/fd),ff);
#ifdef GLOW
gGl=1.;
#endif
#ifdef OPAQUE
gl_FragColor.a=1.-clamp(gGl,0.,1.)*(1.-ff);
#endif`;
// lights out of range cost nothing
C.lights_fragment_begin=C.lights_fragment_begin.replace(/RE_Direct\( directLight, ([^;]+)\);/g,'if(directLight.visible){RE_Direct( directLight, $1);}');
C.lights_fragment_begin=C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );\n#ifdef TUNNEL\ndirectLight.color=vec3(0.);\n#endif');
const DAMP=`{float gWet=uWet;vec3 nW=inverseTransformDirection(normal,viewMatrix);
#if WETM==0||WETM==1
 float up=smoothstep(-.3,.7,nW.y);diffuseColor.rgb*=mix(1.,.70,gWet*(.35+.65*up)*(1.-metalnessFactor));roughnessFactor=mix(roughnessFactor,max(.10,roughnessFactor*.46),gWet*(.3+.7*up));
#endif
roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.70),uNight*(1.-metalnessFactor)*float(WETM<2));
#if WETM==1
 float pd=gPud*gWet;float D=distance(vFogW,cameraPosition);diffuseColor.rgb*=mix(1.,.42,pd);metalnessFactor*=1.-pd;roughnessFactor=mix(roughnessFactor,.03,smoothstep(.15,.75,pd));normal=normalize(mix(normal,(viewMatrix*vec4(waterN(vFogW.xz,D),0.)).xyz,smoothstep(.1,.7,pd)));
#endif
#if WETM==3
 diffuseColor.rgb*=mix(1.,.86,gWet);roughnessFactor=mix(roughnessFactor,.62,gWet);
#endif
#if WETM==2
 {vec2 w=vec2(dot(vFogW.xz,vec2(.7,.7)),vFogW.y);float D=distance(vFogW,cameraPosition),k=gWet*exp(-D*.045);vec2 c=vWetUv*vec2(26.,30.);float run=wN(vec2(c.x*1.6,c.y*.10-uT*(.12+.25*uRain)));vec2 bead=vec2(wN(c+.3)-wN(c-.3),wN(c.yx+7.3)-wN(c.yx+6.7))*smoothstep(.45,.7,wN(c*.6+4.));bead.x+=(run-.5)*.35;normal=normalize(normal+(viewMatrix*vec4(vec3(0.,bead.y,0.),0.)).xyz*.10*k+cross(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)*bead.x*.10*k);roughnessFactor=mix(roughnessFactor,roughnessFactor*.6,gWet);}
#endif
}
#include <lights_physical_fragment>
#if WETM==3
 material.specularF90*=.22;
#endif
#if WETM==2&&defined(USE_CLEARCOAT)
 material.clearcoat=mix(material.clearcoat,.72,uWet);material.clearcoatRoughness=mix(material.clearcoatRoughness,.055,uWet);clearcoatNormal=normalize(mix(clearcoatNormal,normal,uWet*.6));
#endif`;
const SPEC=`#include <lights_fragment_maps>
// a leaf or a puddle rim must not flash like a mirror under the moon
#if WETM==3
 reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(1.2,.035,uNight)));
#elif WETM==1
 reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(mix(3.,.14,uNight)));
#endif
#if WETM==3&&defined(RE_IndirectSpecular)
 radiance*=mix(1.,.45,uWet);
#endif
#if defined(RE_IndirectSpecular)
#if WETM==1
 radiance=min(radiance,vec3(mix(8.,.12,uNight)));
 {vec4 rf=mirrorAt(vFogW,inverseTransformDirection(normal,viewMatrix),material.roughness);radiance=mix(radiance,rf.rgb,rf.a*gPl*uReflOn);}
#elif WETM==2
 {vec4 rf=probeAt(inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix),material.roughness);radiance=mix(radiance,rf.rgb,rf.a*uProbeOn);
 #ifdef USE_CLEARCOAT
 rf=probeAt(inverseTransformDirection(reflect(-geometryViewDir,clearcoatNormal),viewMatrix),material.clearcoatRoughness);clearcoatRadiance=mix(clearcoatRadiance,rf.rgb,rf.a*uProbeOn);
 #endif
 }
#endif
#endif`;
const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=h*33^s.charCodeAt(i);return(h>>>0).toString(36)};
export function M(m,fn){const w=m.userData.wet||0,k='m'+(fn?hash(fn.toString()):0)+(m.userData.sk||'');if(m.isMeshStandardMaterial)m.defines.WETM=w;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);fn&&fn(s);if(!m.isMeshStandardMaterial)return;
 if(w===2){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWetUv;').replace('#include <begin_vertex>','#include <begin_vertex>\nvWetUv=vec2(position.z,position.y);');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWetUv;')}
 s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',DAMP).replace('#include <lights_fragment_maps>',SPEC)};m.customProgramCacheKey=()=>k;return m}
export const glow=m=>{m.defines={...(m.defines||{}),GLOW:1};return m};
export const litWalls=s=>{s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying float vHs;`).replace('#include <begin_vertex>',`#include <begin_vertex>
  #ifdef USE_INSTANCING
  vHs=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9,78.2)))*437.5);
  #else
  vHs=.1;
  #endif`);
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vHs;').replace('#include <emissivemap_fragment>',`{vec2 q=vec2(vMapUv.x*512.,(1.-vMapUv.y)*256.);float iy=step(99.,q.y)*step(q.y,167.);float a=step(49.,q.x)*step(q.x,113.),b=step(337.,q.x)*step(q.x,401.),c=step(441.,q.x)*step(q.x,473.);float on=(a*step(vHs,.62)+b*step(fract(vHs*7.),.5)+c*step(fract(vHs*13.),.4))*iy;float cur=.62+.38*sin(q.x*.55);totalEmissiveRadiance+=vec3(1.,.60,.26)*on*cur*uNight*1.15;gGl=max(gGl,on*uNight*.55);}`)};
export const std=(o,fn)=>M(new THREE.MeshStandardMaterial(o),fn);

const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
export const canvas=cv;
export function tex(c,o={}){const t=new THREE.CanvasTexture(c);t.colorSpace=o.data?THREE.NoColorSpace:THREE.SRGBColorSpace;if(o.rep!==0)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
// alpha textures: fill clear texels with leaf colour so edges never go dark
function leafTex(c,rgb){const g=c.getContext('2d'),w=c.width,h=c.height,d=g.getImageData(0,0,w,h).data,o=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((h-1-y)*w+x)*4,a=d[i+3];for(let k=0;k<3;k++)o[j+k]=a>8?d[i+k]:rgb[k];o[j+3]=a}
 const t=new THREE.DataTexture(o,w,h);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
const wrap=(w,h,x,y,r,f)=>{for(const a of[-w,0,w])for(const b of[-h,0,h])if(x+a>-r&&x+a<w+r&&y+b>-r&&y+b<h+r)f(x+a,y+b)};
const hsl=(h,s,l)=>`hsl(${h} ${s}% ${l}%)`;

export function grass(){const [c,g]=cv(1024,1024),r=rng(3);g.fillStyle='#2f3d17';g.fillRect(0,0,1024,1024);
 for(let k=0;k<30000;k++){const x=r()*1024,y=r()*1024,l=8+r()*22,a=r()*6.28,q=k/30000,h=r()<.12?48+r()*12:76+r()*26;
  g.strokeStyle=hsl(h,34+r()*24,11+q*22+r()*9);g.lineWidth=1+r()*1.8;
  wrap(1024,1024,x,y,30,(x,y)=>{g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.5,x+Math.cos(a+.5)*l,y+Math.sin(a+.5)*l);g.stroke()})}
 return tex(c)}
export function soil(){const [c,g]=cv(1024,1024),r=rng(4);g.fillStyle='#7d4a2c';g.fillRect(0,0,1024,1024);
 for(let k=0;k<900;k++){const R=20+r()*70;g.fillStyle=hsl(16+r()*10,40+r()*15,24+r()*20)+'';g.globalAlpha=.10;wrap(1024,1024,r()*1024,r()*1024,R,(x,y)=>{g.beginPath();g.ellipse(x,y,R,R*.7,r(),0,7);g.fill()})}
 for(let k=0;k<16000;k++){const R=.6+r()*r()*5,x=r()*1024,y=r()*1024,l=20+r()*32;g.globalAlpha=.8;wrap(1024,1024,x,y,8,(x,y)=>{g.fillStyle='rgba(30,12,5,.55)';g.beginPath();g.arc(x+R*.35,y+R*.45,R,0,7);g.fill();g.fillStyle=hsl(14+r()*12,32,l);g.beginPath();g.arc(x,y,R,0,7);g.fill()})}
 return tex(c)}
export function gravel(){const [c,g]=cv(1024,1024),r=rng(5),[b,q]=cv(1024,1024);g.fillStyle='#24211e';g.fillRect(0,0,1024,1024);q.fillStyle='#000';q.fillRect(0,0,1024,1024);
 for(let k=0;k<5200;k++){const R=9+r()*15,x=r()*1024,y=r()*1024,n=5+r()*3|0,a0=r()*7,j=[...Array(n)].map(()=>.7+r()*.45),l=26+r()*36,warm=r()<.3,q2=40+k/5200*160;
  wrap(1024,1024,x,y,28,(x,y)=>{for(const G of[g,q]){const path=(ox,oy,sc)=>{G.beginPath();j.forEach((m,i)=>{const a=a0+i/n*6.283;G.lineTo(x+ox+Math.cos(a)*R*m*sc,y+oy+Math.sin(a)*R*m*.8*sc)});G.closePath();G.fill()};
   if(G===g){G.fillStyle='rgba(10,8,6,.6)';path(2.5,3.5,1.06);G.fillStyle=hsl(warm?22:34,warm?22:7,l);path(0,0,1);G.fillStyle=hsl(34,8,l+9);path(-1.5,-2,.6)}
   else{G.fillStyle=`rgb(${q2},${q2},${q2})`;path(0,0,1);G.fillStyle=`rgb(${q2+35},${q2+35},${q2+35})`;path(-1.5,-2,.6)}}})}
 return[tex(c),b]}
export function concrete(base='#a9a498'){const [c,g]=cv(512,512),r=rng(6);g.fillStyle=base;g.fillRect(0,0,512,512);
 for(let k=0;k<500;k++){const R=10+r()*60;g.globalAlpha=.05;g.fillStyle=r()<.55?'#3c3a30':'#fff';wrap(512,512,r()*512,r()*512,R,(x,y)=>{g.beginPath();g.arc(x,y,R,0,7);g.fill()})}
 g.globalAlpha=.09;g.fillStyle='#2b2a22';for(let k=0;k<70;k++)g.fillRect(r()*512,0,1+r()*7,512);
 for(let k=0;k<5000;k++){g.globalAlpha=.25*r();g.fillStyle=r()<.5?'#222':'#fff';g.fillRect(r()*512,r()*512,1.4,1.4)}return tex(c)}
export function tiles(){const [c,g]=cv(512,512),r=rng(8);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const X=x*32,Y=y*32,l=24+r()*13;const q=g.createLinearGradient(X,0,X+32,0);q.addColorStop(0,hsl(13,46,l*.5));q.addColorStop(.45,hsl(14+r()*6,48,l+7));q.addColorStop(1,hsl(13,46,l*.6));g.fillStyle=q;g.fillRect(X,Y,32,32);g.fillStyle='rgba(15,6,3,.55)';g.fillRect(X,Y+27,32,5)}
 for(let k=0;k<240;k++){g.globalAlpha=.12;g.fillStyle=r()<.5?'#1d2411':'#170c08';g.beginPath();g.arc(r()*512,r()*512,8+r()*32,0,7);g.fill()}return tex(c)}
export function wall(){const [c,g]=cv(512,256),r=rng(9);g.fillStyle='#fff';g.fillRect(0,0,512,256);
 for(const x of[42,186,330,434]){if(x===186){g.fillStyle='#4a2d1a';g.fillRect(x,92,66,164);g.fillStyle='#6b4327';g.fillRect(x+7,100,24,150);g.fillRect(x+35,100,24,150)}else{const w=x>400?46:78;g.fillStyle='#51331f';g.fillRect(x,92,w,82);g.fillStyle='#1b2326';g.fillRect(x+6,98,w-12,70);g.fillStyle='#51331f';for(let i=1;i<3;i++)g.fillRect(x+i*w/3-2,98,4,70)}}
 const q=g.createLinearGradient(0,180,0,256);q.addColorStop(0,'rgba(110,60,34,0)');q.addColorStop(1,'rgba(110,60,34,.6)');g.fillStyle=q;g.fillRect(0,180,512,76);g.fillStyle='rgba(40,42,30,.05)';for(let k=0;k<60;k++)g.fillRect(r()*512,0,3+r()*12,256*r());return tex(c)}

export function leaves(seed,hue){const [c,g]=cv(512,512),r=rng(seed);
 g.strokeStyle='#3a3320';for(let k=0;k<9;k++){g.lineWidth=2.4;g.beginPath();g.moveTo(256,256);g.lineTo(256+(r()-.5)*380,256+(r()-.5)*380);g.stroke()}
 for(let k=0;k<330;k++){const q=k/330,a=r()*6.283,d=Math.sqrt(r())*212,x=256+Math.cos(a)*d,y=256+Math.sin(a)*d,l=24+r()*20,w=l*(.32+r()*.14),t=a+(r()-.5)*2;
  g.save();g.translate(x,y);g.rotate(t);g.fillStyle=hsl(hue+r()*22-8,36+r()*24,11+q*19+r()*9);g.beginPath();g.moveTo(-l*.6,0);g.quadraticCurveTo(0,-w,l*.6,0);g.quadraticCurveTo(0,w,-l*.6,0);g.fill();g.strokeStyle='rgba(205,220,140,.25)';g.lineWidth=1;g.beginPath();g.moveTo(-l*.6,0);g.lineTo(l*.6,0);g.stroke();g.restore()}
 return leafTex(c,[52,70,26])}
export function frond(){const [c,g]=cv(256,1024),r=rng(12);
 for(let y=1000;y>16;y-=5){const t=(1000-y)/1000,l=(26+100*Math.sin(Math.min(1,t*1.25+.12)*2.75))*(.9+r()*.15);for(const s of[-1,1]){const drop=-(26+70*t)+r()*12;
  g.fillStyle=hsl(t>.9?60:74+r()*16,40+r()*14,20+r()*15);g.beginPath();g.moveTo(128,y+4);g.quadraticCurveTo(128+s*l*.55,y+drop*.4-4,128+s*l,y+drop);g.quadraticCurveTo(128+s*l*.5,y+drop*.4+15,128,y-13);g.fill()}}
 g.strokeStyle='#8a8a3c';g.lineWidth=6;g.beginPath();g.moveTo(128,1024);g.lineTo(128,20);g.stroke();return leafTex(c,[84,102,38])}
export function blade(){const [c,g]=cv(256,1024),r=rng(15);const edge=(s,t)=>128+s*112*Math.pow(Math.sin(Math.min(1,t*.93+.07)*Math.PI),.55);
 for(let y=1000;y>14;y-=4){const t=(1000-y)/990,tear=r()<.05?.45+r()*.4:1;for(const s of[-1,1]){const x=128+(edge(s,t)-128)*tear;g.strokeStyle=hsl(82+r()*12,42+r()*10,24+r()*7+(s>0?4:0));g.lineWidth=6;g.beginPath();g.moveTo(128,y+10);g.quadraticCurveTo(128+(x-128)*.5,y+2,x,y-8);g.stroke()}}
 g.strokeStyle='#b9c46c';g.lineWidth=8;g.beginPath();g.moveTo(128,1024);g.lineTo(128,14);g.stroke();return leafTex(c,[78,108,36])}
export function tuft(){const [c,g]=cv(256,256),r=rng(13);for(let k=0;k<120;k++){const x=30+r()*196,l=70+r()*165,b=(r()-.5)*110,w=2+r()*3.4;const q=g.createLinearGradient(0,256,0,256-l);const h=r()<.2?52:74+r()*24;q.addColorStop(0,hsl(h,34,12));q.addColorStop(1,hsl(h,44,34+r()*12));g.fillStyle=q;g.beginPath();g.moveTo(x-w,256);g.quadraticCurveTo(x,256-l*.6,x+b,256-l);g.quadraticCurveTo(x+w*1.6,256-l*.5,x+w,256);g.fill()}return leafTex(c,[74,92,36])}

// foliage: sways, keeps its own normals, glows when the sun is behind it
export function foliage(map,o={}){const {sway=.012,...rest}=o;return std({userData:{wet:3,sk:'s'+sway},map,alphaTest:.3,alphaToCoverage:true,side:THREE.DoubleSide,roughness:.72,envMapIntensity:.55,...rest},s=>{
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT,uWind;')
  .replace('#include <begin_vertex>',`vec3 transformed=position;
  #ifdef USE_INSTANCING
  float ph=instanceMatrix[3][0]*.17+instanceMatrix[3][2]*.13;
  #else
  float ph=0.;
  #endif
  float sw=${sway.toFixed(4)}*uWind*position.y;transformed.x+=(sin(uT*1.2+ph)+.4*sin(uT*3.7+ph*3.+position.x*2.))*sw;transformed.z+=cos(uT*1.6+ph+position.x)*sw*.7;`);
 s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>','{float nd=distance(vFogW,cameraPosition);if(nd<2.4&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.75,2.4,nd))discard;}').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;float faceDirection=1.;')
  .replace('#include <opaque_fragment>',`vec3 vd=normalize(vFogW-cameraPosition);float bk=pow(max(dot(vd,uSun),0.),3.);
  outgoingLight+=diffuseColor.rgb*vec3(1.05,1.1,.45)*uSunCol*(bk*.15+.03);
  #include <opaque_fragment>`)})}
