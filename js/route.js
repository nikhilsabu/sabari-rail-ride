// The line at true scale, and the height of the real land around it.
import * as THREE from 'three';
import {PLANS} from './plans.js';
import * as geo from './geo.js';
import {ORG,LINE} from './geo.js';
export {ORG};
export const STATIONS=[
 ['Angamaly','അങ്കമാലി','अंगमाली',0],
 ['Kalady','കാലടി','कालडी',6.95],
 ['Perumbavoor','പെരുമ്പാവൂർ','पेरुम्बावूर',16],
 ['Odakkali','ഓടക്കാലി','ओडक्काली',26],
 ['Kothamangalam','കോതമംഗലം','कोतमंगलम',31],
 ['Muvattupuzha','മൂവാറ്റുപുഴ','मूवाट्टुपुझा',40],
 ['Vazhakulam','വാഴക്കുളം','वाझक्कुलम',48],
 ['Thodupuzha','തൊടുപുഴ','तोडुपुझा',55],
 ['Karimkunnam','കരിങ്കുന്നം','करिंकुन्नम',62],
 ['Ramapuram','രാമപുരം','रामपुरम',69],
 ['Bharananganam','ഭരണങ്ങാനം','भरणंगानम',80],
 ['Chemmalamattom','ചെമ്മലമറ്റം','चेम्मलमट्टम',90],
 ['Kanjirappally Road','കാഞ്ഞിരപ്പള്ളി റോഡ്','कांजिरप्पल्ली रोड',100],
 ['Erumeli','എരുമേലി','एरुमेली',111]
].map(a=>({name:a[0],ml:a[1],hi:a[2],km:a[3]}));

export const DS=3;                       // metres between samples
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

const perm=new Float32Array(65536);{const r=rng(7);for(let i=0;i<65536;i++)perm[i]=r()}
const H=(x,y)=>perm[((x*73+y*3571)&65535)];
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 const a=H(i,j),b=H(i+1,j),c=H(i,j+1),d=H(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export const fbm=(x,y,o)=>{let s=0,a=.5,t=0;while(o--){s+=a*noise(x,y);t+=a;a*=.5;const q=x*1.62-y*1.21;y=x*1.21+y*1.62+17.3;x=q+9.1}return s/t};

// ---- the line, at true scale: OpenStreetMap's mapped alignment eased into railway curves, with a level no steeper than 1 in 100
const T0=LINE.n-1,F=LINE.step/DS;
export const N=T0*F+1, LEN=(N-1)*DS;
export const X=new Float64Array(N),Y=new Float64Array(N),Z=new Float64Array(N),TX=new Float32Array(N),TZ=new Float32Array(N);
const box=(A,w)=>{const o=new A.constructor(N);let s=0;for(let j=-w;j<=w;j++)s+=A[clamp(j,0,N-1)];for(let i=0;i<N;i++){o[i]=s/(2*w+1);s+=A[Math.min(N-1,i+w+1)]-A[Math.max(0,i-w)]}return o};
for(const [A,B]of[[X,LINE.x],[Y,LINE.y],[Z,LINE.z]]){for(let i=0;i<N;i++){const k=Math.min(T0-1,i/F|0),t=i/F-k,a=B[Math.max(0,k-1)],b=B[k],c=B[k+1],d=B[Math.min(T0,k+2)];A[i]=b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))}
 let q=A;for(let k=0;k<3;k++)q=box(q,6);for(let i=12;i<N-12;i++)A[i]=q[i]}
