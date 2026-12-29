// The line: real station coordinates -> smooth track, plus the height of the land around it.
import * as THREE from 'three';
export const STATIONS=[
 ['Angamaly','അങ്കമാലി','अंगमाली',10.18353,76.37811,0],
 ['Kalady','കാലടി','कालडी',10.16534,76.42752,6.95],
 ['Perumbavoor','പെരുമ്പാവൂർ','पेरुम्बावूर',10.11463,76.47775,16],
 ['Odakkali','ഓടക്കാലി','ओडक्काली',10.09446,76.55757,26],
 ['Kothamangalam','കോതമംഗലം','कोतमंगलम',10.06026,76.63518,31],
 ['Muvattupuzha','മൂവാറ്റുപുഴ','मूवाट्टुपुझा',9.98942,76.57897,40],
 ['Vazhakulam','വാഴക്കുളം','वाझक्कुलम',9.94696,76.63590,48],
 ['Thodupuzha','തൊടുപുഴ','तोडुपुझा',9.89593,76.71841,55],
 ['Karimkunnam','കരിങ്കുന്നം','करिंकुन्नम',9.85599,76.68458,62],
 ['Ramapuram','രാമപുരം','रामपुरम',9.80052,76.66149,69],
 ['Bharananganam','ഭരണങ്ങാനം','भरणंगानम',9.69945,76.72499,80],
 ['Chemmalamattom','ചെമ്മലമറ്റം','चेम्मलमट्टम',9.63611,76.77693,90],
 ['Kanjirappally Road','കാഞ്ഞിരപ്പള്ളി റോഡ്','कांजिरप्पल्ली रोड',9.57167,76.82988,100],
 ['Erumeli','എരുമേലി','एरुमेली',9.45504,76.86709,111]
].map(a=>({name:a[0],ml:a[1],hi:a[2],lat:a[3],lon:a[4],km:a[5]}));

export const DS=3, SCALE=90;              // metres between samples; scene metres per real km
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

const perm=new Float32Array(65536);{const r=rng(7);for(let i=0;i<65536;i++)perm[i]=r()}
const H=(x,y)=>perm[((x*73+y*3571)&65535)];
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
 const a=H(i,j),b=H(i+1,j),c=H(i,j+1),d=H(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
export const fbm=(x,y,o)=>{let s=0,a=.5,t=0;while(o--){s+=a*noise(x,y);t+=a;a*=.5;const q=x*1.62-y*1.21;y=x*1.21+y*1.62+17.3;x=q+9.1}return s/t};

const geo=(la,lo)=>[(lo-76.6)*109.7*SCALE,-(la-9.85)*110.6*SCALE];
// ---- track polyline
let pts;{
 const g=STATIONS.map(s=>geo(s.lat,s.lon)), v=g.map(p=>new THREE.Vector3(p[0],0,p[1]));
 const a=v[0].clone().multiplyScalar(2).sub(v[1]), n=v.length, b=v[n-1].clone().multiplyScalar(2).sub(v[n-2]);
 a.lerp(v[0],.2); b.lerp(v[n-1],.2);
 const c=new THREE.CatmullRomCurve3([a,...v,b],false,'centripetal'); c.arcLengthDivisions=3000;
 let q=c.getSpacedPoints(2600).map(p=>[p.x,p.z]);
 for(let k=0;k<5200;k++){const o=q;q=o.map((p,i)=>i&&i<o.length-1?[(o[i-1][0]+2*p[0]+o[i+1][0])/4,(o[i-1][1]+2*p[1]+o[i+1][1])/4]:p)}
 pts=[q[0]];let left=DS;
 for(let i=1;i<q.length;i++){let [x,z]=q[i-1];let dx=q[i][0]-x,dz=q[i][1]-z,L=Math.hypot(dx,dz);dx/=L;dz/=L;
  while(L>=left){x+=dx*left;z+=dz*left;L-=left;left=DS;pts.push([x,z])}left-=L}
}
export const N=pts.length, LEN=(N-1)*DS;
export const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N),TX=new Float32Array(N),TZ=new Float32Array(N);
pts.forEach((p,i)=>{X[i]=p[0];Z[i]=p[1]});
for(let i=0;i<N;i++){const a=Math.max(0,i-2),b=Math.min(N-1,i+2),l=Math.hypot(X[b]-X[a],Z[b]-Z[a]);TX[i]=(X[b]-X[a])/l;TZ[i]=(Z[b]-Z[a])/l}
for(const s of STATIONS){const [x,z]=geo(s.lat,s.lon);let m=1e18;for(let i=0;i<N;i++){const d=(X[i]-x)**2+(Z[i]-z)**2;if(d<m){m=d;s.s=i*DS}}}
export const START=STATIONS[0].s, END=STATIONS[13].s;

