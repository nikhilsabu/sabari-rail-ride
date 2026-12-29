// Monsoon air: raymarched fog and lamp beams, fog pushed aside by the train, lit rain and splashes.
import * as THREE from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {U} from './mat.js';
import * as R from './route.js';
import {X,Y,Z,TX,TZ,N,DS,at,place,clamp,rng} from './route.js';
import {TRAIN} from './train.js';
import {Q} from './quality.js';
export const NP=8;                                               // small lamps that light the air: 4 station, 2 tail, 2 signal
const arr=()=>[...Array(NP)].map(()=>new THREE.Vector4());
// one set of light values shared by fog, rain, splashes and wheel spray
export const L={hP:{value:new THREE.Vector3()},hD:{value:new THREE.Vector3(0,0,1)},hI:{value:0},pP:{value:arr()},pC:{value:arr()},uGust:{value:new THREE.Vector3()},uVel:{value:new THREE.Vector3()}};
export const LIT=`uniform vec3 hP,hD;uniform float hI;uniform vec4 pP[${NP}],pC[${NP}];
const vec3 HC=vec3(1.,.90,.72);
float headAt(vec3 p){vec3 v=p-hP;float d=length(v);float c=dot(v/d,hD);return hI*pow(smoothstep(.945,.9985,c),1.35)/(pow(max(d,1.5),1.35)+2.)*smoothstep(300.,120.,d);}
float lampAt(int i,vec3 p){vec3 v=p-pP[i].xyz;float d2=dot(v,v);float c=-v.y*inversesqrt(d2+1e-4);return pP[i].w*mix(1.,smoothstep(.30,.72,c),pC[i].w)/(d2+.35)*smoothstep(26.,12.,sqrt(d2));}
vec3 litAt(vec3 p){vec3 c=HC*headAt(p);for(int i=0;i<${NP};i++)if(pP[i].w>0.)c+=pC[i].rgb*lampAt(i,p);return c;}`;

// ---- top-down map of the line near the train: r = signed distance from track, g = distance along it, b = ground level, a = known
function trackMap(renderer){const S=6,n=400,D=new Float32Array(n*n*4),M=new Float32Array(n*n),t=new THREE.DataTexture(D,n,n,THREE.RGBAFormat,THREE.FloatType),lin=renderer.extensions.has('OES_texture_float_linear')?THREE.LinearFilter:THREE.NearestFilter,box=new THREE.Vector4(),r=Math.ceil(90/S);t.minFilter=t.magFilter=lin;let at0=-1e9;
 R.moved.push(()=>{at0=-1e9});
 return{t,box,update(s){if(Math.abs(s-at0)<420)return;at0=s;const c=clamp(Math.round(s/DS),0,N-1),a=X[c]-n*S/2,b=Z[c]-n*S/2;box.set(a,b,1/(n*S),1/(n*S));D.fill(0);M.fill(1e9);
  for(let i=Math.max(0,c-440);i<Math.min(N,c+440);i+=2){const u=(X[i]-a)/S|0,v=(Z[i]-b)/S|0;for(let y=Math.max(0,v-r);y<=Math.min(n-1,v+r);y++)for(let x=Math.max(0,u-r);x<=Math.min(n-1,u+r);x++){const px=a+(x+.5)*S-X[i],pz=b+(y+.5)*S-Z[i],e=px*px+pz*pz,k=y*n+x;if(e<M[k]&&e<8100){M[k]=e;const f=clamp((90-Math.sqrt(e))/25);D[k*4]=(-px*TZ[i]+pz*TX[i]);D[k*4+1]=i*DS+px*TX[i]+pz*TZ[i];D[k*4+2]=(Y[i]-1.15)*f;D[k*4+3]=f}}}t.needsUpdate=true}}}
function noise3(){const n=32,r=rng(303),d=new Uint8Array(n*n*n);for(let i=0;i<d.length;i++)d[i]=r()*255;const t=new THREE.Data3DTexture(d,n,n,n);t.format=THREE.RedFormat;t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t}