for(let i=0;i<N;i++){const a=Math.max(0,i-2),b=Math.min(N-1,i+2),l=Math.hypot(X[b]-X[a],Z[b]-Z[a]);TX[i]=(X[b]-X[a])/l;TZ[i]=(Z[b]-Z[a])/l}
STATIONS.forEach((t,i)=>t.s=LINE.stations[i]);
STATIONS.forEach((t,i)=>t.plan=PLANS[i]);   // how each station is laid out (see plans.js)
// how much a place belongs to a town station: 1 beside its platforms and loop line, 0 away from it
export const townAt=s=>{for(const t of STATIONS)if(t.plan.two){const d=s-t.s;if(d>-330&&d<230)return ss(-325,-250,d)*(1-ss(195,212,d))}return 0};
export const forecourtAt=s=>{for(const t of STATIONS)if(t.plan.yard){const d=s-t.s;if(Math.abs(d)<110)return 1-ss(52,95,Math.abs(d))}return 0};
export const START=STATIONS[0].s, END=STATIONS[13].s;
// tunnels (TN), bridges and viaducts (BR), bridges over water (WB). All conceptual except the first Periyar bridge.
export const TN=new Uint8Array(N),BR=new Uint8Array(N),WB=new Uint8Array(N);
const mark=(A,a,b)=>A.fill(1,clamp(Math.round(a/DS),0,N-1),clamp(Math.round(b/DS)+1,0,N));
for(const [a,b]of LINE.tunnels)mark(TN,a,b);for(const [a,b]of LINE.viaducts)mark(BR,a,b);
export const RIVERS=[];for(const [s,w,y,k,name]of LINE.water){const i=Math.round(s/DS);if(w<2.5||TN[i]||Y[i]-y<3.4)continue;const e=w*1.12+7;mark(BR,s-e,s+e);mark(WB,s-e,s+e);RIVERS.push({s,w,y,name,x:X[i],z:Z[i]})}
{let g=0;for(let i=0;i<N;i++){if(BR[i]){if(g&&i-g<12)BR.fill(1,g,i);g=i+1}}for(let i=0;i<N;i++)if(TN[i])BR[i]=0}
export const runs=A=>{const o=[];for(let i=0;i<N;i++)if(A[i]){const a=i;while(i<N&&A[i])i++;o.push([a*DS,(i-1)*DS])}return o};
export const TUNNELS=runs(TN),BRIDGES=runs(BR);
// how deep in a tunnel a camera at s should think it is: 1 inside, easing to 0 about 90 m outside
const TU=(()=>{let a=new Float32Array(N);for(const [p,q]of TUNNELS)a.fill(1,clamp(Math.round((p-55)/DS),0,N),clamp(Math.round((q+55)/DS),0,N));return box(box(a,8),8)})();
export const inTunnel=s=>TU[clamp(Math.round(s/DS),0,N-1)];
export const water=s=>{let b=RIVERS[0],m=1e9;for(const r of RIVERS){const d=Math.abs(r.s-s);if(d<m){m=d;b=r}}return b};

// ---- moving the scene's zero point, so that positions near the camera never lose precision
export const moved=[];
export function recentre(x,z){const dx=Math.round(x/10000)*10000,dz=Math.round(z/10000)*10000;if(!dx&&!dz)return false;ORG.x+=dx;ORG.z+=dz;for(let i=0;i<N;i++){X[i]-=dx;Z[i]-=dz}for(const r of RIVERS){r.x-=dx;r.z-=dz}for(const f of moved)f(-dx,-dz);return true}

export const geoReady=(x,z,r)=>geo.need(x+ORG.x-r,z+ORG.z-r,x+ORG.x+r,z+ORG.z+r);
export const geoLoad=(x,z,r)=>geo.ready(x+ORG.x-r,z+ORG.z-r,x+ORG.x+r,z+ORG.z+r);
const inStation=s=>{let m=1e9;for(const t of STATIONS)m=Math.min(m,Math.abs(t.s-s));return 1-ss(120,170,m)};
export const highland=(x,z)=>ss(35,170,geo.ground(x+ORG.x,z+ORG.z));
const _c={open:0,built:0};
export const paddy=(s,side)=>{const i=clamp(Math.round(s/DS),0,N-1);geo.cover(X[i]-TZ[i]*62*side+ORG.x,Z[i]+TX[i]*62*side+ORG.z,_c);return ss(.4,.75,_c.open)};
// everything that shapes the land inside a rectangle (scene coordinates)
export function near(x0,z0,x1,z1,pad=175){const c=[],J=40;for(let k=0;k<N;k+=J){const m=Math.min(N-1,k+J/2);if(X[m]<x0-pad-70||X[m]>x1+pad+70||Z[m]<z0-pad-70||Z[m]>z1+pad+70)continue;for(let i=k;i<Math.min(N,k+J);i+=2)if(X[i]>x0-pad&&X[i]<x1+pad&&Z[i]>z0-pad&&Z[i]<z1+pad)c.push(i)}
 const g=[x0+ORG.x,z0+ORG.z,x1+ORG.x,z1+ORG.z];return{c,w:geo.pieces('water',...g,45),r:geo.pieces('roads',...g,14)}}
