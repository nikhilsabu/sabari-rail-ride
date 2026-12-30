// Two small additions: birds over the stations, and the driver's desk for the cab view.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {U} from './mat.js';
import {STATIONS,place,rng,clamp} from './route.js';

export function buildBirds(scene){const N=26,r=rng(77),P=[],W=[],tri=(a,b,c)=>{for(const p of[a,b,c]){P.push(p[0],p[1],p[2]);W.push(p[3])}};
 // body and tail, then two wings that hinge at the shoulder and again half way out
 tri([0,.02,.17,0],[-.035,0,-.03,0],[.035,0,-.03,0]);tri([-.03,0,-.03,0],[-.05,0,-.20,0],[.05,0,-.20,0]);tri([-.03,0,-.03,0],[.05,0,-.20,0],[.03,0,-.03,0]);
 for(const s of[-1,1]){tri([s*.02,.01,.07,0],[s*.02,.01,-.06,0],[s*.19,.01,.06,.5]);tri([s*.19,.01,.06,.5],[s*.02,.01,-.06,0],[s*.19,.01,-.05,.5]);tri([s*.19,.01,.06,.5],[s*.19,.01,-.05,.5],[s*.40,.01,-.05,1])}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('w',new THREE.Float32BufferAttribute(W,1));const A=new Float32Array(N*4),B=new Float32Array(N*4);for(let i=0;i<N;i++){const f=i%3;A.set([r()*6.28,9+f*9+r()*7,7+f*4+r()*6,(f%2?-1:1)*(.22+r()*.1)],i*4);B.set([(f-1)*26+r()*8,-16-f*8-r()*8,r()*6.28,.75+r()*.5],i*4)}
 g.setAttribute('a',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('b',new THREE.InstancedBufferAttribute(B,4));g.instanceCount=N;
 const u={uT:U.uT,uHaze:U.uHaze,uC:{value:new THREE.Vector3()},uX:{value:new THREE.Vector3(1,0,0)},uZ:{value:new THREE.Vector3(0,0,1)}};
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:u,side:THREE.DoubleSide,vertexShader:`attribute float w;attribute vec4 a,b;uniform float uT;uniform vec3 uC,uX,uZ;varying float d;
 void main(){float t=a.x+uT*a.w,k=1.+.25*sin(uT*.31+b.z);vec2 c=vec2(cos(t),sin(t))*a.y*k;float dr=sign(a.w);vec3 f=normalize(uX*(-sin(t)*dr)+uZ*(cos(t)*dr)),s=normalize(vec3(-f.z,0.,f.x));
  float glide=smoothstep(-.2,.5,sin(uT*.8+b.z*3.)),fl=sin(uT*13.*b.w+b.z*5.)*mix(1.,.12,glide)+.12;vec3 p=position*1.15;p.y+=abs(position.x)*fl*(.55+w*.45);p.x*=1.-.12*abs(fl)*w;
  vec3 q=uC+uX*(c.x+b.x)+uZ*(c.y+b.y)+vec3(0.,a.z+sin(uT*.5+b.z)*1.6,0.)+s*p.x+vec3(0.,p.y+s.x*0.,0.)+f*p.z;q.y+=p.x*dr*.28;vec4 v=viewMatrix*vec4(q,1.);d=-v.z;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform vec3 uHaze;varying float d;void main(){gl_FragColor=vec4(mix(vec3(.018,.018,.022),uHaze*.6,smoothstep(30.,260.,d)*.7),1.);}`}));
 m.frustumCulled=false;m.visible=false;m.userData.nr=true;scene.add(m);const o={},a=new THREE.Vector3(),b=new THREE.Vector3();
 return{mesh:m,update(s,rain){let t=null,d=700;for(const q of STATIONS){const k=Math.abs(q.s-s);if(k<d){d=k;t=q}}m.visible=!!t&&U.uNight.value<=0&&rain<.55;if(!m.visible)return;place(t.s-4,0,0,u.uC.value);place(t.s+4,0,0,a);b.subVectors(a,u.uC.value).setY(0).normalize();u.uX.value.copy(b);u.uZ.value.set(-b.z,0,b.x)}}}