const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class AirPass extends Pass{constructor(renderer,camera,head,src,small){super();this.src=src;this.active=true;this.camera=camera;this.head=head;this.small=small;this.scale=Q.air;const tm=this.map=trackMap(renderer);
  this.rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
  this.u={...L,uT:U.uT,uHaze:U.uHaze,uSun:U.uSun,uSunCol:U.uSunCol,tDepth:{value:null},iP:{value:new THREE.Matrix4()},iV:{value:new THREE.Matrix4()},cam:{value:new THREE.Vector3()},tTrk:{value:tm.t},box:{value:tm.box},tN:{value:noise3()},uS:{value:0},uSpd:{value:0},uGy:{value:0},uMist:{value:0},uFog:{value:0},uAmb:{value:1},tSh:{value:null},mSh:{value:new THREE.Matrix4()},uSh:{value:0}};
  this.q=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:this.u,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:`
#include <packing>
varying vec2 u;uniform sampler2D tDepth,tTrk,tSh;uniform highp sampler3D tN;uniform mat4 iP,iV,mSh;uniform vec3 cam,uHaze,uSun,uSunCol,uGust;uniform vec4 box;uniform float uT,uS,uSpd,uGy,uMist,uFog,uAmb,uSh;
${LIT}
float n3(vec3 p){return texture(tN,p/32.).r;}
// how thick the air is at p: rain haze + a ground layer that drifts, parts for the train and rolls up behind it
float dens(vec3 p){vec4 k=texture2D(tTrk,(p.xz-box.xy)*box.zw);float g=k.b+(1.-k.a)*uGy,y=p.y-g;
 vec3 w=p-uGust*uT*.32;float push=0.,wake=0.,clear=0.;
 if(k.a>.6){float al=uS-k.g,d=abs(k.r),sp=clamp(uSpd/24.,0.,1.3);float on=smoothstep(-9.,1.,al)*smoothstep(${TRAIN.toFixed(1)}+1.,${TRAIN.toFixed(1)}-3.,al);float age=max(al-${TRAIN.toFixed(1)},0.)/max(uSpd,4.);float bow=smoothstep(-16.,-2.,al)*smoothstep(5.,-1.,al);
  clear=on*smoothstep(4.6,1.7,d)*smoothstep(7.,4.,y);
  push=(on+bow*.8)*sp*smoothstep(2.,4.4,d)*smoothstep(11.,5.2,d);
  wake=step(${TRAIN.toFixed(1)},al)*exp(-age*.42)*sp*smoothstep(8.5+age*2.,2.,d);
  float sw=(push+wake)*2.6;w.xz+=vec2(n3(vec3(p.xz*.55,uT*.9)),n3(vec3(p.zx*.55+9.,uT*.8)))*sw-sw*.5;w.y-=sw*.8;}
 float a=n3(w*.17)*.62+n3(w*.43+5.)*.38;float h=1.25+2.1*n3(vec3(w.xz*.035,uT*.02))+push*1.5+wake*2.4;
 float layer=exp(-max(y,0.)/h)*smoothstep(.30,.74,a+push*.22+wake*.22)*(1.+push*1.1+wake*.9);
 float veil=uMist*(.55+.9*n3(w*.045+vec3(0.,uT*.03,0.)))*exp(-max(y-6.,0.)*.018);
 return (uFog*layer+veil)*(1.-clear);}
float hg(float c,float g){return (1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5));}
float shade(vec3 p){if(uSh<.5)return 1.;vec4 s=mSh*vec4(p,1.);s.xyz/=s.w;if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;return step(s.z-.0009,unpackRGBAToDepth(texture2D(tSh,s.xy)));}
void main(){float z=texture2D(tDepth,u).x;vec4 v=iP*vec4(u*2.-1.,z*2.-1.,1.);v.xyz/=v.w;float dist=length(v.xyz);vec3 rd=normalize((iV*vec4(v.xyz,0.)).xyz);float far=min(dist,260.);if(z>=1.)far=260.;
 float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float T=1.;vec3 S=vec3(0.);float cm=max(dot(rd,uSun),0.);vec3 amb=uAmb*(uHaze*1.05+uSunCol*(.012+.05*pow(cm,8.)));
 // 1. fog along the whole view ray, denser sampling close by
 const int NF=${small?12:20};float prev=0.;float opt[NF];
 for(int i=0;i<NF;i++){float a=(float(i)+1.)/float(NF),t=far*a*a,m=mix(prev,t,j),dt=t-prev;prev=t;float d=dens(cam+rd*m);float e=exp(-d*dt);S+=T*(1.-e)*amb;T*=e;opt[i]=T;}
 #define TR(t) opt[int(clamp(sqrt(clamp((t)/far,0.,1.))*float(NF)-.5,0.,float(NF-1)))]
 // 2. headlamp: march only the stretch of the ray that lies inside the cone
 if(hI>0.){vec3 co=cam-hP;float c2=.945*.945,dv=dot(rd,hD),dc=dot(co,hD),A=dv*dv-c2,B=2.*(dv*dc-dot(rd,co)*c2),C=dc*dc-dot(co,co)*c2,q=B*B-4.*A*C;float t0=0.,t1=0.;
  if(q>0.&&abs(A)>1e-5){q=sqrt(q);float a=(-B-q)/(2.*A),b=(-B+q)/(2.*A);float lo=min(a,b),hi=max(a,b);vec3 m;
   #define IN(t) (dot(normalize(co+rd*(t)),hD)>.945)
   if(hi>0.&&IN((max(lo,0.)+hi)*.5)){t0=max(lo,0.);t1=hi;}else if(IN(hi+20.)&&hi+20.>0.){t0=max(hi,0.);t1=t0+170.;}else if(lo>0.&&IN(lo*.5)){t1=lo;}}
  t1=min(t1,far);if(t1>t0){t1=min(t1,t0+190.);const int NH=${small?10:18};float w=(t1-t0)/float(NH);for(int i=0;i<NH;i++){float t=t0+(float(i)+j)*w;vec3 p=cam+rd*t;float l=headAt(p);if(l<1e-4)continue;vec3 ld=normalize(p-hP);float ph=mix(.0796,hg(dot(ld,-rd),.45),.6);S+=HC*l*ph*shade(p)*(dens(p)*.55+.0012)*w*TR(t)*smoothstep(0.,9.,length(p-hP)+2.)*.22;}}}
 // 3. station, tail and signal lamps: samples gathered where the ray passes closest to each lamp
 for(int i=0;i<${NP};i++){if(pP[i].w<=0.)continue;vec3 lp=pP[i].xyz-cam;float tc=dot(lp,rd),D=sqrt(max(dot(lp,lp)-tc*tc,.02));if(D>14.||tc<-14.)continue;float ta=atan((max(tc-14.,0.)-tc)/D),tb=atan((min(tc+14.,far)-tc)/D);if(tb<=ta)continue;const int NL=${small?4:7};
  for(int k=0;k<NL;k++){float an=mix(ta,tb,(float(k)+j)/float(NL)),t=tc+D*tan(an);vec3 p=cam+rd*t;float pdf=D/((tb-ta)*(D*D+(t-tc)*(t-tc)));S+=pC[i].rgb*lampAt(i,p)*(dens(p)+.006)*.0796*1.5*TR(t)/(pdf*float(NL));}}
 gl_FragColor=vec4(min(S,vec3(12.)),T);}`}));
  this.cu={tDiffuse:{value:null},tDepth:{value:null},tV:{value:this.rt.texture},px:{value:new THREE.Vector2()},nf:{value:new THREE.Vector2()},on:{value:1}};
  this.c=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:this.cu,depthTest:false,depthWrite:false,vertexShader:VS,fragmentShader:`varying vec2 u;uniform sampler2D tDiffuse,tDepth,tV;uniform vec2 px,nf;uniform float on;
float ld(vec2 p){float z=texture2D(tDepth,p).x;return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
void main(){if(on<.5){gl_FragColor=texture2D(tDiffuse,u);return;}float z=ld(u);vec4 s=vec4(0.);float w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 o=u+vec2(x,y)*px;float k=exp(-float(x*x+y*y)*.28)/(1e-3+abs(ld(o)-z)/(z*.06+.12)+.12);s+=texture2D(tV,o)*k;w+=k;}s/=w;
 vec4 c=texture2D(tDiffuse,u);gl_FragColor=vec4(c.rgb*s.a+s.rgb,1.-clamp(1.-c.a,0.,1.)*s.a);}`}))}
 setSize(w,h){const a=Math.max(8,w*this.scale|0),b=Math.max(8,h*this.scale|0);this.rt.setSize(a,b);this.cu.px.value.set(1/a,1/b)}
 render(r,write){const read=this.src,u=this.u,c=this.camera;if(!this.active){this.cu.tDiffuse.value=read.texture;this.cu.on.value=0;r.setRenderTarget(write);this.c.render(r);return}this.cu.on.value=1;u.tDepth.value=this.cu.tDepth.value=read.depthTexture;this.cu.tDiffuse.value=read.texture;this.cu.nf.value.set(c.near,c.far);u.iP.value.copy(c.projectionMatrixInverse);u.iV.value.copy(c.matrixWorld);u.cam.value.copy(c.position);
  const sh=this.head.castShadow&&this.head.shadow.map;u.uSh.value=sh&&L.hI.value>0?1:0;u.tSh.value=sh?sh.texture:null;u.mSh.value.copy(this.head.shadow.matrix);
  r.setRenderTarget(this.rt);this.q.render(r);r.setRenderTarget(this.renderToScreen?null:write);this.c.render(r);if(this.fx){D.tDepth.value=read.depthTexture;D.res.value.set(write.width,write.height);const k=r.autoClear;r.autoClear=false;r.render(this.fx,c);r.autoClear=k}}}

