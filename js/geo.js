// Real geography, in 2.56 km tiles that load as the train approaches: ground height (Copernicus DEM, treetops removed),
// land cover (ESA WorldCover), rivers, roads and buildings (OpenStreetMap through Overture Maps).
// Global coordinates: metres east (x) and south (z) of 9.83 N, 76.62 E.
const URL0=new URL('../geo/',import.meta.url);
const raw=async b=>new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
const get=async n=>{for(let k=0;;k++)try{const r=await fetch(new URL(n,URL0));if(!r.ok)throw Error(n+' '+r.status);return await r.json()}catch(e){if(k>2)throw e;await new Promise(r=>setTimeout(r,600*(k+1)))}};
export const ORG={x:0,z:0};                                   // where the scene's zero point sits in global coordinates
const TS=2560,C=40,W=68;
// heights are stored as differences from the neighbour to the left
function heights(u,w,h,k){const n=w*h,o=new Float32Array(n),a=new Int32Array(n);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const q=j*w+i;let d=u[q]|u[q+n]<<8;if(d>32767)d-=65536;a[q]=d+(i?a[q-1]:j?a[q-w]:0);o[q]=a[q]*k}return o}
const L=await get('line.json'),ints=async b=>{const d=new Int32Array((await raw(b)).buffer),o=new Float64Array(d.length);let s=0;for(let i=0;i<d.length;i++){s+=d[i];o[i]=s/10}return o};
export const LINE={n:L.n,step:L.step,x:await ints(L.x),y:await ints(L.y),z:await ints(L.z),tunnels:L.tunnels,viaducts:L.viaducts,water:L.water,stations:L.stations};
const far=L.far,FH=heights(await raw(far.h),far.n,far.m,1),names=new Set(L.tiles);
export function farGround(gx,gz){const u=Math.max(0,Math.min(far.n-1.001,(gx-far.x0)/far.step)),v=Math.max(0,Math.min(far.m-1.001,(gz-far.z0)/far.step)),i=u|0,j=v|0,a=u-i,b=v-j,k=j*far.n+i;return(FH[k]*(1-a)+FH[k+1]*a)*(1-b)+(FH[k+far.n]*(1-a)+FH[k+far.n+1]*a)*b}
const tiles=new Map(),key=(i,j)=>i+'_'+j;export const hooks={};
const rows=new Map(),row=j=>{let r=rows.get(j);if(!r){if(rows.size>7)rows.delete(rows.keys().next().value);rows.set(j,r=get('row'+j+'.json'));r.catch(()=>rows.delete(j))}return r};
function load(i,j){const k=key(i,j);if(!names.has(k))return null;let t=tiles.get(k);if(t)return t;t={i,j,x:i*TS,z:j*TS,ready:false,used:0};tiles.set(k,t);
 t.p=row(j).then(async r=>{const d=r[i];const [h,c]=await Promise.all([raw(d.h),raw(d.c)]);t.h=heights(h,W,W,.25);t.c=c;
  t.water=d.w.map(([x,z,w,y])=>({x:x.map(v=>v+t.x),z:z.map(v=>v+t.z),w,y}));t.roads=d.r.map(([w,x,z])=>({w,x:x.map(v=>v+t.x),z:z.map(v=>v+t.z)}));
  t.homes=[];for(let q=0;q<d.b.length;q+=6)t.homes.push([d.b[q]+t.x,d.b[q+1]+t.z,d.b[q+2],d.b[q+3],d.b[q+4]/50,d.b[q+5]]);t.ready=true;hooks.tile&&hooks.tile(t)}).catch(e=>{tiles.delete(k);console.warn('Land tile not loaded',k,e.message)});return t}
// every tile that touches a rectangle; asks for the ones not here yet. Returns true when all are ready.
export function need(x0,z0,x1,z1){let ok=true;for(let j=Math.floor(z0/TS);j<=Math.floor(z1/TS);j++)for(let i=Math.floor(x0/TS);i<=Math.floor(x1/TS);i++){const t=load(i,j);if(t){t.used=performance.now();if(!t.ready)ok=false}}return ok}
export async function ready(x0,z0,x1,z1){for(let k=0;k<4&&!need(x0,z0,x1,z1);k++)await Promise.all([...tiles.values()].map(t=>t.p))}
export function tidy(){if(tiles.size<30)return;for(const [k,t]of[...tiles].sort((a,b)=>a[1].used-b[1].used).slice(0,tiles.size-24))if(t.ready&&performance.now()-t.used>20000)tiles.delete(k)}
const tileOf=(gx,gz)=>{const t=tiles.get(key(Math.floor(gx/TS),Math.floor(gz/TS)));return t&&t.ready?t:null};
// smooth (cubic B-spline) ground height
export function ground(gx,gz){const t=tileOf(gx,gz);if(!t)return farGround(gx,gz);const u=(gx-t.x)/C,v=(gz-t.z)/C,i=u|0,j=v|0,a=u-i,b=v-j,a2=a*a,a3=a2*a,b2=b*b,b3=b2*b;
 const A=(1-3*a+3*a2-a3)/6,B=(4-6*a2+3*a3)/6,D=(1+3*a+3*a2-3*a3)/6,E=a3/6;let k=j*W+i,s=0;const H=t.h,w=[(1-3*b+3*b2-b3)/6,(4-6*b2+3*b3)/6,(1+3*b+3*b2-3*b3)/6,b3/6];
 for(let q=0;q<4;q++,k+=W)s+=w[q]*(A*H[k]+B*H[k+1]+D*H[k+2]+E*H[k+3]);return s}
// share of open land (fields, grass, wetland) and of built-up land, 0..1
export function cover(gx,gz,o){const t=tileOf(gx,gz);if(!t){o.open=o.built=0;return o}const u=(gx-t.x)/C+1,v=(gz-t.z)/C+1,i=u|0,j=v|0,a=u-i,b=v-j,k=j*W+i,c=t.c;const f=s=>((c[k]>>s&15)*(1-a)+(c[k+1]>>s&15)*a)*(1-b)+((c[k+W]>>s&15)*(1-a)+(c[k+W+1]>>s&15)*a)*b;o.open=f(4)/15;o.built=f(0)/15;return o}
export function* around(x0,z0,x1,z1){for(let j=Math.floor(z0/TS);j<=Math.floor(z1/TS);j++)for(let i=Math.floor(x0/TS);i<=Math.floor(x1/TS);i++){const t=tiles.get(key(i,j));if(t&&t.ready)yield t}}
// pieces of the rivers or roads that come near a rectangle: [ax,az,bx,bz,wa,wb,ya,yb]
export function pieces(kind,x0,z0,x1,z1,pad){const o=[];for(const t of around(x0,z0,x1,z1))for(const l of t[kind])for(let i=1;i<l.x.length;i++){const a=l.x[i-1],b=l.x[i],c=l.z[i-1],d=l.z[i],W0=kind==='roads'?l.w:l.w[i-1],W1=kind==='roads'?l.w:l.w[i],p=pad+Math.max(W0,W1);
  if(Math.max(a,b)<x0-p||Math.min(a,b)>x1+p||Math.max(c,d)<z0-p||Math.min(c,d)>z1+p)continue;o.push([a,c,b,d,W0,W1,l.y?l.y[i-1]:0,l.y?l.y[i]:0])}return o}