const cache=new Map();geo.hooks.tile=()=>cache.clear();
export function nearAt(x,z){const i=Math.floor((x+ORG.x)/160),j=Math.floor((z+ORG.z)/160),k=i+','+j;let c=cache.get(k);if(!c){if(cache.size>400)cache.clear();c=near(i*160-ORG.x,j*160-ORG.z,(i+1)*160-ORG.x,(j+1)*160-ORG.z);cache.set(k,c)}return c}
const hit={d:0,t:0};
function toPiece(gx,gz,p){const ux=p[2]-p[0],uz=p[3]-p[1],l=ux*ux+uz*uz||1,t=clamp(((gx-p[0])*ux+(gz-p[1])*uz)/l);hit.t=t;hit.d=Math.hypot(gx-p[0]-ux*t,gz-p[1]-uz*t)-mix(p[4],p[5],t);return hit}
// land height + what is there. out: h, d (signed distance from track, + is right), i, pad (open field), riv, road (metres from the edge), built
export function land(x,z,C,o){
 const gx=x+ORG.x,gz=z+ORG.z,c=C.c;let h=geo.ground(gx,gz)+(fbm(gx*.021,gz*.021,3)-.5)*1.5,bi=-1,bd=1e9;
 geo.cover(gx,gz,_c);o.pad=ss(.42,.72,_c.open);o.built=_c.built;o.road=99;o.riv=1e3;
 for(let k=0;k<c.length;k++){const i=c[k],a=X[i]-x,b=Z[i]-z,d=a*a+b*b;if(d<bd){bd=d;bi=i}}
 o.i=bi;o.d=1e4;let wl=0,ww=3;
 for(const p of C.w){const q=toPiece(gx,gz,p);if(q.d<o.riv){o.riv=q.d;wl=mix(p[6],p[7],q.t);ww=mix(p[4],p[5],q.t)}}
 for(const p of C.r){const q=toPiece(gx,gz,p);if(q.d<o.road)o.road=q.d}
 const bank=()=>{const e=Math.min(38,8+ww*1.6);if(o.riv<e)h=mix(o.riv<0?mix(wl-.5,wl-Math.min(4,1+ww*.2),ss(0,Math.min(12,ww),-o.riv)):wl-.5+2.4*ss(0,Math.min(12,4+ww*.4),o.riv),Math.max(h,wl+1.1),ss(2,e,o.riv))};
 if(bi>=0){
  const rx=x-X[bi],rz=z-Z[bi],lat=-rx*TZ[bi]+rz*TX[bi];let d=Math.sqrt(bd);
  if(d<40&&bi>1&&bi<N-3)d=Math.max(Math.abs(lat),Math.min(d,Math.abs(lat)+.01));
  const side=lat<0?-1:1,s=bi*DS,y=Y[bi];o.d=side*d;
  if(BR[bi]||TN[bi])bank();
  else{if(d>13)bank();if(d<175){const st=inStation(s),flat=side<0?mix(8,mix(34,58,forecourtAt(s)),st):mix(8,18.5,townAt(s)),g=y-1.15,run=16+Math.abs(h-g)*1.5;h=mix(g,h,ss(flat,flat+run,d));o.pad*=ss(flat+4,flat+run,d);if(townAt(s)>.3&&d<flat+2)o.road=Math.max(o.road,9);if(d<flat+6){o.riv=Math.max(o.riv,9)}}}
  if(TN[bi]&&d<16)h=Math.max(h,y+9.2);if(BR[bi]&&d<9)h=Math.min(h,y-3.9);
 }else bank();
 o.h=h;return h}