export const highland=(x,z)=>ss(-2600,3400,z+.5*x);
// how far a point lies east or west of the line, so the hills follow the track without burying it
const Zb=-9000,Zs=100,EA=new Float32Array(181).fill(NaN),WE=new Float32Array(181).fill(NaN);{
 for(let i=0;i<N;i++){const k=Math.round((Z[i]-Zb)/Zs);if(!(EA[k]>X[i]))EA[k]=X[i];if(!(WE[k]<X[i]))WE[k]=X[i]}
 for(const A of[EA,WE]){let f=A.findIndex(v=>v===v),l=180;while(A[l]!==A[l])l--;for(let k=0;k<f;k++)A[k]=A[f];for(let k=l+1;k<181;k++)A[k]=A[l];
  for(let t=0;t<30;t++){const o=A.slice();for(let k=1;k<180;k++)A[k]=(A===EA?Math.max:Math.min)(o[k],(o[k-1]+2*o[k]+o[k+1])/4)}}}
const tab=(A,z)=>{const f=clamp((z-Zb)/Zs,0,179.99),i=f|0;return mix(A[i],A[i+1],f-i)};
function natural(x,z){
 const h=highland(x,z), r=1-Math.abs(2*fbm(x*.0016+5,z*.0016,3)-1);
 const e=x-tab(EA,z),w=tab(WE,z)-x,rg=1-Math.abs(2*fbm(x*.00125+2,z*.00125+8,5)-1);
 const mt=ss(mix(900,170,h),mix(3600,2100,h),e)*(150+rg*rg*520)*(.55+.45*h)+ss(260,2300,w)*h*(50+rg*rg*230);  // Western Ghats to the east, foothills to the west
 return 4+r*r*(8+52*h)+(fbm(x*.008,z*.008,4)-.5)*(5+24*h)+mt+(mt>1?(fbm(x*.006+3,z*.006,4)-.5)*Math.min(70,mt*.5):0);
}
{ // rail level = heavily smoothed land
 let y=new Float32Array(N);for(let i=0;i<N;i++)y[i]=natural(X[i],Z[i]);
 for(let k=0;k<7;k++){const w=105,o=new Float32Array(N);for(let i=0;i<N;i++){let s=0,c=0;for(let j=-w;j<=w;j+=3){s+=y[clamp(i+j,0,N-1)];c++}o[i]=s/c}y=o}
 for(let i=0;i<N;i++)Y[i]=y[i]+2.2;
}
// ---- rivers crossing the line
const by=n=>STATIONS.find(s=>s.name===n).s;
export const RIVERS=[['Periyar',by('Kalady')+290,112],['Muvattupuzha River',by('Muvattupuzha')-250,62],['Meenachil River',by('Bharananganam')-260,52],['Manimala River',(by('Kanjirappally Road')+by('Erumeli'))/2,48]]
 .map(([name,s,w],k)=>{const i=Math.round(s/DS);return{name,s,w,x:X[i],z:Z[i],tx:TX[i],tz:TZ[i],y:Y[i]-11,k}});
export const LIM=[1700,1050,1600,1600],halfW=(r,v)=>r.w/2*(1-ss(.7,1,Math.abs(v)/LIM[r.k]));
export const meander=(r,v)=>(46*Math.sin(v/190+r.k)-46*Math.sin(r.k))*ss(40,260,Math.abs(v))+(18*Math.sin(v/71))*ss(60,200,Math.abs(v));
function river(x,z){let best=null,m=400;for(const r of RIVERS){const dx=x-r.x,dz=z-r.z,u=dx*r.tx+dz*r.tz,v=-dx*r.tz+dz*r.tx;if(Math.abs(v)>LIM[r.k])continue;
 const d=Math.abs(u-meander(r,v))-halfW(r,v);if(d<m){m=d;best=r}}return best&&[best,m]}
