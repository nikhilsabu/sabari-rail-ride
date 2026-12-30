// Rain-soaked world: a mirrored camera for puddles, wet ground and rails; a side probe for the train's
// flanks and glass; and wheel spray. Both images are mip-mapped, so roughness picks how blurred they look.
import * as THREE from 'three';
import {U} from './mat.js';
import {Q} from './quality.js';
import * as R from './route.js';
import {L,LIT} from './storm.js';
import {place,at,clamp,mix,WB,DS,N} from './route.js';
export const L_MAIN=0,L_MIRROR=1,L_PROBE=2;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const rt=(w,h)=>{const t=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});return t};
const blank=(()=>{const t=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);t.needsUpdate=true;return t})();

export function buildWet(renderer,scene,train,skip,small){
 const A=rt(4,4),B=rt(small?256:512,small?128:256);
 // who appears in which image
 const noMirror=new Set(skip),tag=(o,probe=true)=>o.traverse(m=>{if(m.userData.refl){m.layers.set(L_MIRROR);if(m.userData.refl>1)m.layers.enable(L_PROBE);if(m.userData.lod)m.layers.enable(L_PROBE);return}if(m.isLight){m.layers.enable(1);m.layers.enable(2);return}if(!(m.isMesh||m.isLineSegments)||noMirror.has(m.material)||m.userData.nr)return;m.layers.enable(L_MIRROR);if(probe)m.layers.enable(L_PROBE);else m.layers.disable(L_PROBE)});
 tag(scene);for(const g of train.solid)tag(g,false);
 const mc=new THREE.PerspectiveCamera(),pc=new THREE.PerspectiveCamera(118,2,.4,6000);mc.layers.set(L_MIRROR);pc.layers.set(L_PROBE);
 const bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),pl=new THREE.Plane(),cp=new THREE.Vector4(),q=new THREE.Vector4(),n=V(),p=V(),a=V(),b=V(),v=V(),rot=new THREE.Matrix4(),o={};
 let river=0,frame=0,ls=-1e9;
 const off=()=>{U.uRefl.value=U.uProbe.value=blank;U.uReflOn.value=U.uProbeOn.value=0};
 function mirror(camera,s,dt){ // plane through the water level beside the track, tilted with its gradient
  const i=clamp(Math.round(s/DS),2,N-3),onR=WB[i]&&WB[Math.min(N-1,i+6)];river=Math.abs(s-ls)>40?(onR?1:0):clamp(river+(onR?1:-1)*dt*1.6);ls=s;U.uRiver.value=river;
  let lvl=-1.13;{const st=R.STATIONS.find(t=>Math.abs(t.s-s)<112);if(st){at(st.s,o);const dx=camera.position.x-o.x,dz=camera.position.z-o.z,la=dx*o.rx+dz*o.rz;if(la<-1.2&&la>-12.5&&camera.position.y-o.y<7&&camera.position.y-o.y>.9)lvl=.86}}if(river>.5){const best=R.water(s);n.set(0,1,0);p.set(best.x,best.y,best.z)}
  else{place(s+14,0,0,a);place(s-14,0,0,b);v.subVectors(a,b).normalize();n.set(0,1,0).addScaledVector(v,-v.y).normalize();place(s,0,lvl,p)}
  pl.setFromNormalAndCoplanarPoint(n,p);U.uPlane.value.set(n.x,n.y,n.z,pl.constant);
  camera.updateMatrixWorld();const c=camera.position,d=pl.distanceToPoint(c);if(d<.05)return false;
  mc.position.copy(c).addScaledVector(n,-2*d);rot.extractRotation(camera.matrixWorld);v.set(0,0,-1).applyMatrix4(rot);v.addScaledVector(n,-2*v.dot(n));a.set(0,1,0).applyMatrix4(rot);a.addScaledVector(n,-2*a.dot(n));
  mc.up.copy(a);mc.lookAt(b.copy(mc.position).add(v));mc.projectionMatrix.copy(camera.projectionMatrix);mc.updateMatrixWorld();mc.matrixWorldInverse.copy(mc.matrixWorld).invert();
  U.uReflM.value.copy(bias).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
  // oblique near plane: nothing below the water is drawn
  const e=pl.clone();e.constant-=.06;e.applyMatrix4(mc.matrixWorldInverse);cp.set(e.normal.x,e.normal.y,e.normal.z,e.constant);const E=mc.projectionMatrix.elements;
  q.set((Math.sign(cp.x)+E[8])/E[0],(Math.sign(cp.y)+E[9])/E[5],-1,(1+E[10])/E[14]);cp.multiplyScalar(2/cp.dot(q));E[2]=cp.x;E[6]=cp.y;E[10]=cp.z+1;E[14]=cp.w;mc.projectionMatrixInverse.copy(mc.projectionMatrix).invert();
  renderer.setRenderTarget(A);renderer.clear();renderer.render(scene,mc);return true}
 function probe(camera,s){ // stands beside the coaches and looks where their sides reflect
  at(s,o);const side=Math.sign((camera.position.x-o.x)*o.rx+(camera.position.z-o.z)*o.rz)||1;place(s,side*2.3,2.5,pc.position);v.subVectors(pc.position,camera.position);v.y*=.4;v.normalize();a.set(o.rx*side,0,o.rz*side);const k=v.dot(a);v.addScaledVector(a,-2*Math.min(k,0));v.addScaledVector(a,.55).normalize();v.y+=.10;
  pc.up.set(0,1,0);pc.lookAt(b.copy(pc.position).add(v));pc.updateMatrixWorld();pc.matrixWorldInverse.copy(pc.matrixWorld).invert();U.uProbeM.value.copy(bias).multiply(pc.projectionMatrix).multiply(pc.matrixWorldInverse);
  renderer.setRenderTarget(B);renderer.clear();renderer.render(scene,pc)}
 return{A,B,tag,size(w,h){const k=Q.mirror;A.setSize(Math.max(64,w*k|0),Math.max(64,h*k|0));U.uReflLod.value=Math.log2(Math.max(A.width,A.height))-10},
  update(camera,sGround,sTrain,dt,slow){frame++;if(!U.uWet.value||this.none){off();return}
   const keep=renderer.getRenderTarget(),sh=renderer.shadowMap.autoUpdate,n=this.rate||2,doA=!slow||frame%n===1,doB=slow?frame%(Q.probe?n:6)===0||!this.pb:true;renderer.shadowMap.autoUpdate=false;off();let ok=true;
   if(doA||!this.ok)ok=this.ok=mirror(camera,sGround,dt);if(doB){probe(camera,sTrain);this.pb=1}
   renderer.setRenderTarget(keep);renderer.shadowMap.autoUpdate=sh;U.uRefl.value=A.texture;U.uProbe.value=B.texture;U.uReflOn.value=this.ok?1:0;U.uProbeOn.value=1}}}