// ---- the spline: Catmull-Rom through the samples, so position AND direction are continuous
const cr=(A,i,t)=>{const a=A[i>0?i-1:0],b=A[i],c=A[i+1],d=A[i+2<N?i+2:N-1];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))};
const dr=(A,i,t)=>{const a=A[i>0?i-1:0],b=A[i],c=A[i+1],d=A[i+2<N?i+2:N-1];return .5*(c-a+t*(4*a-10*b+8*c-2*d+t*(9*(b-c)+3*(d-a))))};
export function at(s,o){const f=clamp(s/DS,0,N-1.001),i=f|0,t=f-i;o.x=cr(X,i,t);o.y=cr(Y,i,t);o.z=cr(Z,i,t);const a=dr(X,i,t),b=dr(Z,i,t),l=Math.hypot(a,b);o.tx=a/l;o.tz=b/l;o.rx=-o.tz;o.rz=o.tx;return o}
// curvature (1/m, + = bends right) and banking (rad, + = right rail higher), eased in and out like transition curves
export const CURV=new Float32Array(N),CANT=new Float32Array(N);{
 let k=new Float32Array(N);for(let i=2;i<N-2;i++){const ax=TX[i+2]-TX[i-2],az=TZ[i+2]-TZ[i-2];k[i]=(ax*-TZ[i]+az*TX[i])/(4*DS)}
 k=box(box(k,3),3);CURV.set(k);let c=k.map((v,i)=>-.058*Math.tanh(v*150)*(1-inStation(i*DS)));c=box(box(c,7),7);CANT.set(c)}
const lin=(A,s)=>{const f=clamp(s/DS,0,N-1.001),i=f|0;return A[i]+(A[i+1]-A[i])*(f-i)};
export const curv=s=>lin(CURV,s),cant=s=>lin(CANT,s);
const _a={};export const place=(s,x,y,v)=>{at(s,_a);return v.set(_a.x+_a.rx*x,_a.y+y,_a.z+_a.rz*x)};
// same, but banked with the track; the bank fades out down the ballast shoulder
export const rail=(s,x,y,v)=>{at(s,_a);const p=cant(s)*ss(3.7,2.05,Math.abs(x)),c=Math.cos(p),q=Math.sin(p),X1=x*c-y*q;return v.set(_a.x+_a.rx*X1,_a.y+x*q+y*c,_a.z+_a.rz*X1)};
const _f=new THREE.Vector3(),_r=new THREE.Vector3(),_u=new THREE.Vector3(),_m=new THREE.Matrix4();
export function basis(a,b,m){_f.subVectors(a,b).normalize();_r.set(-_f.z,0,_f.x).normalize();_u.crossVectors(_r,_f);m.makeBasis(_r,_u,_f.negate());return m} // a = front, b = back; model faces -Z
const _p=new THREE.Vector3(),_q=new THREE.Vector3();
export function frame(s,x,y,m){place(s+1,0,0,_p);place(s-1,0,0,_q);basis(_p,_q,m);place(s,x,y,_p);return m.setPosition(_p)}
export function railFrame(s,x,y,m){place(s+1,0,0,_p);place(s-1,0,0,_q);basis(_p,_q,m).multiply(_m.makeRotationZ(cant(s)));rail(s,x,y,_p);return m.setPosition(_p)}
export const realKm=s=>{for(let i=1;i<14;i++){const a=STATIONS[i-1],b=STATIONS[i];if(s<=b.s)return mix(a.km,b.km,clamp((s-a.s)/(b.s-a.s)))}return 111};
