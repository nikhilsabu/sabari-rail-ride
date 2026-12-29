// Night lighting: every glowing fixture gets a real light beside it.
// The pool is a fixed size, so shaders never rebuild during the ride; each light goes to the nearest fixture.
import * as THREE from 'three';
import {U} from './mat.js';
import {Q} from './quality.js';
import {place,at,ss} from './route.js';
import {L} from './storm.js';
const V=()=>new THREE.Vector3();
export function buildNight(scene,world,train,line,small){
 const all=[],add=l=>{scene.add(l);if(l.target)scene.add(l.target);all.push(l);return l},pt=(c,d)=>add(new THREE.PointLight(c,0,d,2));
 const win=[...Array([0,2,6][Q.lamps])].map(()=>add(new THREE.SpotLight('#ffb262',0,24,1.3,1,1.6))),   // outside the carriage windows
  tail=[...Array(small?1:2)].map(()=>pt('#ff1408',20)),sig=[...Array(small?1:2)].map(()=>pt('#fff',26)),lamp=[...Array([1,2,4][Q.lamps])].map(()=>pt('#ffc37a',30));
 const head=train.spot,coaches=train.cons.filter(c=>!c.loco),last=train.cons[train.cons.length-1],col=[new THREE.Color('#ff1a0c'),new THREE.Color('#ffa01e'),new THREE.Color('#28ff96')],p=V(),q=V(),t=V();
 head.angle=.30;head.penumbra=.85;head.distance=420;head.decay=1.35;
 if(!small){head.castShadow=true;head.shadow.mapSize.set(1024,1024);head.shadow.camera.near=2;head.shadow.camera.far=240;head.shadow.bias=-.0006;head.shadow.normalBias=.05}
 // light scattered in the damp air in front of the headlamps
 const bg=new THREE.CylinderGeometry(.35,13,62,40,1,true).translate(0,-31,0).rotateX(Math.PI/2).rotateY(Math.PI),beam=new THREE.Mesh(bg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying float k;varying vec3 n,v;void main(){k=-position.z/62.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'varying float k;varying vec3 n,v;void main(){float e=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.90,.70)*.20,pow(e,2.4)*pow(1.-k,2.2)*smoothstep(0.,.03,k));}'}));
 beam.userData.nr=true;beam.frustumCulled=false;beam.visible=false;beam.renderOrder=6;scene.add(beam);
 let on=false;const byDist=(a,c,pos)=>a.map(x=>[pos(x).distanceToSquared(c),x]).sort((a,b)=>a[0]-b[0]);
 const share=()=>{L.hP.value.copy(head.position);L.hD.value.subVectors(head.target.position,head.position).normalize();L.hI.value=head.intensity;const P=L.pP.value,C=L.pC.value;let k=0;const put=(l,cone)=>{if(k<P.length){const a=l.userData.air||l.position;P[k].set(a.x,a.y,a.z,on?l.intensity*(l.userData.air?.55:1):0);C[k++].set(l.color.r,l.color.g,l.color.b,cone)}};lamp.forEach(l=>put(l,1));tail.forEach(l=>put(l,0));sig.forEach(l=>{put(l,0);if(k<=P.length&&on)P[k-1].w*=.28});while(k<P.length)P[k++].w=0};
 return{all,beam,lamp,set(v){on=v;if(!v)for(const l of all)l.intensity=0;beam.visible=false;head.intensity=v?2300:head.intensity},
  update(s,cam,look){if(!on){share();return}
   const cs=byDist(coaches,cam,c=>place(s-c.c,0,2,p));win.forEach((l,i)=>{const c=cs[i>>1]?.[1];if(!c){l.intensity=0;return}const side=i&1?1:-1;const M=train.cars[train.cons.indexOf(c)].matrix;l.position.set(side*2.1,2.9,0).applyMatrix4(M);l.target.position.set(side*7.5,.35,0).applyMatrix4(M);l.intensity=74*train.glass.value});
   tail.forEach((l,i)=>{place(s-last.c-last.L/2-3.4,tail.length>1?(i?1.3:-1.3):0,1.9,l.position);(l.userData.air||(l.userData.air=V())).set(tail.length>1?(i?1.3:-1.3):0,3.15,last.L/2+.12).applyMatrix4(train.cars[train.cars.length-1].matrix);l.intensity=tail.length>1?1.7:3.0});
   const sg=byDist(line.sig,look,x=>x.lamp);sig.forEach((l,i)=>{const d=sg[i];if(!d){l.intensity=0;return}l.position.copy(d[1].lamp);l.color.copy(col[d[1].a??2]);l.intensity=16*ss(150,90,Math.sqrt(d[0]))});
   const lp=byDist(world.lampPos,look,x=>x);lamp.forEach((l,i)=>{const d=lp[i];if(!d){l.intensity=0;return}l.position.copy(d[1]);l.intensity=60*ss(120,70,Math.sqrt(d[0]))});
   place(s+.8,0,3.2,beam.position);place(s+62,0,1.2,q);beam.lookAt(t.copy(beam.position).multiplyScalar(2).sub(q));share()}}}
