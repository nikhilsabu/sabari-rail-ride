import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js';
import {Stops,MARK} from './stops.js';
import {Folk} from './folk.js';
import {seatT} from './pbr.js';
import {cap as seatsIn,isAC} from './seats.js';
import {Walker,buildWalkUI} from './walk.js';
import {buildBirds,buildCab} from './life.js';
import {buildTraffic} from './traffic.js';
import {Other} from './other.js';
import {loopOff} from './town.js';
import {Trade} from './trade.js';
import {buildSoundUI} from './sound.js';
import {Q,UHD,pick,software,tooSlow,choose,resumeAt,tuned,lastTune} from './quality.js';
import {buildPanel,buildLine,sync} from './ui.js';
import {Culler} from './cull.js';
import {U,HAZE} from './mat.js';
import * as R from './route.js';
import {STATIONS,START,END,place,at,clamp,mix,ss,land} from './route.js';
import {buildTrain,TRAIN} from './train.js';
import {Rig,DissolvePass} from './cams.js';
import {ScenePass,LensPass,GRADE} from './cine.js';
import {AirPass,buildRain,IN,L as AIR} from './storm.js';
import {buildNight} from './night.js';
import {buildWet,buildSpray} from './wet.js';
import {buildWorld} from './world.js';
import {buildBelt} from './belt.js';
import {buildWay} from './way.js';
import {buildStations} from './stations.js';
const $=i=>document.getElementById(i),tick=()=>new Promise(r=>setTimeout(r,20));
const bar=(p,t)=>{$('loadbar').style.width=p+'%';if(t)$('loadmsg').textContent=t;return tick()};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=!!Q.lite;

const SKY=`${HAZE} uniform vec3 uZen,uCloudA,uCloudB;uniform float uCover,uDisk,uNight,uClear;varying vec3 vD;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n2(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.1;a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 hz=hazeCol(d);vec3 c=mix(hz,uZen,pow(smoothstep(0.,.62,y),.55));float m=max(dot(d,uSun),0.);
c+=uGlow*(pow(m,14.)*.35+pow(m,220.)*1.4);c+=uSunCol*smoothstep(.99985,.99996,m)*uDisk;
if(uNight*uClear>.5&&d.y>0.){vec2 g=vec2(atan(d.z,d.x)*62.,asin(d.y)*88.),id=floor(g),f=fract(g)-.5;float h=h2(id);vec2 o=(vec2(h2(id+3.),h2(id+9.))-.5)*.7;float s=smoothstep(.985,1.,h)*smoothstep(.10,.0,length((f-o)*vec2(cos(asin(d.y)),1.)));c+=vec3(.75,.85,1.)*s*(.35+1.3*fract(h*317.))*smoothstep(.03,.3,d.y);}
if(d.y>.005){vec2 p=d.xz/(d.y+.11)*1.15+vec2(uT*.004,0.);float w=fb(p*.8+7.);float a=fb(p+w*.9);float k=smoothstep(uCover,uCover+.24,a);vec2 sd=normalize(uSun.xz+1e-4)*.16;float b=fb(p+sd+w*.9);float lit=clamp((a-b)*3.2+.55,0.,1.);
vec3 cl=mix(uCloudB,uCloudA,lit)+uGlow*pow(m,6.)*(1.-k*.55)*1.1;c=mix(c,cl,k*smoothstep(.02,.24,d.y)*.94);}
gl_FragColor=vec4(c,1.-uNight*.8*smoothstep(.99975,.9999,m)*step(0.,d.y));}`;
// el/az in degrees; colours are linear light
const LIGHTS={
 night:{el:34,az:112,sun:['#b4c8e6',.85],haze:[.022,.034,.049],glow:[.030,.041,.055],zen:[.0052,.0100,.0195],ca:[.088,.106,.132],cb:[.0125,.018,.027],cover:.52,dens:.00062,env:1,exp:1.95,win:1.6,lamp:15,wet:0,wind:.7,sat:1.08,night:1},
 morning:{el:23,az:58,sun:['#ffdcae',6.6],haze:[.60,.56,.47],glow:[1.0,.62,.28],zen:[.14,.28,.52],ca:[1.35,1.16,.95],cb:[.42,.44,.50],cover:.50,dens:.00056,env:1.0,exp:.80,win:.05,lamp:0,wet:0,wind:1,sat:1.06},
 noon:{el:52,az:42,sun:['#fff3df',6.2],haze:[.52,.64,.74],glow:[.25,.22,.16],zen:[.075,.21,.52],ca:[1.5,1.48,1.44],cb:[.55,.60,.68],cover:.50,dens:.00036,env:1.0,exp:.74,win:.03,lamp:0,wet:0,wind:1.1,sat:1.08},
 monsoon:{el:42,az:110,sun:['#dfe8ee',.9],haze:[.36,.40,.41],glow:[.03,.03,.03],zen:[.15,.18,.21],ca:[.42,.46,.49],cb:[.14,.17,.19],cover:.24,dens:.0021,env:1.15,exp:1.35,win:1.3,lamp:3,wet:1,wind:2.6,sat:.94},
 dusk:{el:6,az:240,sun:['#ff9a55',4.2],haze:[.33,.225,.165],glow:[.95,.40,.13],zen:[.058,.088,.145],ca:[.88,.46,.28],cb:[.125,.120,.150],cover:.47,dens:.00072,env:1.15,exp:1.2,win:2.6,lamp:9,wet:0,wind:.7,sat:1.05}};