// What a driver sees round the windscreen. It hangs just ahead of the real nose, where only this camera stands.
export function buildCab(train){const G=[],col=(g,c,k=1)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.normal,q=new THREE.Color(c),C=[];for(let i=0;i<n.count;i++){const l=(.34+.5*Math.max(0,n.getY(i))+.24*Math.max(0,n.getZ(i)))*k;C.push(q.r*l,q.g*l,q.b*l)}g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.push(g)},box=(w,h,d,x,y,z,rx=0)=>new THREE.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z);
 const Z=-train.cons[0].L/2-.25;                                    // the driver's eyes; forward is towards -z
 col(box(3.0,.06,.62,0,2.20,Z-1.02,.10),'#6f7a72');col(box(3.0,.40,.05,0,2.04,Z-.70),'#59645d');col(box(3.0,.30,.05,0,2.35,Z-1.30,.5),'#39413d');
 for(const x of[-1.42,1.42])col(box(.13,1.7,.13,x,3.0,Z-1.42,-.14),'#d6d9d3');col(box(.10,1.7,.12,.02,3.0,Z-1.42,-.14),'#d6d9d3');col(box(3.0,.22,.16,0,3.72,Z-1.30),'#d6d9d3');col(box(1.1,.16,.02,-.72,3.56,Z-1.24,.2),'#2c3833',.7);
 // instruments, the two handles, switches, telephone
 for(const [x,c]of[[-1.02,.115],[-.74,.115],[-.46,.115]]){col(new THREE.CylinderGeometry(c,c,.04,28).rotateX(1.05).translate(x,2.395,Z-1.17),'#1a1d1c');col(new THREE.CylinderGeometry(c*.86,c*.86,.045,28).rotateX(1.05).translate(x,2.398,Z-1.166),'#e9e7da',1.2);for(let k=0;k<11;k++){const a=(-1.1+2.2*k/10)*1.95,g=new THREE.BoxGeometry(k%5?.004:.008,k%5?.012:.02,.004).translate(0,c*.72,0).rotateZ(-a).rotateX(-.52).translate(x,2.398+.012,Z-1.166+.020);col(g,'#1a1d1c',1)}if(x>-1)col(new THREE.BoxGeometry(.007,.075,.004).translate(0,.03,0).rotateZ(x<-.6?.9:-.5).rotateX(-.52).translate(x,2.412,Z-1.143),'#b3261e',1.3)}
 col(box(.06,.95,1.5,-1.53,2.45,Z-.75),'#7d8780',.8);
 for(const [x,h,c]of[[-1.12,.17,'#1c1f1e'],[-.24,.22,'#b3261e']]){col(new THREE.CylinderGeometry(.012,.014,h,10).translate(x,2.24+h/2,Z-.92),'#b9bfbd');col(new THREE.SphereGeometry(.032,14,10).translate(x,2.24+h,Z-.92),c)}
 for(let k=0;k<9;k++)col(new THREE.CylinderGeometry(.017,.017,.02,12).translate(.24+k*.085,2.255,Z-1.0),['#c8372d','#e2b32a','#2f7d5a','#dfe3df'][k%4],1.5);col(box(.34,.03,.24,.62,2.29,Z-1.13,.12),'#efe9da',1.1);col(box(.20,.07,.07,1.18,2.27,Z-1.02),'#1c1f1e');
 for(const x of[-.72,.76])col(new THREE.CylinderGeometry(.009,.009,.62,8).rotateZ(1.18).translate(x,2.56,Z-1.50),'#1a1d1c');
 const mat=new THREE.MeshBasicMaterial({vertexColors:true}),m=new THREE.Mesh(mergeGeometries(G),mat);m.frustumCulled=false;m.visible=false;m.userData.nr=true;const nd=new THREE.Mesh(new THREE.BoxGeometry(.008,.082,.004).translate(0,.032,0),new THREE.MeshBasicMaterial({color:'#b3261e'})),hold=new THREE.Group();hold.position.set(-1.02,2.412,Z-1.143);hold.rotation.x=-.52;hold.add(nd);nd.userData.nr=true;nd.frustumCulled=false;m.add(hold);train.cars[0].add(m);
 return{mesh:m,show(v,kmh){m.visible=v;if(!v)return;mat.color.setScalar(U.uNight.value>0?.16:.85);nd.material.color.set('#b3261e').multiplyScalar(U.uNight.value>0?.3:1);nd.rotation.z=2.145-4.29*clamp(kmh/120)}}}