// ---- rain: wind-driven streaks around the camera, in the headlamp beam and under the station lamps, all lit
export const IN={uCar:{value:new THREE.Matrix4()},uIn:{value:0}};           // the coach the camera sits in: no rain in there
export const D={tDepth:{value:null},res:{value:new THREE.Vector2(1,1)}};const ZT='uniform sampler2D tDepth;uniform vec2 res;';
export function buildRain(fx,small){const scene=fx;const G=[8500,4200,800,small?0:800].map(n=>Math.round(n*Q.rain)),T=G.reduce((a,b)=>a+b),r=rng(5),A=new Float32Array(T*4),B=new Float32Array(T*2);let i=0;G.forEach((n,g)=>{for(let k=0;k<n;k++,i++){A.set([r(),r(),r(),g],i*4);B.set([r(),r()],i*2)}});
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('a',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('b',new THREE.InstancedBufferAttribute(B,2));g.instanceCount=T;
 const u={...IN,...D,...L,uT:U.uT,uHaze:U.uHaze,uSunCol:U.uSunCol,uNight:U.uNight,cC:{value:[0,1,2,3].map(()=>new THREE.Vector3())},cS:{value:[new THREE.Vector3(38,24,38),new THREE.Vector3(66,20,66),new THREE.Vector3(15,8,15),new THREE.Vector3(15,8,15)]},uPx:{value:.001},uK:{value:1},drift:{value:new THREE.Vector3()}};
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,uniforms:u,vertexShader:`attribute vec4 a;attribute vec2 b;uniform mat4 uCar;uniform float uIn;uniform vec3 cC[4],cS[4],uGust,uVel,drift,uHaze,uSunCol;uniform float uT,uPx,uK,uNight;varying float al,x;varying vec3 col;${LIT}
void main(){int k=int(a.w+.5);vec3 S=cS[k],C=cC[k];float sp=8.6+3.2*b.x;vec3 fall=vec3(0.,-sp,0.)+uGust*(.85+.3*b.y);vec3 p=a.xyz*S+vec3(drift.x*(.85+.3*b.y),-sp*uT,drift.z*(.85+.3*b.y));p=mod(p-C+S*.5,S)-S*.5+C;
 vec3 rel=fall-(k==0?uVel:vec3(0.));float D=distance(p,cameraPosition);vec3 ax=rel*.024;vec3 vd=normalize(p-cameraPosition),sd=normalize(cross(ax,vd)+1e-5);float w0=.0016+.0012*b.y,w=max(w0,D*uPx*.75);vec3 q=p+ax*position.y+sd*position.x*w;
 vec3 l=litAt(p);float edge=1.;vec3 e=abs(p-C)/(S*.5);edge=1.-smoothstep(.78,1.,max(e.x,e.z));col=uHaze*mix(2.0,4.2,uNight)+uSunCol*.10+l*.55;x=position.x;
 al=uK*edge*clamp(w0/w*1.9,.05,1.)*(k==0?smoothstep(.5,2.2,D)*mix(.95,.9,uNight):.6)*smoothstep(0.,.15,position.y+.02)*(1.-position.y*.55);if(k>0)al*=smoothstep(.03,.4,l.r+l.g+l.b)*smoothstep(120.,38.,D)*clamp(w0/w*3.,.0,1.);if(uIn>.5){vec3 q1=(uCar*vec4(p,1.)).xyz;if(abs(q1.x)<1.95&&abs(q1.z)<12.&&q1.y<4.3)al=0.;}gl_Position=al<.002?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(q,1.);}`,
 fragmentShader:ZT+`varying float al,x;varying vec3 col;void main(){if(gl_FragCoord.z>texture2D(tDepth,gl_FragCoord.xy/res).x)discard;gl_FragColor=vec4(clamp(col,0.,2.5),clamp(al*(1.-x*x),0.,1.));}`});
 const rain=new THREE.Mesh(g,m);rain.frustumCulled=false;rain.renderOrder=7;rain.userData.nr=true;scene.add(rain);
 // splashes: ballast, cess, platform-side ground and the coach roofs
 const NS=Math.round(1700*Q.rain),s=new THREE.InstancedBufferGeometry(),E=new Float32Array(NS*4);for(let k=0;k<NS;k++)E.set([r(),r(),r(),r()<.34?1:0],k*4);s.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));s.setIndex([0,1,2,0,2,3]);s.setAttribute('a',new THREE.InstancedBufferAttribute(E,4));s.instanceCount=NS;
 const su={...D,...L,uT:U.uT,uHaze:U.uHaze,uSunCol:U.uSunCol,o:{value:new THREE.Vector3()},f:{value:new THREE.Vector3()},ro:{value:new THREE.Vector3()},rf:{value:new THREE.Vector3()},uPx:u.uPx};
 const sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:su,vertexShader:`attribute vec4 a;uniform vec3 o,f,ro,rf,uHaze,uSunCol;uniform float uT,uPx;varying vec2 q;varying float k,fd;varying vec3 col;${LIT}
float h(float n){return fract(sin(n*127.1)*43758.5);}
void main(){float P=.26+.12*a.x,c=floor(uT/P+a.z*17.);k=fract(uT/P+a.z*17.);float r1=h(c+a.x*91.),r2=h(c*1.7+a.y*57.);vec3 F=a.w>.5?rf:f,O=a.w>.5?ro:o;vec3 rt=normalize(vec3(-F.z,0.,F.x));vec3 p;
 if(a.w>.5){float x=(r1*2.-1.)*1.45;p=O+F*(r2*46.)+rt*x;p.y+=3.99-.17*x*x;}else{float x=(r1*2.-1.)*9.,ax=abs(x);p=O+F*(r2*34.-4.)+rt*x;p.y+=ax<2.?-.22:ax<3.6?mix(-.24,-1.2,(ax-2.)/1.6):-1.13;}
 float D=distance(p,cameraPosition),R=max((.028+.05*a.x)*(.35+k),D*uPx*1.3);vec4 v=viewMatrix*vec4(p,1.);v.xy+=vec2(position.x*R,position.y*R*1.25);q=position.xy;col=uHaze*2.6+uSunCol*.05+litAt(p)*.5;fd=smoothstep(44.,18.,D);gl_Position=fd<=0.?vec4(2.,2.,2.,1.):projectionMatrix*v;}`,
 fragmentShader:ZT+`varying vec2 q;varying float k,fd;varying vec3 col;void main(){if(gl_FragCoord.z>texture2D(tDepth,gl_FragCoord.xy/res).x+2e-6)discard;float d=length(vec2(q.x,q.y*.9)),r=.25+.65*k;float ring=smoothstep(.20,.0,abs(d-r))*(.45+.55*abs(sin(atan(q.y,q.x)*7.)));gl_FragColor=vec4(clamp(col,0.,2.),clamp((ring+smoothstep(.16,0.,length(q-vec2(0.,.1)))*(1.-k))*(1.-k)*.55*fd,0.,1.));}`});
 const spl=new THREE.Mesh(s,sm);spl.frustumCulled=false;spl.renderOrder=6;spl.userData.nr=true;scene.add(spl);
 const a={},p=new THREE.Vector3(),q=new THREE.Vector3();let last=0;
 return{rain,spl,update(sH,vel,camera,camS,lamps,dt,t,h){const on=U.uRain.value>0;rain.visible=spl.visible=on;
   // gusting wind
   const gx=3.4+1.7*Math.sin(t*.37)+1.1*Math.sin(t*.91+2),gz=1.6+1.3*Math.sin(t*.29+1);L.uGust.value.set(gx,0,gz);u.drift.value.addScaledVector(L.uGust.value,dt);at(sH,a);L.uVel.value.set(a.tx*vel,0,a.tz*vel);if(!on)return;
   u.uPx.value=2*Math.tan(camera.fov*Math.PI/360)/h;const C=u.cC.value;q.set(0,0,-1).applyQuaternion(camera.quaternion);C[0].copy(camera.position).addScaledVector(q,11);place(sH+33,0,3,C[1]);C[2].copy(lamps[0]).y-=1.6;C[3].copy(lamps[1]||lamps[0]).y-=1.6;
   place(camS,0,0,su.o.value);place(camS+20,0,0,p);su.f.value.subVectors(p,su.o.value).divideScalar(20);const tail=sH-TRAIN;place(tail,0,0,su.ro.value);place(tail+46,0,0,p);su.rf.value.subVectors(p,su.ro.value).divideScalar(46)}}}