// ---- wheel spray: droplets thrown off every wheel and a fine mist that hangs behind it
export function buildSpray(scene,train,small){
 const NA=train.axles.length,ND=small?1100:2600,NM=small?260:640,T=ND+NM,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
 const r=R.rng(81),A=new Float32Array(T*4),B=new Float32Array(T*4);for(let i=0;i<T;i++){const mist=i>=ND;A.set([Math.floor(r()*NA),r()<.5?-1:1,r(),mist?1:0],i*4);B.set([r(),r(),r(),r()],i*4)}
 g.setAttribute('a',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('b',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=T;
 const ax=[...Array(NA)].map(()=>new THREE.Vector4()),di=[...Array(NA)].map(()=>new THREE.Vector4());
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...L,uT:U.uT,uHaze:U.uHaze,uSunCol:U.uSunCol,uSun:U.uSun,uNight:U.uNight,uV:{value:0},uK:{value:0},ax:{value:ax},di:{value:di}},
 vertexShader:`attribute vec4 a,b;uniform vec4 ax[${NA}],di[${NA}];uniform float uT,uV,uK;varying vec2 q;varying float al,ms;varying vec3 wp,lt;${LIT}
 void main(){int i=int(a.x+.5);vec3 o=ax[i].xyz,d=di[i].xyz;vec3 rt=vec3(-d.z,0.,d.x);ms=a.w;float life=mix(.42+b.x*.3,1.1+b.x*1.1,ms),t=fract(uT/life+a.z)*life,k=t/life,cyc=floor(uT/life+a.z);float h=fract(sin(cyc*12.9+a.z*78.2)*437.5),burst=.45+.55*step(.45,fract(ax[i].w*.021+b.y*.25));
 float sp=clamp(uV/26.,0.,1.6);vec3 p=o+rt*a.y*(.80+(b.y-.35)*.18);
 vec3 vel=-d*uV*mix(.30+.45*h,.62,ms)+rt*a.y*mix(.5+2.3*b.z,.55+.8*b.z,ms)*sp+vec3(0.,mix(1.1+2.7*h,.55+.7*b.z,ms)*sp,0.);
 p+=vel*t+vec3(0.,-4.9*t*t*(1.-ms*.93),0.);p.y=max(p.y,o.y-.62);p-=d*(.3+b.w*.3);
 float sz=mix(.007+.012*b.w,(.22+1.25*k)*(.6+.7*b.w),ms);vec4 v=viewMatrix*vec4(p,1.);vec3 vv=(viewMatrix*vec4(vel+vec3(0.,-9.8*t,0.),0.)).xyz;vec2 dr=length(vv.xy)>.01?normalize(vv.xy):vec2(0.,1.);float st=mix(1.+min(length(vv.xy)*.22,4.),1.,ms);
 v.xy+=dr*position.y*sz*st+vec2(dr.y,-dr.x)*position.x*sz;q=position.xy;wp=p;lt=litAt(p);
 al=uK*smoothstep(.10,.6,sp)*mix(.42*(1.-k)*burst,.14*smoothstep(0.,.15,k)*(1.-k)*(1.-k*.4)*burst,ms);gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 q;varying float al,ms;varying vec3 wp,lt;uniform vec3 uHaze,uSunCol,uSun;uniform float uNight;void main(){float r=dot(q,q);if(r>1.)discard;float f=mix(1.-r*r,exp(-r*3.2)-.04,ms);float fw=pow(max(dot(normalize(wp-cameraPosition),uSun),0.),6.);vec3 c=uHaze*.95+uSunCol*(.025+.12*fw)+vec3(.13,.08,.04)*uNight+lt*.42;gl_FragColor=vec4(min(c,vec3(2.5)),clamp(al*max(f,0.),0.,1.));}`});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.userData.nr=true;mesh.renderOrder=5;scene.add(mesh);const w=V(),d={};
 return{mesh,update(s,vel){m.uniforms.uV.value=vel;m.uniforms.uK.value=U.uWet.value*(.8+.45*U.uRain.value);mesh.visible=U.uWet.value>0&&vel>2;if(!mesh.visible)return;train.axleS.forEach((z,i)=>{place(z,0,.03,w);at(z,d);ax[i].set(w.x,w.y,w.z,z);di[i].set(d.tx,0,d.tz,0)})}}}