export const BR=new Uint8Array(N);for(let i=0;i<N;i++){const r=river(X[i],Z[i]);if(r&&r[1]<20)BR[i]=1}

export const paddy=(s,side)=>ss(.5,.6,noise(s/260+side*41+80,3.3))*(1-ss(.5,.75,s/LEN));
const inStation=s=>{let m=1e9;for(const t of STATIONS)m=Math.min(m,Math.abs(t.s-s));return 1-ss(120,170,m)};
export function near(x0,z0,x1,z1,pad=175){const o=[];for(let i=0;i<N;i+=2)if(X[i]>x0-pad&&X[i]<x1+pad&&Z[i]>z0-pad&&Z[i]<z1+pad)o.push(i);return o}
// land height + what is there. out: h,d(signed distance from track, + is right),i,pad,riv
export function land(x,z,c,o){
 let h=natural(x,z),bi=-1,bd=1e9;
 for(let k=0;k<c.length;k++){const i=c[k],a=X[i]-x,b=Z[i]-z,d=a*a+b*b;if(d<bd){bd=d;bi=i}}
 o.i=bi;o.d=1e4;o.pad=0;o.riv=1e3;
 const R=river(x,z);
 if(bi>=0){
  const rx=x-X[bi],rz=z-Z[bi],lat=-rx*TZ[bi]+rz*TX[bi];let d=Math.sqrt(bd);
  if(d<40&&bi>1&&bi<N-3)d=Math.max(Math.abs(lat),Math.min(d,Math.abs(lat)+.01));
  const side=lat<0?-1:1,s=bi*DS,y=Y[bi];o.d=side*d;
  if(d<175){const st=inStation(s);
   const p=paddy(s,side)*ss(16,26,d)*(1-ss(105,165,d))*(1-st);o.pad=p;
   h=mix(h,y-2.7,p);
   if(R&&R[1]<160)h=bank(h,R);
   if(!BR[bi]){const flat=side<0?mix(8,34,st):8,g=y-1.15,run=16+Math.abs(h-g)*1.5;h=mix(g,h,ss(flat,flat+run,d))}
  }else if(R&&R[1]<160)h=bank(h,R);
 }else if(R&&R[1]<160)h=bank(h,R);
 if(R)o.riv=R[1];
 o.h=h;return h}
function bank(h,[r,d]){const e=d/12;const b=d<0?mix(r.y-.8,r.y-4,ss(0,10,-d)):r.y-.8+3.4*ss(0,12,d);return d<12?b:mix(b,Math.max(h,r.y+2),ss(12,150,d))}

// ---- the spline: Catmull-Rom through the samples, so position AND direction are continuous
const cr=(A,i,t)=>{const a=A[i>0?i-1:0],b=A[i],c=A[i+1],d=A[i+2<N?i+2:N-1];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))};
const dr=(A,i,t)=>{const a=A[i>0?i-1:0],b=A[i],c=A[i+1],d=A[i+2<N?i+2:N-1];return .5*(c-a+t*(4*a-10*b+8*c-2*d+t*(9*(b-c)+3*(d-a))))};
export function at(s,o){const f=clamp(s/DS,0,N-1.001),i=f|0,t=f-i;o.x=cr(X,i,t);o.y=cr(Y,i,t);o.z=cr(Z,i,t);const a=dr(X,i,t),b=dr(Z,i,t),l=Math.hypot(a,b);o.tx=a/l;o.tz=b/l;o.rx=-o.tz;o.rz=o.tx;return o}
// curvature (1/m, + = bends right) and banking (rad, + = right rail higher), eased in and out like transition curves
export const CURV=new Float32Array(N),CANT=new Float32Array(N);{
 let k=new Float32Array(N);for(let i=2;i<N-2;i++){const ax=TX[i+2]-TX[i-2],az=TZ[i+2]-TZ[i-2];k[i]=(ax*-TZ[i]+az*TX[i])/(4*DS)}
 const box=(A,w)=>{const o=new Float32Array(N);for(let i=0;i<N;i++){let s=0,c=0;for(let j=-w;j<=w;j++){s+=A[clamp(i+j,0,N-1)];c++}o[i]=s/c}return o};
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