// photographed HDRIs (Poly Haven via @pmndrs/assets, CC0): file, sun column 0..1, wanted mean brightness, tint, sky-only below this row
const HDRI={night:['night',0,.066,[.82,.97,1.18],0,.5],morning:['sunrise',306/512,.52,[1,1,1.03],0,.3],noon:['sky',304/512,.52,[1,1,1]],monsoon:['city',183/512,.42,[.96,1,1.02],.58],dusk:['dawn',321/512,.27,[1.08,.95,.86],0,.45]};
async function loadHDRI(k,dir){const [file,su,mean,tint,sky,sat=1]=HDRI[k],src=(await import('@pmndrs/assets/hdri/'+file+'.exr.js')).default,b=atob(src.slice(src.indexOf(',')+1)),u8=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u8[i]=b.charCodeAt(i);
 const L=new EXRLoader();L.setDataType(THREE.FloatType);const {data:d,width:w,height:h}=L.parse(u8.buffer),o=new Float32Array(w*h*4);
 // turn the panorama so its sun meets the scene's sun; the sun disc itself is capped because the DirectionalLight supplies it
 const want=Math.atan2(dir.z,dir.x)/(2*Math.PI)+.5,sh=Math.round((want-su)*w);let sum=0,wt=0;const r0=Math.round(h*(.5+(sky||0)*.5));
 for(let y=0;y<h;y++){const cy=Math.cos((y+.5)/h*Math.PI-Math.PI/2);for(let x=0;x<w;x++){let sy=y;if(sky){if(y>=h/2&&y<r0)sy=r0;else if(y<h/2)sy=y}const i=(sy*w+(((x-sh)%w)+w)%w)*4,j=(y*w+x)*4;const R0=Math.min(d[i],3.2),G0=Math.min(d[i+1],3.2),B0=Math.min(d[i+2],3.2),l=R0*.3+G0*.59+B0*.11;o[j]=(l+(R0-l)*sat)*tint[0];o[j+1]=(l+(G0-l)*sat)*tint[1];o[j+2]=(l+(B0-l)*sat)*tint[2];if(sky&&y<h/2){o[j]=.10;o[j+1]=.125;o[j+2]=.075}o[j+3]=1;if(y>=h/2){sum+=(o[j]*.3+o[j+1]*.59+o[j+2]*.11)*cy;wt+=cy}}}
 const s=mean/(sum/wt);for(let i=0;i<o.length;i++)if(i%4<3)o[i]*=s;
 const t=new THREE.DataTexture(o,w,h,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.LinearSRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t}

async function start(){
 const canvas=$('view');let renderer;
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});renderer.debug.checkShaderErrors=!!window.RIDE_TEST}catch(e){$('loadmsg').textContent='This ride needs WebGL 2, which this browser has turned off or does not support.';return}
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 const scene=new THREE.Scene();scene.fog=new THREE.Fog('#fff',1,2);
 const camera=new THREE.PerspectiveCamera(46,1,.25,15000);
 const SU={uZen:{value:new THREE.Color()},uCloudA:{value:new THREE.Color()},uCloudB:{value:new THREE.Color()},uCover:{value:.5},uDisk:{value:12}};
 const skyM=new THREE.ShaderMaterial({uniforms:{...U,...SU},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:SKY,side:THREE.BackSide,depthWrite:false,fog:false});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),skyM);sky.frustumCulled=false;sky.renderOrder=-1;scene.add(sky);
 const envScene=new THREE.Scene(),es=new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.ShaderMaterial({uniforms:skyM.uniforms,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKY.replace(/gl_FragColor=vec4\(c,1\.-.*?\);\}/,'gl_FragColor=vec4(c,1.);}').replace('gl_FragColor=vec4(c,1.);','if(d.y<0.)c=mix(hz,vec3(.07,.085,.03)*(uSunCol*.35+uHaze),smoothstep(0.,-.12,d.y));gl_FragColor=vec4(min(c,vec3(18.)),1.);'),side:THREE.BackSide}));envScene.add(es);
 const pm=new THREE.PMREMGenerator(renderer);let env;
 const sun=new THREE.DirectionalLight('#fff',5);sun.castShadow=true;const SH=Q.shadow;sun.shadow.mapSize.set(SH,SH);const sc=sun.shadow.camera,SR=115;sc.left=sc.bottom=-SR;sc.right=sc.top=SR;sc.near=10;sc.far=900;sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;sun.shadow.radius=2.2;scene.add(sun,sun.target);

 await bar(12,'Painting ballast, laterite and leaves');
 await Promise.race([Promise.all(['700 40px "Anek Malayalam"','700 40px "Anek Latin"','700 40px "Anek Devanagari"'].map((f,i)=>document.fonts.load(f,['കാലടി','KALADY','कालडी'][i]))),new Promise(r=>setTimeout(r,3500))]).catch(()=>{});
 const world=buildWorld(scene,{dense:!small});
 await bar(52,'Coupling the train');
 const train=buildTrain(scene),belt=buildBelt(scene,world,{dense:!small}),way=buildWay(scene,world.maps,world.hooks),line=buildStations(scene,{cS:way.cS,way,...world.kit},world.hooks);

 const fx=new THREE.Scene(),rain=buildRain(fx,small);
 // picture finish
 const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}),comp=new EffectComposer(renderer,rt),view=new ScenePass(scene,camera),air=new AirPass(renderer,camera,train.spot,view.rt,small),lens=new LensPass(view.rt,camera,air.map,small);comp.addPass(view);air.fx=fx;comp.addPass(air);const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.16,.7,1.05);// selective: the scene stores "does this pixel glow" in alpha, and only those pixels reach the blur
 bloom.materialHighPassFilter.fragmentShader='uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 t=texture2D(tDiffuse,vUv);gl_FragColor=vec4(min(t.rgb,vec3(14.))*clamp(1.-t.a,0.,1.),1.);}';comp.addPass(bloom);lens.m.uLen.value=TRAIN;lens.enabled=!!Q.lens;comp.addPass(lens);comp.addPass(new OutputPass());const dis=new DissolvePass();comp.addPass(dis);
 const grade=new ShaderPass(GRADE);comp.addPass(grade);

 const folk=new Folk(scene,train,Q);
 const traffic=buildTraffic(scene,world),birds=buildBirds(scene),desk=buildCab(train);
 const night=buildNight(scene,line,train,line,small),spray=buildSpray(scene,train,small),wet=buildWet(renderer,scene,train,[way.gravM,way.railTop,way.railSide,world.riverM],small);world.hooks.tile=t=>wet.tag(t);
 // ---- state
 const S={journey:'cine',wet:2,s:START+MARK,v:0,target:95,play:true,light:'night',yaw:0,pitch:0,zoom:1,idle:9,t:0,done:0};
 // start size, and the size to grow to: every pixel of the screen, up to 4K
 const cap=()=>{const a=Math.sqrt(Q.maxPx/(innerWidth*innerHeight));return Q.fixed?a:Math.min(devicePixelRatio||1,a)},goal=()=>Q.fixed?1:Math.min(Math.max(devicePixelRatio||1,1),Math.sqrt(UHD/(innerWidth*innerHeight)))/cap();let soft=1,ceil=9,calmRun=0,dpr=cap();
 function size(){const w=innerWidth,h=innerHeight;dpr=cap()*soft;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);comp.setPixelRatio(dpr);comp.setSize(w,h);wet.size(w*dpr,h*dpr);camera.aspect=w/h;grade.uniforms.px.value.set(1/(w*dpr),1/(h*dpr));camera.updateProjectionMatrix();}
 const dir=new THREE.Vector3();
 const envs={},lerp3=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 // heavy weather folds any time of day into cloud, rain haze and low light
 function stormy(L){const n=L.night,lum=n?.030:L.haze[0]*.3+L.haze[1]*.59+L.haze[2]*.11,g=n?[.0215,.0325,.0420]:[lum*.62,lum*.69,lum*.73];return{...L,sun:[L.sun[0],L.sun[1]*(n?.42:.13)],haze:n?g:lerp3(L.haze,g,.85),glow:L.glow.map(v=>v*(n?.35:.10)),zen:g.map(v=>v*(n?.42:.45)),ca:g.map(v=>v*(n?1.7:1.25)),cb:g.map(v=>v*.42),cover:.22,dens:n?.0024:.0023,exp:L.exp*(n?1.05:1.45),win:Math.max(L.win,1.3),lamp:Math.max(L.lamp,4),wind:2.8,wet:1,sat:L.sat*.95}}
 function light(k){S.light=k;const storm=S.wet===2,L=storm?stormy(LIGHTS[k]):LIGHTS[k],e=L.el*Math.PI/180,a=L.az*Math.PI/180;dir.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));U.uSun.value.copy(dir);sun.color.set(L.sun[0]);sun.intensity=L.sun[1];U.uSunCol.value.copy(sun.color).multiplyScalar(L.sun[1]);
  U.uHaze.value.setRGB(...L.haze);U.uGlow.value.setRGB(...L.glow);SU.uZen.value.setRGB(...L.zen);SU.uCloudA.value.setRGB(...L.ca);SU.uCloudB.value.setRGB(...L.cb);SU.uCover.value=L.cover;SU.uDisk.value=k==='monsoon'||storm?0:L.night?7:10;U.uNight.value=L.night||0;train.lamps.head.emissiveIntensity=L.night?16:10;train.lamps.tail.emissiveIntensity=L.night?1.7:.95;train.lamps.end.emissiveIntensity=L.night?.085:0;line.sigLamp.color.setScalar(L.night?2.2:1);U.uDens.value=L.dens;U.uRain.value=S.wet?L.wet:0;U.uClear.value=storm?0:1;const fogK=L.night?1:.85;air.active=!!L.night||storm||(L.wet&&S.wet>0);air.u.uFog.value=storm?.058*fogK:.030;air.u.uMist.value=storm?(L.night?.0034:.0024):.0011;air.u.uAmb.value=L.night?1.15:1;U.uWind.value=calm?0:L.wind;
  renderer.toneMappingExposure=L.exp;scene.environmentIntensity=L.env;grade.uniforms.sat.value=L.sat;train.lamps.win.forEach(m=>m.emissiveIntensity=L.win);line.lampMat.emissiveIntensity=L.lamp;line.glow(L.lamp?.3:.04,!!L.night||k==='dusk'||storm);train.spot.intensity=L.lamp?1500:0;night.set(!!L.night);bloom.strength=L.night?.30:k==='dusk'?.28:.16;bloom.radius=L.night?.62:.5;
  train.glass.value=L.win*.55;$('light').value=k;
  const hk=storm&&!L.night?'monsoon':k;S.hk=hk;scene.environmentIntensity=hk!==k?L.env*(k==='dusk'?.5:.8):L.env;
  if(envs[hk]){scene.environment=envs[hk];return Promise.resolve()}
  if(!scene.environment){env=pm.fromScene(envScene,0,.1,100);scene.environment=env.texture}
  return loadHDRI(hk,dir.clone()).then(t=>{envs[hk]=pm.fromEquirectangular(t).texture;t.dispose();if(S.hk===hk)scene.environment=envs[hk]}).catch(e=>{console.warn('HDRI not loaded, using the painted sky for light',e);env=pm.fromScene(envScene,0,.1,100);if(S.light===k)scene.environment=env.texture})}

 // ---- camera
 const T=new THREE.Vector3(),P=new THREE.Vector3(),off=new THREE.Vector3(),sph=new THREE.Spherical(),o={},g={};
 function ground(x,z){return land(x,z,R.nearAt(x,z),g)}
 const rig=new Rig(train,(x,z)=>world.heightAt(x,z)??ground(x,z),TRAIN,calm);
 function shot(dt){const t=S.t,k=calm?0:1,vf=S.v/45,tall=innerHeight>innerWidth,c=rig.update(S,dt);S.w=c.w;S.c=c;T.copy(rig.T);P.copy(rig.P);
  if(c.in){const M=cabin.car.matrix,e=c.eye;P.set(e[0],e[1],e[2]);off.set(e[3],e[4],e[5]).sub(P);sph.setFromVector3(off);sph.theta-=S.yaw;sph.phi=clamp(sph.phi-S.pitch,.35,2.6);T.copy(P).add(off.setFromSpherical(sph));if(k){P.y+=(Math.sin(t*9.7)*.0022+Math.sin(t*23)*.0007)*vf*2;P.x+=Math.sin(t*6.1)*.0018*vf*2}P.applyMatrix4(M);T.applyMatrix4(M)}
  else if(S.yaw||S.pitch||S.zoom!==1){off.subVectors(P,T);sph.setFromVector3(off);sph.theta+=S.yaw;sph.phi=clamp(sph.phi+S.pitch,.12,1.56);sph.radius*=S.zoom;P.copy(T).add(off.setFromSpherical(sph));const h=(world.heightAt(P.x,P.z)??ground(P.x,P.z))+Math.max(.35,Math.min(c.min,1.4));if(P.y<h)P.y=h}
  camera.position.copy(P);if(k&&!c.in){const a=(.006+.010*vf)*(rig.name==='wheels'?.35:rig.name==='static'?.12:rig.name==='walk'?0:1);camera.position.y+=Math.sin(t*19)*a*.5+Math.sin(t*31)*a*.3;camera.position.x+=Math.sin(t*23)*a*.35}
  if(c.in)camera.up.set(0,1,0).transformDirection(cabin.car.matrix);camera.lookAt(T);camera.up.set(0,1,0);if(tall&&!c.in&&rig.name!=='walk')camera.rotateX(-.16);if(k)camera.rotateZ((rig.name==='walk'&&!c.in?0:Math.sin(t*.9)*.0014)+c.roll);
  const f=c.in?clamp((c.fov+(tall?12:0))*S.zoom,24,86):c.fov+(tall?15:0);const nr=c.in?.1:.25;if(Math.abs(f-camera.fov)>.02||camera.near!==nr){camera.near=nr;camera.fov=f;camera.updateProjectionMatrix()}camera.updateMatrixWorld();
  if(rig.cutNow)lens.fresh=true;dis.set(rig.capture,rig.post);
  // shadows hug the visible part of the train
  const cs=S.w.sun;place(cs,0,0,T);const tx=SR*2/SH;const m=sc.matrixWorldInverse;sun.target.position.copy(T);
  const r1=off.set(-dir.z,0,dir.x).normalize().clone(),u1=new THREE.Vector3().crossVectors(dir,r1);const a=T.dot(r1),b=T.dot(u1);sun.target.position.addScaledVector(r1,Math.round(a/tx)*tx-a).addScaledVector(u1,Math.round(b/tx)*tx-b);sun.position.copy(sun.target.position).addScaledVector(dir,420);
  U.uFogY.value=T.y}

 // ---- controls
 const drag=new Map();let pinch=0;
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag.set(e.pointerId,[e.clientX,e.clientY]);pinch=0});
 canvas.addEventListener('pointermove',e=>{const p=drag.get(e.pointerId);if(!p)return;S.idle=0;if(walk.on){if(document.pointerLockElement!==canvas){const k=e.pointerType==='touch'?1.5:1;walk.look((e.clientX-p[0])*k,(e.clientY-p[1])*k)}p[0]=e.clientX;p[1]=e.clientY;return}if(drag.size===1){S.yaw-=(e.clientX-p[0])*.005;S.pitch=clamp(S.pitch-(e.clientY-p[1])*.004,-1.2,.5)}p[0]=e.clientX;p[1]=e.clientY;if(drag.size===2){const [a,b]=[...drag.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)S.zoom=clamp(S.zoom*pinch/d,.55,3);pinch=d}});
 for(const n of['pointerup','pointercancel'])canvas.addEventListener(n,e=>{drag.delete(e.pointerId);pinch=0});
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(walk.on)return;S.zoom=clamp(S.zoom*Math.exp(e.deltaY*.001),.55,3)},{passive:false});
 $('cam').onchange=async e=>{const n=e.target.value;S.yaw=S.pitch=0;S.zoom=1;if(n!=='walk')before=n;if(n!=='walk'&&walk.on)walk.end();if(/^(ac|inside|window|walk)$/.test(n)&&!rig.ready){await openCoach();if($('cam').value!==n)return}if(n==='walk'){if(walk.on)return;await walk.begin(openCoach);wui.start()}if(n==='ac')show(1);else if(/^(auto|inside|window)$/.test(n))show(4);rig.set(n==='ac'?'inside':n)};$('light').onchange=e=>light(e.target.value);
 $('surface').onchange=e=>{S.wet=+e.target.value;light(S.light)};
 $('journey').onchange=e=>{S.journey=e.target.value;if(S.journey!=='real'){const k=legOf(S.s);if(S.s<legs[k][0]||S.s>legs[k][1])go(legs[k][0])}};S.journey=$('journey').value;
 $('quality').value=pick;buildPanel();if(software)$('note').firstChild.textContent='Your browser is drawing this without the graphics card, so it will be slow. Turn on graphics acceleration in the browser settings, then restart the browser. ';$('quality').onchange=e=>choose(e.target.value,S.s);
 addEventListener('keydown',e=>{if(/SELECT|INPUT|BUTTON/.test(e.target.tagName)||e.ctrlKey||e.metaKey)return;const c={Digit0:'auto',Digit1:'rear',Digit2:'front',Digit3:'side',Digit4:'wheels',Digit5:'quarter',Digit6:'static',Digit7:'aerial',Digit8:'inside',Digit9:'window',KeyP:'platform',KeyO:'doors'}[e.code];if(e.code==='KeyL')stops.skip();if(c){$('cam').value=c;$('cam').onchange({target:$('cam')})}});
 let busy=false,tick0=0;const stops=S.stop=new Stops($('stops').value);folk.bind(stops);folk.seatTex=seatT;const other=new Other(train,stops);const walk=S.walk=new Walker(train,folk,stops,calm);walk.onCoach=c=>{cabin?.use(c);rig.car=train.cons[c];rig.ci=c};const show=c=>{folk.visit(c);walk.onCoach(c)};
 const trade=walk.trade=new Trade(folk,stops,scene,small);
 const setCam=n=>{$('cam').value=n;return $('cam').onchange({target:$('cam')})};let before='auto';const wui=buildWalkUI(walk,canvas,{toggle:()=>setCam(walk.on?before:'walk'),film:()=>setCam('auto')});trade.ui(walk);const sound=buildSoundUI(()=>({S,cam:camera,train,stops,folk,trade,walk,traffic,other,ac:!!S.c?.in&&isAC(folk.cab),len:TRAIN,night:U.uNight.value>0,cin:!!S.c?.in}));
 $('stops').onchange=e=>{stops.mode=e.target.value;if(stops.open&&stops.mode==='none')stops.skip();else if(stops.open)stops.left=Math.min(stops.left,stops.dwell)};
 $('leave').onclick=()=>{stops.skip();$('leave').blur()};
 // the journey: the whole line, or the approach to every station with the miles between left out
 const legs=STATIONS.map((t,i)=>[Math.max(START+MARK,t.s-(i?760:0)),Math.min(END+70,t.s+(i?560:900))]);
 const legOf=s=>{let k=0,m=1e9;legs.forEach(([a,b],i)=>{const d=s<a?a-s:s>b?s-b:0;if(d<m){m=d;k=i}});return k};
 const reach=(s,a=-900,b=1500)=>{const o=[];for(let d=a;d<=b;d+=600){const i=clamp(Math.round((s+d)/R.DS),0,R.N-1);o.push(i)}return o};
 const fetchLand=s=>Promise.all(reach(s).map(i=>R.geoLoad(R.X[i],R.Z[i],1000)));
 function supply(){for(const i of reach(S.s,-600,S.journey==='real'?3600:2400))R.geoReady(R.X[i],R.Z[i],900);if(S.journey!=='real'){const k=legOf(S.s);if(k<13&&legs[k][1]-S.s<900)for(const i of reach(legs[k+1][0],-300,900))R.geoReady(R.X[i],R.Z[i],900)}line.stream(S.s)}
 async function settle(){const i=clamp(Math.round((S.s-60)/R.DS),0,R.N-1);await fetchLand(S.s);R.recentre(R.X[i],R.Z[i]);lens.fresh=true;way.stream(S.s,4000);await line.warm(S.s);line.stream(S.s);{const i=STATIONS.findIndex(t=>t.s+MARK>=S.s-.6);if(i>=0&&STATIONS[i].s-S.s<1250)folk.ensure(i,S)}place(S.s-60,0,0,T);for(let k=0;k<30&&world.stream(T.x,T.z,60)>0&&world.nearest()<(Q.lite?430:640);k++)await tick();belt.replant();cull.dirty=true}
 async function go(s){if(busy)return;busy=true;$('fade').classList.add('on');await new Promise(r=>setTimeout(r,480));const v=S.v;S.s=s;S.done=0;S.yaw=S.pitch=0;if(walk.on&&!walk.inside)walk.board();rig.jumped();await settle();S.v=Math.max(v,S.target/3.6*.6);stops.reset(S);await tick();$('fade').classList.remove('on');busy=false}
 // back into a window seat behind a short fade
 async function aboard(msg){busy=true;$('fade').classList.add('on');await new Promise(r=>setTimeout(r,480));walk.board();rig.jumped();rig.name='walk';await tick();$('fade').classList.remove('on');busy=false;if(msg)wui.say(msg)}
 async function jump(i){if(busy)return;busy=true;$('fade').classList.add('on');await new Promise(r=>setTimeout(r,480));S.s=i?STATIONS[i].s-300:START+MARK;S.done=0;S.v=S.play?S.target/3.6*.6:0;S.yaw=S.pitch=0;rig.jumped();stops.reset(S);folk.reset(stops.i);if(walk.on)walk.board();await settle();await tick();$('fade').classList.remove('on');busy=false}

 // ---- the route as one straight line
 const route=buildLine(STATIONS,START,END,i=>jump(i));
 const far=d=>d>=950?(d/1000).toFixed(1)+' km':Math.max(0,Math.round(d/50)*50)+' m',clock=t=>Math.floor(t/60)+':'+String(Math.ceil(t)%60).padStart(2,'0');
 const LEAD={BRAKING:'Arriving at',PLATFORM_ALIGNMENT:'Arriving at',STOPPED:'Arrived at',DOORS_OPENING:'Doors opening at',DOORS_CLOSING:'Doors closing at',DEPARTURE_SIGNAL:'Signal clear, leaving',ACCELERATING:'Leaving'};
 let last='',lead='',leave=false;const setLead=t=>{if(t!==lead){lead=t;$('lead').textContent=t}};
 // ---- journey details: everything here comes from the simulation
 const STATE={CRUISING:'Running',APPROACHING_STATION:'Coming to a station',BRAKING:'Slowing down',PLATFORM_ALIGNMENT:'Pulling in',STOPPED:'Stopped',DOORS_OPENING:'Doors opening',PASSENGERS_EXITING:'Passengers getting off',PASSENGERS_BOARDING:'Passengers boarding',STATION_DWELL:'Standing at the station',DOORS_CLOSING:'Doors closing',DEPARTURE_SIGNAL:'Waiting for the signal',ACCELERATING:'Leaving'};let jt=0;
 function details(t,here){if(S.t-jt<.45&&S.t>=jt)return;jt=S.t;const p=stops,D=Math.max(0,t.s+MARK-S.s),k=walk.on&&walk.inside?walk.coach:folk.cab,n=folk.on.filter(q=>q.coach===k).length,min=Math.max(1,Math.round((D/Math.max(8,S.target/3.6*.82)+(D>300?25:0))/60)),end=(END-START)/1000;
  const R0=[['Train',S.done?'At the end of the line':STATE[p.state]||'Running'],[p.standing?'At':'Next station',t.name],...(p.standing?[]:[['Distance to it',far(D)],['Arrives in','About '+min+' min']]),p.standing?['Leaves in',p.open&&p.left>0?clock(Math.ceil(p.left)):'Soon']:['Speed',Math.round(S.v*3.6)+' km/h'],...(t.plan.two&&(p.standing||D<1500)?[['Second line',other.i===p.i?other.text:'Empty']]:[]),['Passengers on board',folk.aboard],['In coach '+train.cons[k].code,n+' of '+seatsIn(k)+' seats'],['Weather',$('surface').selectedOptions[0].textContent+', '+$('light').selectedOptions[0].textContent.toLowerCase()],['Journey done',Math.round(clamp((S.s-START)/(END-START))*100)+'%']];
  $('jd').firstElementChild.innerHTML=R0.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}
 $('jdb').onclick=e=>{const d=$('jd');d.hidden=!d.hidden;jt=-9;e.currentTarget.setAttribute('aria-expanded',!d.hidden)};addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('jd').hidden)$('jdb').click()});
 function hud(){const s=S.s,p=stops;$('kmh').textContent=Math.round(S.v*3.6);$('km').textContent=R.realKm(s-10).toFixed(1);
  let i=p.i;if(!p.calls&&s>STATIONS[i].s+95&&i<13)i++;const t=STATIONS[i],here=!p.calls&&Math.abs(s-t.s)<96;
  setLead(S.done?'End of the line':here?'Now passing':p.open?(p.waiting?'The train is waiting for you at':i===13?'Arrived at':p.left<=0?p.clear()?'Last passengers boarding at':'Waiting for the other train to pass at':'Leaving in '+clock(Math.ceil(p.left))+' from'):LEAD[p.state]||'Next station, '+far(p.d));
  const can=p.open&&!p.hurry&&!S.done;if(can!==leave){leave=can;$('leave').hidden=!can}
  if(i+''!==last){last=i+'';$('name').textContent=t.name;$('ml').textContent=t.ml;$('status').textContent=t.plan.tag+'. '+(i<=1?'In reality: track already built here':i<=9?'In reality: boundary stones laid, no track yet':'In reality: aerial survey only, as of June 2025');}route(s,i);if(!$('jd').hidden)details(t,here);sync();wui.sync();trade.sync()}

 // ---- the coach interior is fetched and prepared while the ride is already running
 let cabin=null,opening=null;const openCoach=()=>opening||(opening=import('./inside.js').then(async m=>{const C=m.buildInside(train,4);scene.add(C.root);C.root.visible=true;const keep=renderer.getRenderTarget();renderer.setRenderTarget(view.rt);const p=renderer.compileAsync(C.root,camera,scene);renderer.setRenderTarget(keep);C.root.visible=false;await Promise.race([p,new Promise(r=>setTimeout(r,20000))]);cabin=C;window.ride.cabin=C;rig.ready=true;if(rig.ci)C.use(rig.ci);if(!window.RIDE_TEST)setTimeout(()=>acReady(),4000)}).catch(e=>{opening=null;console.warn('Coach interior not loaded',e)}));rig.car=train.cons[4];
 // A1 and B1 one after the other, in quiet moments
 async function acReady(){for(const i of[1,2]){const q=cabin.build(i),keep=renderer.getRenderTarget();q.visible=true;renderer.setRenderTarget(view.rt);const p=renderer.compileAsync(q,camera,scene);renderer.setRenderTarget(keep);q.visible=cabin.index===i&&!!S.c?.in;await Promise.race([p,new Promise(r=>setTimeout(r,15000))]);await new Promise(r=>setTimeout(r,1500))}}
 // the town station's materials are painted and prepared before the train gets there
 let town=null;const openTown=()=>town||(town=(async()=>{await line.warm();const g=line.kit(),keep=renderer.getRenderTarget();renderer.setRenderTarget(view.rt);const p=renderer.compileAsync(g,camera,scene);renderer.setRenderTarget(keep);await Promise.race([p,new Promise(r=>setTimeout(r,15000))])})());
 // ---- loop
 let fr=0,prev=0,gap0=0,acc=0,nf=0,tn=0;const cull=new Culler(camera);for(const P of belt.pools)P.I.forEach((I,i)=>{const t=P.name==='trees';cull.add(I,{src:P.src,lite:I.userData.lite,near:P.name==='grass'?Math.min(75,Q.belt*1.2):Q.belt,far:P.name==='grass'?(Q.lite?75:230):P.name==='bushes'?(Q.lite?210:640):760,shade:t?60:0})});
 function step(dt){if(busy&&!window.RIDE_TEST){S.t+=dt;U.uT.value=S.t;return}if(S.journey!=='real'&&!busy&&!S.done){const k=legOf(S.s);if(k<13&&S.s>legs[k][1]){go(legs[k+1][0]);return}}S.t+=dt;U.uT.value=S.t;
  let want=S.play?S.target/3.6:0;if(!stops.calls){let sd=1e9;for(const t of STATIONS)sd=Math.min(sd,Math.abs(t.s+20-S.s));want*=mix(.62,1,ss(90,430,sd))}want=S.done?0:Math.min(want,stops.step(dt,S,want));
  const D=train.dyn;if(Math.abs(D.front-S.s)>.6||Math.abs(D.v[0]-S.v)>.5)D.reset(S.s,S.v);S.s=D.step(dt,want);S.v=D.v[0];other.step(dt,S);folk.step(dt,S);walk.step(dt);if(walk.left(S.s)&&!busy)aboard('The train left without you, so you are back on board');
  if(S.done&&S.play){S.wait+=dt;if(S.wait>9&&!busy)jump(0)}
  S.idle+=dt;if(S.idle>(S.c?.in?25:4)&&!drag.size){const k=Math.exp(-dt*.9);S.yaw*=k;S.pitch*=k}}
 function draw(dt){const cp0=camera.position;if(Math.max(Math.abs(cp0.x),Math.abs(cp0.z))>(rig.post>.9?5200:6400)&&R.recentre(cp0.x,cp0.z)){lens.fresh=true;cull.dirty=true;rig.fresh=true}
  if(tick0++%12===0)supply();way.stream(S.s,S.t<20?9:5);air.map.update(S.s);train.update(S.s,calm?0:clamp(S.v/20));const tail=S.s-TRAIN;line.update(S.s,tail,stops.hold);if(stops.doors||U.uDoor.value)train.doors(stops.doors,S.c?.in?folk.cab:-1);shot(dt);desk.show(rig.name==='cab',S.v*3.6);birds.update(S.c.s,U.uRain.value);traffic.update(dt,camera,walk.on);other.draw(camera.position);train.detail(camera.position,Q.lite?30:60);const w=S.w,c=S.c;folk.draw(camera,S,cabin,renderer.toneMappingExposure);trade.draw(camera,S,!!c.in,renderer.toneMappingExposure,U.uNight.value);sound.update(dt);
  way.sleepers(c.s+(w.look<c.s?-90:40),c.s);if(belt.update(w.belt,w.stone))cull.dirty=true;cull.update(rig.cutNow);night.update(S.s,camera.position,place(w.look,0,3,T));place((S.s+w.look)/2+60,0,0,T);world.stream(T.x,T.z,S.t<25?7:3);
  grade.uniforms.t.value=S.t%7;lens.d.focus.value.set(c.fn,c.ff);lens.m.uS.value=S.s;at(S.s,o);lens.m.uMove.value.set(o.tx,0,o.tz).multiplyScalar(S.s-(S.ps??S.s));if(Math.abs(S.s-(S.ps??S.s))>4)lens.fresh=true;S.ps=S.s;lens.m.amt.value=calm?0:.5*clamp(.0167/Math.max(dt,.004),.35,1.6);
  U.uWet.value=S.wet?1:0;U.uSpeed.value=S.v;rain.update(S.s,S.v,camera,w.splash,night.lamp.map(l=>l.position),dt,S.t,innerHeight*dpr);air.u.uS.value=S.s;air.u.uSpd.value=S.v;place(w.look,0,-1.15,P);air.u.uGy.value=P.y;
  if(cabin){const v=!!c.in;cabin.show(v);cabin.update(S.t,S.s,renderer.toneMappingExposure,U.uNight.value>0);IN.uIn.value=v?1:0;if(v){IN.uCar.value.copy(cabin.u.uBack.value);lens.d.focus.value.set(.3,120)}}
  spray.update(S.s,S.v);if(c.in||rig.name==='cab')spray.mesh.visible=false;wet.update(camera,w.mirror,w.probe,dt,(Q.everyOther||world.lite.on)&&!rig.cutNow);renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=!(Q.everyOther||world.lite.on)||++fr%2===0||fr<3||rig.cutNow;comp.render(dt)}
 function loop(n){requestAnimationFrame(loop);const gap=n-prev;if(prev&&gap<11.5)return;const dt=Math.min(.05,gap/1000||.016);
  // one long gap is a hiccup or a tab coming back; two in a row are a computer that really is that slow
  const slow=gap>1000&&gap0>1000;gap0=gap;if(!document.hidden&&prev&&(gap<2500||slow)){if(tn<8)tn+=slow?4:1;else{acc+=Math.min(gap,4000);nf++;if(nf>=40||acc>1500){const ms=acc/nf;acc=nf=0;rate(ms);if(Q.fixed)calmRun=0;else if(ms>27){if(soft>1){ceil=soft*.9;soft=Math.max(1,soft/1.22);size();tn=2}else ease(ms);calmRun=0}else if(ms<19&&!stage){if(++calmRun>=2&&soft*1.02<Math.min(goal(),ceil)){soft=Math.min(goal(),ceil,soft*1.22);size();calmRun=0;tn=2;tuned(soft,stage)}}}}}prev=n;step(dt);draw(dt);hud()}
 // too slow: fewer pixels first, then the costly effects one at a time
 let stage=0;function rate(ms){const e=$('rate');if(e)e.textContent=`Now ${Math.round(1000/ms)} frame${Math.round(1000/ms)===1?'':'s'} a second at ${Math.round(innerWidth*dpr)} × ${Math.round(innerHeight*dpr)}`}
 // what suited this computer last time is where the next visit starts, one step better in case that was a bad day
 {const t=lastTune();if(t&&!Q.fixed&&!window.RIDE_TEST){soft=clamp(t.soft,.8,Math.min(goal(),2));for(let k=Math.min(t.stage,4)-1;k>0;k--)worse();size()}}
 function ease(ms){tn=4;if(soft>.82){soft=Math.max(.8,soft*Math.max(.8,Math.sqrt(25/ms)));size()}else worse();tuned(soft,stage)}
 function worse(){
  if(stage>8)return;stage++;if(stage===1){world.lite.on=1;lens.enabled=false;view.rt.samples=2;view.rt.dispose();tooSlow()}else if(stage===2){air.scale=Math.min(air.scale,.2);bloom.enabled=false;size()}else if(stage===3){wet.rate=4}else if(stage===4){wet.none=1}else if(stage<9){soft*=.86;size()}}
 if(calm||/^(ac|inside|window|walk)$/.test($('cam').value))$('cam').value=calm?'rear':'auto';rig.set($('cam').value);S.wet=+$('surface').value;await bar(58,'Loading the HDRI sky');await light(LIGHTS[$('light').value]?$('light').value:'night');size();addEventListener('resize',size);
 await bar(66,'Planting palms');{const at0=resumeAt();if(at0>START+MARK+2&&at0<END-120)S.s=at0}stops.reset(S);folk.reset(stops.i);await settle();for(let k=0;k<6;k++){await bar(68+k*3);if(world.stream(T.x,T.z,60)<=0)break}
 // shaders must be prepared for the buffer they will draw into, or the browser has to build them all again
 async function prepare(){const P=new THREE.Scene(),g=new THREE.PlaneGeometry(1,1);for(const m of [air.q.material,air.c.material,lens.dof.material,lens.mb.material,...Object.values(bloom).filter(m=>m?.isMaterial),...(bloom.separableBlurMaterials||[])])if(m.fragmentShader)P.add(new THREE.Mesh(g,m));
  const keep=renderer.getRenderTarget();renderer.setRenderTarget(view.rt);const jobs=[renderer.compileAsync(scene,camera),renderer.compileAsync(fx,camera),renderer.compileAsync(P,camera)];renderer.setRenderTarget(keep);
  let done=false;const all=Promise.all(jobs).then(()=>done=true),t0=performance.now();while(!done&&performance.now()-t0<60000){await Promise.race([all,new Promise(r=>setTimeout(r,250))]);$('loadbar').style.width=88+8*(1-Math.exp(-(performance.now()-t0)/9000))+'%'}}
 S.v=S.target/3.6*.6;stops.reset(S);folk.ensure(stops.i,S);if($('cam').value==='auto'&&stops.open){rig.name='quarter';rig.time=0}window.ride={loopOff,other,traffic,sound,stops,folk,walk,trade,setCam,cull,rig,dis,train,lens,grade,air,rain,night,wet,spray,U,comp,envs,belt,line,way,R,settle,go,legs,S,step,draw,hud,light,jump,renderer,scene,world,camera,setDpr:v=>{soft=v/cap();size()}};
 train.update(S.s,0);belt.update(S.s-300,S.s);cull.dirty=true;await bar(88,'Preparing light and weather');await prepare();draw(.016);await bar(96);hud();await bar(100);$('loader').classList.add('done');if(!window.RIDE_TEST)requestAnimationFrame(loop);window.rideReady=true;if(!window.RIDE_TEST)setTimeout(async()=>{await openCoach();await openTown()},6000);window.ride.openTown=openTown;window.ride.openCoach=openCoach}
start().catch(e=>{console.error(e);$('loadmsg').textContent='The scene could not start: '+e.message});
